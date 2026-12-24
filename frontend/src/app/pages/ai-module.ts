import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { AiOutline } from '../core/models';
import { RecentService } from '../core/recent.service';
import { ProgressService } from '../core/progress.service';
import { SeoService, plainText } from '../core/seo.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { PageFoot } from '../shared/page-foot';
import { DoneToggle, NoteBox, PageState } from '../shared/ui';

@Component({
  selector: 'app-ai-module',
  imports: [RouterLink, MarkdownPipe, DoneToggle, NoteBox, PageState, PageFoot],
  template: `
    <a routerLink="/ai" class="back">← AI engineer course</a>
    @if (data(); as d) {
      <p class="eyebrow">@if (d.m.track) { Sprint week {{ d.m.order - 100 }} of 8 } @else { Module {{ d.m.order }} · {{ d.m.level }} · {{ d.m.weeks }} week(s) }</p>
      <h1>{{ d.m.title }}</h1>
      <p>{{ d.m.description }}</p>
      <section class="card">
        <h2>You will be able to</h2>
        <ul>@for (o of d.m.outcomes; track $index) { <li>{{ o }}</li> }</ul>
      </section>
      <h2 class="section-title">Lessons</h2>
      <div class="topic-list">
        @for (l of d.m.lessons; track l.id; let i = $index) {
          <a class="card topic" [routerLink]="['/ai', d.m.id, l.id]" [class.done]="progress.isDone(lessonKey(l.id))">
            <app-done-toggle [key]="lessonKey(l.id)" section="ai" />
            <div class="grow"><h3>{{ i + 1 }}. {{ l.title }}</h3>@if (l.idea) { <p class="muted small">{{ l.idea }}</p> }</div>
            <span class="muted small">{{ l.minutes }} min
              @if (progress.bestAttempt(quizKey(l.id)); as b) { · quiz {{ b.score }}/{{ b.total }} }</span>
          </a>
        }
      </div>
      <section class="card project">
        <div class="card-head">
          <h2>{{ d.m.track ? 'Build this week' : 'Module project' }}: {{ d.m.project.title }}</h2>
          <app-done-toggle [key]="projectKey()" section="ai" label="Mark complete" doneLabel="Completed" />
        </div>
        <div class="md" [innerHTML]="d.m.project.description | md"></div>
        <app-note-box [key]="projectKey()" section="ai" />
      </section>
      @if (d.m.gate; as gate) {
        <section class="card">
          <h2>Week {{ d.m.order - 100 }} gate</h2>
          <p class="muted">Don't move on until you can honestly say yes to each one.</p>
          <ul>@for (g of gate; track g) { <li>{{ g }}</li> }</ul>
          <div class="row wrap">
            <a class="btn" [routerLink]="['/ai-sprint', (d.m.order - 100) * 7]">Open the gate day</a>
            <a class="btn" routerLink="/mock" [queryParams]="{ track: 'ai' }">Mock interview</a>
          </div>
        </section>
      }
      <app-page-foot [prev]="d.prev" [next]="d.next" />
    } @else {
      <app-page-state [loading]="res().isLoading()" backLink="/ai" backLabel="AI Engineer Course" />
    }
  `,
})
export class AiModulePage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  module = input.required<string>();
  protected res = computed(() => this.content.aiModule(this.module()));
  protected lessonKey = keys.aiLesson;
  protected quizKey = keys.aiQuiz;
  protected projectKey = computed(() => keys.aiProject(this.module()));
  protected data = computed(() => {
    const m = this.res().value();
    if (!m) return undefined;
    // previous and next stay within the sprint or the full course
    const all = (this.content.outline.value()?.ai ?? []).filter(x => x.track === m.track);
    const i = all.findIndex(x => x.id === m.id);
    const link = (x?: AiOutline) => x && { title: x.title, link: `/ai/${x.id}` };
    return { m, prev: link(all[i - 1]), next: link(all[i + 1]) };
  });

  constructor() {
    inject(SeoService).describe(() => {
      const m = this.data()?.m;
      return m ? { title: `${m.title}: free ${m.track ? 'AI engineer sprint week' : 'AI course module'}`, description: plainText(m.description) } : { noindex: true };
    });
    inject(RecentService).track(() => {
      const d = this.data();
      return d ? d.m.title : undefined;
    });
  }
}
