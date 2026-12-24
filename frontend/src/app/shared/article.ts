import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, inject, input, signal, viewChild } from '@angular/core';
import { MarkdownPipe, headings } from './markdown.pipe';

/** Fewer sections than this need no list of contents. */
const MIN_SECTIONS = 3;

/** A long read: the text, with its sections listed beside it on wide screens and the one being read marked. */
@Component({
  selector: 'app-article',
  imports: [MarkdownPipe],
  template: `
    <article class="card article"><ng-content /><div #body class="md" [innerHTML]="text() | md"></div></article>
    @if (sections().length >= min) {
      <nav class="contents" aria-label="On this page">
        <p>On this page</p>
        <ul>
          @for (s of sections(); track s.id) {
            <li><a [href]="path + '#' + s.id" [class.active]="s.id === reading()" (click)="go($event, s.id)">{{ s.title }}</a></li>
          }
        </ul>
      </nav>
    }
  `,
  host: { class: 'article-layout', '[class.with-contents]': 'sections().length >= min' },
})
export class Article {
  text = input.required<string>();
  protected min = MIN_SECTIONS;
  protected sections = computed(() => headings(this.text()));
  protected reading = signal('');
  private doc = inject(DOCUMENT);
  protected path = this.doc.location?.pathname ?? '';
  private body = viewChild.required<ElementRef<HTMLElement>>('body');
  private watcher?: IntersectionObserver;

  constructor() {
    // runs in the browser only, after the text is on the page
    afterRenderEffect(() => {
      const sections = this.sections();
      this.watcher?.disconnect();
      this.reading.set('');
      this.path = this.doc.location.pathname;
      const found = [...this.body().nativeElement.querySelectorAll<HTMLElement>('h2')];
      // Angular's sanitizer drops ids from the text, so they are set here
      found.forEach((h, i) => (h.id = sections[i]?.id ?? ''));
      if (sections.length < MIN_SECTIONS) return;
      this.watcher = new IntersectionObserver(entries => {
        const top = entries.filter(e => e.isIntersecting).at(-1);
        if (top) this.reading.set(top.target.id);
      }, { rootMargin: '-64px 0px -70% 0px' });
      found.forEach(h => this.watcher!.observe(h));
      const wanted = decodeURIComponent(this.doc.location.hash.slice(1));
      if (wanted) this.doc.getElementById(wanted)?.scrollIntoView();
    });
    inject(DestroyRef).onDestroy(() => this.watcher?.disconnect());
  }

  go(e: Event, id: string) {
    e.preventDefault();
    this.doc.getElementById(id)?.scrollIntoView({ block: 'start' });
    this.doc.defaultView!.history.replaceState(this.doc.defaultView!.history.state, '', `${this.path}#${id}`);
    this.reading.set(id);
  }
}
