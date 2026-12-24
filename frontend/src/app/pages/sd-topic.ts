import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { SdOutlineTopic } from '../core/models';
import { RecentService } from '../core/recent.service';
import { SeoService, plainText } from '../core/seo.service';
import { Article } from '../shared/article';
import { PageFoot } from '../shared/page-foot';
import { DoneToggle, NoteBox, PageState, ReviseToggle } from '../shared/ui';
import { QaList } from '../shared/qa-list';

@Component({
  selector: 'app-sd-topic',
  imports: [RouterLink, Article, DoneToggle, ReviseToggle, NoteBox, QaList, PageState, PageFoot],
  template: `
    <a routerLink="/system-design" class="back">← System design</a>
    @if (data(); as d) {
      <p class="eyebrow">{{ d.group.name }} · {{ d.t.level }} · {{ d.t.minutes }} min read</p>
      <h1>{{ d.t.title }}</h1>
      <div class="row wrap actions">
        <app-done-toggle [key]="key()" section="sd" label="Mark as learned" doneLabel="Learned" />
        <app-revise-toggle [key]="key()" section="sd" [label]="true" />
      </div>
      <app-article [text]="d.t.content" />

      <section class="card keypoints">
        <h2>Key points to revise</h2>
        <ul>@for (k of d.t.keyPoints; track $index) { <li>{{ k }}</li> }</ul>
      </section>

      @if (d.t.interviewQuestions.length) {
        <h2 class="section-title">Interview questions</h2>
        <app-qa-list [items]="d.t.interviewQuestions" [trackKeys]="false" />
      }

      <section class="card"><app-note-box [key]="key()" section="sd" /></section>

      @if (d.t.sources.length) {
        <section class="sources muted small">
          <b>Sources & further reading:</b>
          @for (s of d.t.sources; track s.url) { <a [href]="s.url" target="_blank" rel="noopener">{{ s.title }}</a> }
        </section>
      }
      <app-page-foot [prev]="d.prev" [next]="d.next" />
    } @else {
      <app-page-state [loading]="res().isLoading()" backLink="/system-design" backLabel="All system design topics" />
    }
  `,
})
export class SdTopicPage {
  private content = inject(ContentService);
  group = input.required<string>();
  topic = input.required<string>();
  protected res = computed(() => this.content.sdTopic(this.group(), this.topic()));
  protected key = computed(() => keys.sd(this.topic()));
  protected data = computed(() => {
    const t = this.res().value();
    const group = this.content.outline.value()?.sd.find(g => g.id === this.group());
    if (!group || !t) return undefined;
    const i = group.topics.findIndex(t => t.id === this.topic());
    const link = (x?: SdOutlineTopic) => x && { title: x.title, link: `/system-design/${group.id}/${x.id}` };
    return { group, t, prev: link(group.topics[i - 1]), next: link(group.topics[i + 1]) };
  });

  constructor() {
    inject(SeoService).describe(() => {
      const d = this.data();
      return d ? {
        title: `${d.t.title}: system design interview guide`, description: plainText(d.t.summary),
        schema: [{ '@type': 'TechArticle', headline: d.t.title, proficiencyLevel: d.t.level, timeRequired: `PT${d.t.minutes}M`, inLanguage: 'en', isAccessibleForFree: true }],
      } : { noindex: true };
    });
    inject(RecentService).track(() => {
      const d = this.data();
      return d ? d.t.title : undefined;
    });
  }
}
