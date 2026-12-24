import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { AiLesson } from '../core/models';
import { RecentService } from '../core/recent.service';
import { SeoService, plainText } from '../core/seo.service';
import { AiWidget } from '../shared/ai-widgets';
import { Article } from '../shared/article';
import { Icon } from '../shared/icon';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { PageFoot } from '../shared/page-foot';
import { Quiz } from '../shared/quiz';
import { DoneToggle, NoteBox, PageState, ReviseToggle } from '../shared/ui';

@Component({
  selector: 'app-ai-lesson',
  imports: [RouterLink, MarkdownPipe, Icon, AiWidget, Quiz, DoneToggle, ReviseToggle, NoteBox, PageState, PageFoot, Article],
  template: `
    @if (data(); as d) {
      <a [routerLink]="['/ai', d.m.id]" class="back">← {{ d.m.title }}</a>
      <p class="eyebrow">{{ d.m.track ? 'Sprint week ' + (d.m.order - 100) : 'Module ' + d.m.order }} · Lesson {{ d.index + 1 }} of {{ d.m.lessons.length }} · {{ d.l.minutes }} min</p>
      <h1>{{ d.l.title }}</h1>
      <div class="row wrap actions">
        <app-done-toggle [key]="key()" section="ai" label="Mark lesson complete" doneLabel="Completed" />
        <app-revise-toggle [key]="key()" section="ai" [label]="true" />
      </div>
      <app-article [text]="d.l.content">@if (d.l.idea) { <p class="lead">{{ d.l.idea }}</p> }</app-article>
      @if (d.l.widget; as w) { <app-ai-widget [id]="w" /> }
      @if (d.l.trap; as t) {
        <div class="grid two trap-pair">
          <div class="trap-block wrong"><h4>The usual mistake</h4><div class="md" [innerHTML]="t.mistake | md"></div></div>
          <div class="trap-block right"><h4>Do this</h4><div class="md" [innerHTML]="t.fix | md"></div></div>
        </div>
      }
      @if (d.l.say) {
        <section class="card say-card"><h2><app-icon name="message" />Say it in an interview</h2><div class="md" [innerHTML]="d.l.say | md"></div></section>
      }
      <section class="card">
        <h2>{{ d.m.track ? 'Now do it' : 'Exercise' }}</h2>
        <div class="md" [innerHTML]="d.l.exercise | md"></div>
        @if (d.l.lab) { <a class="btn primary" [routerLink]="['/labs', d.l.lab]"><app-icon name="terminal" />Open the lab</a> }
      </section>
      @if (d.l.quiz.length) {
        <h2 class="section-title">Check your understanding</h2>
        <app-quiz [questions]="d.l.quiz" [quizKey]="quizKey()" />
      }
      <section class="card"><app-note-box [key]="key()" section="ai" /></section>
      @if (d.l.resources.length) {
        <section class="card">
          <h2>{{ d.m.track ? 'Best source, if you want more' : 'Go deeper (free)' }}</h2>
          <ul class="resources">
            @for (r of d.l.resources; track r.url) {
              <li><span class="tag">{{ r.type }}</span> <a [href]="r.url" target="_blank" rel="noopener">{{ r.title }}</a>
                @if (r.note) { <span class="muted small"> · {{ r.note }}</span> }</li>
            }
          </ul>
          @if (d.l.deeper) { <p class="muted small">Full course lesson on this topic: <a [routerLink]="'/ai/' + d.l.deeper">{{ deeperTitle() }}</a></p> }
        </section>
      }
      <app-page-foot [prev]="d.prev" [next]="d.next" />
    } @else {
      <app-page-state [loading]="res().isLoading()" backLink="/ai" backLabel="AI Engineer Course" />
    }
  `,
})
export class AiLessonPage {
  private content = inject(ContentService);
  module = input.required<string>();
  lesson = input.required<string>();
  protected res = computed(() => this.content.aiModule(this.module()));
  protected key = computed(() => keys.aiLesson(this.lesson()));
  protected quizKey = computed(() => keys.aiQuiz(this.lesson()));
  protected data = computed(() => {
    const m = this.res().value();
    if (!m) return undefined;
    const index = m.lessons.findIndex(l => l.id === this.lesson());
    const link = (l?: AiLesson) => l && { title: l.title, link: `/ai/${m.id}/${l.id}` };
    return index < 0 ? undefined : { m, l: m.lessons[index], index, prev: link(m.lessons[index - 1]),
      next: link(m.lessons[index + 1]) ?? { title: m.track ? "This week's build" : 'Module project', link: `/ai/${m.id}` } };
  });

  protected deeperTitle = computed(() => {
    const id = this.data()?.l.deeper?.split('/')[1];
    return (this.content.outline.value()?.ai ?? []).flatMap(m => m.lessons).find(l => l.id === id)?.title ?? 'open it';
  });

  constructor() {
    inject(SeoService).describe(() => {
      const d = this.data();
      return d ? {
        title: `${d.l.title}: AI engineer lesson`, description: plainText(d.l.idea ?? d.l.content),
        crumbs: [['AI engineer course', '/ai'], [d.m.title, `/ai/${d.m.id}`]],
        schema: [{ '@type': 'TechArticle', headline: d.l.title, timeRequired: `PT${d.l.minutes}M`, inLanguage: 'en', isAccessibleForFree: true }],
      } : { noindex: true };
    });
    inject(RecentService).track(() => {
      const d = this.data();
      return d ? d.l.title : undefined;
    });
  }
}
