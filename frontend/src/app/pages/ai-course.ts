import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { AiOutline } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { ProgressBar } from '../shared/ui';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-ai-course',
  imports: [RouterLink, ProgressBar, PageHead],
  template: `
    <app-page-head art="ai">
      <h1>AI engineer course</h1>
      <p class="muted">Two ways through. The sprint gets a working developer interview-ready in eight weeks. The full course explains every topic
        from zero, for when you want more depth.</p>
    </app-page-head>
    @for (g of groups(); track g.title) {
      <h2 class="section-title">{{ g.title }}</h2>
      <p class="muted">{{ g.note }}</p>
      <app-progress-bar [done]="doneOf(g.items)" [total]="totalOf(g.items)" />
      @if (g.sprint) {
        <div class="row wrap">
          <a class="btn primary" routerLink="/ai-sprint">Open the day-by-day plan</a>
          <a class="btn" routerLink="/labs">Python labs</a>
          <a class="btn" routerLink="/core/ai-engineer-interview/questions">Interview questions</a>
          <a class="btn" routerLink="/ai-career">AI jobs in 2027</a>
        </div>
      }
      <div class="module-list">
        @for (m of g.items; track m.id) {
          <a class="card module" [routerLink]="['/ai', m.id]">
            <span class="module-num">{{ g.sprint ? m.order - 100 : m.order }}</span>
            <div class="grow">
              <h3>{{ m.title }}</h3>
              <p class="muted small">{{ m.description }}</p>
              <app-progress-bar [done]="doneOf([m])" [total]="m.lessons.length + 1" />
            </div>
            <div class="topic-meta">
              @if (g.sprint) { <span class="tag">Week {{ m.order - 100 }}</span> }
              @else { <span class="tag" [class]="'tag lvl-' + m.level.toLowerCase()">{{ m.level }}</span> }
              <span class="muted small">{{ m.lessons.length }} lessons @if (!g.sprint) { · {{ m.weeks }} wk }</span>
            </div>
          </a>
        }
      </div>
    }
  `,
})
export class AiCoursePage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  private outline = this.content.use(this.content.outline);
  protected modules = computed(() => this.outline.value()?.ai ?? []);
  protected groups = computed(() => {
    const full = this.modules().filter(m => !m.track);
    const weeks = Math.round(full.reduce((s, m) => s + m.weeks, 0));
    return [
      { title: '8-week sprint', sprint: true, items: this.modules().filter(m => m.track === 'sprint'),
        note: 'Start here. Short lessons, one build a week, and the questions interviewers ask about each topic.' },
      { title: 'Full course', sprint: false, items: full,
        note: `Optional depth: Python from zero, machine learning, transformers, RAG, agents, fine-tuning and Spring AI. All of it takes about ${weeks} weeks at 8 to 10 hours a week, so pick what you need.` },
    ].filter(g => g.items.length);
  });
  private keysOf(m: AiOutline) { return [...m.lessons.map(l => keys.aiLesson(l.id)), keys.aiProject(m.id)]; }
  totalOf(ms: AiOutline[]) { return ms.reduce((n, m) => n + m.lessons.length + 1, 0); }
  doneOf(ms: AiOutline[]) { return this.progress.countDone(ms.flatMap(m => this.keysOf(m))); }
}
