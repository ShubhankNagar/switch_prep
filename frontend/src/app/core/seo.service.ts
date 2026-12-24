import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, InjectionToken, computed, effect, inject, signal, untracked } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { ContentService } from './content.service';
import { ContentCounts } from './models';

export interface PageMeta {
  /** Shown in search results and the browser tab, followed by the site name. */
  title: string;
  description?: string;
  /** Picks the share image: public/og/<image>.png. */
  image?: string;
  /** Personal pages and days of a plan stay out of search results. */
  noindex?: boolean;
  /** Where the page sits: [name, address] pairs from the section down, without the page itself. */
  crumbs?: [string, string][];
  /** schema.org data about the page. */
  schema?: Record<string, unknown>[];
}

const NAME = 'SwitchPrep';

/** Public address of the site, ending in "/". The prerenderer passes the real one (SITE_URL); in the browser it is where the site runs. */
export const SITE_URL = new InjectionToken<string>('site url', {
  providedIn: 'root',
  factory: () => new URL('.', inject(DOCUMENT).baseURI).href,
});

/** First sentences of a markdown text as plain words, for descriptions. */
export function plainText(markdown: string | null | undefined, max = 155): string {
  const text = (markdown ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*\|.*$/gm, ' ')
    .replace(/^#+ .*$/gm, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:[-*+]|\d+\.|>)\s+/gm, '')
    .replace(/[*`]|__/g, '')
    .replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,;:.(-]+$/, '') + '…';
}

/**
 * Title, description, canonical address, share card and structured data of the current page. Section pages set theirs in
 * app.routes.ts (`data.seo`); a page about one item calls `describe`.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private doc = inject(DOCUMENT);
  private title = inject(Title);
  private meta = inject(Meta);
  private site = inject(SITE_URL);
  private route = signal<{ path: string; seo: PageMeta } | null>(null);
  private item = signal<Partial<PageMeta> | undefined>(undefined);
  private counts = inject(ContentService).outline.value;
  private current = computed(() => {
    const r = this.route();
    if (!r) return null;
    // "{problems} coding problems" in app.routes.ts: the numbers follow the content
    const fill = (t?: string) => t?.replace(/\{(\w+)\}/g, (_, k: keyof ContentCounts) => String(this.counts()?.counts[k] ?? ''));
    return { path: r.path, page: { ...r.seo, title: fill(r.seo.title)!, description: fill(r.seo.description), ...this.item() } as PageMeta };
  });

  constructor() {
    const router = inject(Router);
    router.events.subscribe(e => {
      if (!(e instanceof NavigationEnd)) return;
      let leaf: ActivatedRouteSnapshot = router.routerState.snapshot.root;
      while (leaf.firstChild) leaf = leaf.firstChild;
      this.route.set({ path: e.urlAfterRedirects.split(/[?#]/)[0], seo: leaf.data['seo'] ?? { title: NAME } });
    });
    effect(() => {
      const c = this.current();
      if (c) untracked(() => this.write(c.path, c.page));
    });
  }

  /** Call from the constructor of an item's page. The text is dropped again when the page closes. */
  describe(page: () => Partial<PageMeta> | undefined): void {
    effect(() => this.item.set(page()));
    inject(DestroyRef).onDestroy(() => this.item.set(undefined));
  }

  /** Absolute address of a page of the site. */
  url(path: string): string {
    const p = path.replace(/^\/|\/$/g, '');
    return this.site + (p ? p + '/' : '');
  }

  private write(path: string, page: PageMeta): void {
    const title = page.title.includes(NAME) || page.title.length > 60 ? page.title : `${page.title} | ${NAME}`;
    const url = this.url(path);
    const image = `${this.site}og/${page.image ?? 'home'}.png`;
    this.title.setTitle(title);
    const tags: Record<string, string | undefined> = {
      description: page.description,
      robots: page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large',
      'twitter:card': 'summary_large_image',
      'og:site_name': NAME, 'og:type': 'website', 'og:locale': 'en_IN',
      'og:title': title, 'og:description': page.description, 'og:url': url,
      'og:image': image, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': page.title,
    };
    for (const [name, content] of Object.entries(tags)) {
      const attr = name.startsWith('og:') ? 'property' : 'name';
      if (content) this.meta.updateTag({ [attr]: name, content });
      else this.meta.removeTag(`${attr}="${name}"`);
    }
    this.canonical(page.noindex ? null : url);
    this.schema(page.noindex ? [] : [...(page.schema ?? []), ...this.breadcrumbs(path, page)]);
  }

  private canonical(href: string | null): void {
    let link = this.doc.head.querySelector('link[rel="canonical"]');
    if (!href) return void link?.remove();
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private breadcrumbs(path: string, page: PageMeta): Record<string, unknown>[] {
    if (path === '/' || path === '') return [];
    const trail: [string, string][] = [['Home', '/'], ...(page.crumbs ?? []), [page.title, path]];
    return [{
      '@type': 'BreadcrumbList',
      itemListElement: trail.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: this.url(to) })),
    }];
  }

  private schema(items: Record<string, unknown>[]): void {
    this.doc.getElementById('page-schema')?.remove();
    if (!items.length) return;
    const el = this.doc.createElement('script');
    el.id = 'page-schema';
    el.setAttribute('type', 'application/ld+json');
    // "<" is escaped so that no text can end the script element early
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': items }).replace(/</g, '\\u003c');
    this.doc.head.appendChild(el);
  }
}
