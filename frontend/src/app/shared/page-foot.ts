import { DOCUMENT } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ISSUES_URL } from '../core/api.config';
import { Icon } from './icon';
import { ToastService } from './toast';

export interface PageLink { title: string; link: string; }

/** The end of a study page: the page before and after it, a way to share it, and a way to report a mistake. */
@Component({
  selector: 'app-page-foot',
  imports: [RouterLink, Icon],
  template: `
    @if (prev() || next()) {
      <nav class="pager" aria-label="Previous and next page">
        @if (prev(); as p) {
          <a class="card" rel="prev" [routerLink]="p.link"><span class="muted small">Previous</span><b>{{ p.title }}</b></a>
        }
        @if (next(); as n) {
          <a class="card next" rel="next" [routerLink]="n.link"><span class="muted small">Next</span><b>{{ n.title }}</b></a>
        }
      </nav>
    }
    <p class="page-tools muted small">
      <button class="link" (click)="share()"><app-icon name="share" />Share this page</button>
      <a [href]="issues" (pointerdown)="report($event)" (focus)="report($event)" target="_blank" rel="noopener"><app-icon name="flag" />Report a mistake</a>
    </p>
  `,
})
export class PageFoot {
  private title = inject(Title);
  private doc = inject(DOCUMENT);
  private toast = inject(ToastService);
  prev = input<PageLink>();
  next = input<PageLink>();

  protected issues = `${ISSUES_URL}/new`;
  /** Fills in the page just before the link is used: its title is set after this component is drawn. */
  protected report(e: Event) {
    (e.currentTarget as HTMLAnchorElement).href = `${this.issues}?title=${encodeURIComponent('Mistake on: ' + this.title.getTitle())}`
      + `&body=${encodeURIComponent(`Page: ${this.address()}\n\nWhat is wrong:\n`)}`;
  }

  async share() {
    const nav = this.doc.defaultView!.navigator;
    const url = this.address();
    try {
      if (nav.share && this.doc.defaultView!.matchMedia('(pointer: coarse)').matches) return await nav.share({ title: this.title.getTitle(), url });
      await nav.clipboard.writeText(url);
      this.toast.show('Link copied', { icon: 'check', key: 'copy' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') this.toast.show('Your browser blocked copying. Copy the address from the address bar.', { key: 'copy' });
    }
  }

  private address() {
    return (this.doc.querySelector('link[rel="canonical"]') as HTMLLinkElement | null)?.href ?? this.doc.location?.href ?? '';
  }
}
