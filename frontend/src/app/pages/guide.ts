import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { SeoService, plainText } from '../core/seo.service';
import { TrackService } from '../core/track.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { PageFoot } from '../shared/page-foot';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-guide',
  imports: [RouterLink, MarkdownPipe, PageHead, PageFoot],
  template: `
    <app-page-head art="guide">
      <h1>Job switch guide</h1>
      <p class="muted">Everything outside of studying: resume, where to apply, referrals, interview process by company,
        switching to AI engineering, and how to negotiate.</p>
    </app-page-head>
    <div class="notes-layout">
      <nav class="toc card" aria-label="Sections">
        @for (s of sections(); track s.id; let i = $index) {
          <a [routerLink]="['/guide', s.id]" [class.active]="idx() === i">{{ s.title }}</a>
        }
      </nav>
      @if (sections()[idx()]; as s) {
        <article class="card md article">
          <h2>{{ s.title }}</h2>
          <div [innerHTML]="s.content | md"></div>
        </article>
      }
    </div>
    <app-page-foot [prev]="at(idx() - 1)" [next]="at(idx() + 1)" />
  `,
})
export class GuidePage {
  private content = inject(ContentService);
  private res = this.content.use(this.content.guide);
  protected sections = computed(() => this.res.value()?.sections ?? []);
  private track = inject(TrackService);
  /** /guide/<id> opens a section; otherwise the AI track starts at its own chapter. */
  section = input<string>();
  protected idx = computed(() => {
    const wanted = this.section() ?? (this.track.isAi() ? 'ai-switch' : '');
    return Math.max(0, this.sections().findIndex(s => s.id === wanted));
  });

  constructor() {
    inject(SeoService).describe(() => {
      const s = this.section() ? this.sections()[this.idx()] : undefined;
      return s && { title: `${s.title}: job switch guide`, description: plainText(s.content) };
    });
  }

  at(i: number) {
    const s = this.sections()[i];
    return s && { title: s.title, link: `/guide/${s.id}` };
  }
}
