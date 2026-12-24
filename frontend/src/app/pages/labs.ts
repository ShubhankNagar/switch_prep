import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { ProgressService } from '../core/progress.service';
import { DoneToggle, ProgressBar } from '../shared/ui';
import { PageHead } from '../shared/page-head';

const WEEK_TITLES: Record<number, string> = {
  1: 'Calling models', 2: 'Retrieval', 3: 'Evals', 4: 'Agents', 5: 'Production', 6: 'Inside the model',
};

@Component({
  selector: 'app-labs',
  imports: [RouterLink, DoneToggle, ProgressBar, PageHead],
  template: `
    <app-page-head art="labs">
      <h1>Python labs</h1>
      <p class="muted">The small pieces of the AI stack that interviewers ask you to write by hand. Python runs right here in your browser,
        with nothing to install. Aim to write each one from a blank page in under 20 minutes.</p>
      <app-progress-bar [done]="done()" [total]="labs().length" />
    </app-page-head>
    @for (g of groups(); track g.week) {
      <h2 class="section-title">{{ g.title }} <span class="muted small">· sprint week {{ g.week }}</span></h2>
      <div class="topic-list">
        @for (l of g.items; track l.id) {
          <a class="card topic" [routerLink]="['/labs', l.id]" [class.done]="progress.isDone(key(l.id))">
            <app-done-toggle [key]="key(l.id)" section="labs" />
            <div class="grow"><h3>{{ l.title }}</h3><p class="muted small">{{ l.why }}</p></div>
            <span class="muted small nowrap">{{ l.minutes }} min</span>
          </a>
        }
      </div>
    } @empty { <p class="muted">Loading…</p> }
  `,
})
export class LabsPage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  private res = this.content.use(this.content.labs);
  protected key = keys.lab;
  protected labs = computed(() => this.res.value() ?? []);
  protected done = computed(() => this.progress.countDone(this.labs().map(l => keys.lab(l.id))));
  protected groups = computed(() => [...new Set(this.labs().map(l => l.week))]
    .map(week => ({ week, title: WEEK_TITLES[week] ?? `Week ${week}`, items: this.labs().filter(l => l.week === week) })));
}
