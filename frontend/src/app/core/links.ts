import { PathLocationStrategy } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ContentService } from './content.service';
import { Outline } from './models';

/**
 * Pages are published as folders (dsa/arrays/index.html), so their address ends in "/". Writing it that way in every link
 * saves a redirect on GitHub Pages and keeps one address per page for search engines.
 */
@Injectable()
export class TrailingSlashStrategy extends PathLocationStrategy {
  override prepareExternalUrl(internal: string): string {
    const [, path, rest] = /^([^?#]*)(.*)$/s.exec(super.prepareExternalUrl(internal))!;
    return (path.endsWith('/') ? path : path + '/') + rest;
  }
}

/**
 * The content and the learners' own bookmarks use links such as /core/java?chapter=3 and /guide?section=resume.
 * Chapters and guide sections have pages of their own now, so those links are translated here.
 */
export function modernLink(link: string, outline?: Outline): string {
  const [path, query = ''] = link.split('?');
  const params = new URLSearchParams(query);
  const guide = path === '/guide' && params.get('section');
  if (guide) return `/guide/${guide}`;
  const subjectId = /^\/core\/([^/]+)\/?$/.exec(path)?.[1];
  if (!subjectId) return link;
  const chapter = Number(params.get('chapter'));
  if (chapter > 0) {
    const slug = outline?.core.find(s => s.id === subjectId)?.notes[chapter - 1]?.slug;
    return slug ? `${path}/${slug}` : link;
  }
  const view = params.get('view');
  if (view !== 'qa' && view !== 'cards' && !params.has('qa')) return link;
  params.delete('view');
  const rest = params.toString();
  return `${path}/questions${rest ? '?' + rest : ''}`;
}

/** Sends the old addresses to the new ones. */
export const modernAddress: CanActivateFn = async (_, state) => {
  const router = inject(Router);
  const outline = await inject(ContentService).outline.load();
  const target = modernLink(state.url, outline);
  return target === state.url || router.parseUrl(target);
};
