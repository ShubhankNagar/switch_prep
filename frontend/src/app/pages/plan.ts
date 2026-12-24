import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { PlanDay } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { TaskList, TaskRow } from '../shared/task-list';
import { ProgressBar } from '../shared/ui';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-plan',
  imports: [RouterLink, ProgressBar, MarkdownPipe, TaskList, PageHead],
  template: `
    <app-page-head art="plan">
      <h1>60-day study plan</h1>
      @if (plan(); as p) {
        <div class="md intro" [innerHTML]="p.intro | md"></div>
        <p class="muted">Time budget: {{ p.hoursPerDay }}</p>
        <app-progress-bar [done]="doneAll()" [total]="totalAll()" />
      }
    </app-page-head>
    @if (plan(); as p) {
      @if (selected(); as d) {
        <section class="card day-detail" id="day">
          <div class="card-head">
            <h2>Day {{ d.day }}: {{ d.title }}</h2>
            <div class="row">
              @if (d.day > 1) { <a class="btn small" [routerLink]="['/plan', d.day - 1]">Day {{ d.day - 1 }}</a> }
              @if (d.day < 60) { <a class="btn small" [routerLink]="['/plan', d.day + 1]">Day {{ d.day + 1 }}</a> }
              @if (d.day === 60) { <a class="btn small primary" routerLink="/final-round">Final round</a> }
            </div>
          </div>
          <p class="muted">{{ d.focus }}</p>
          <app-task-list [tasks]="rows(d)" [details]="true" />
        </section>
      }

      @for (w of p.weeks; track w.week) {
        <section class="week">
          <h2><span class="floor-num">Week {{ w.week }}</span> {{ w.title }}</h2>
          <p class="muted">{{ w.goal }}</p>
          <div class="day-grid seven">
            @for (d of daysOf(p.days, w.week); track d.day) {
              <a class="day-cell" [routerLink]="['/plan', d.day]"
                 [class.today]="d.day === progress.currentDay()" [class.active]="d.day === selected()?.day"
                 [class.mock]="isMock(d)" [class.complete]="dayDone(d) === required(d).length">
                <i class="day-pane" [class.part]="dayDone(d) > 0" aria-hidden="true"></i>
                <span class="day-num">Day {{ d.day }}</span>
                <span class="day-title">{{ d.title }}</span>
              </a>
            }
          </div>
        </section>
      }
    } @else {
      <p class="muted">Loading…</p>
    }
  `,
})
export class PlanPage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  day = input<string>();

  private res = this.content.use(this.content.plan);
  protected plan = computed(() => this.res.value());

  protected selected = computed(() => {
    const p = this.plan();
    if (!p) return undefined;
    const n = this.day() ? Number(this.day()) : Math.min(this.progress.currentDay(), 60);
    return p.days.find(d => d.day === n);
  });

  private allKeys = computed(() => (this.plan()?.days ?? []).flatMap(d => d.tasks.map(t => keys.plan(d.day, t.id))));
  protected totalAll = computed(() => this.allKeys().length);
  protected doneAll = computed(() => this.progress.countDone(this.allKeys()));

  constructor() {
    effect(() => {
      if (this.day() && this.selected()) {
        setTimeout(() => document.getElementById('day')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    });
  }

  rows(d: PlanDay): TaskRow[] { return d.tasks.map(t => ({ ...t, key: keys.plan(d.day, t.id), section: 'plan' })); }
  daysOf(days: PlanDay[], week: number) { return days.filter(d => d.week === week); }
  /** Tasks that count toward finishing a day (AI-course lessons are optional). */
  required(d: PlanDay) { return d.tasks.filter(t => t.type !== 'ai'); }
  isMock(d: PlanDay) { return d.tasks.some(t => t.type === 'mock'); }
  dayDone(d: PlanDay) { return this.progress.countDone(this.required(d).map(t => keys.plan(d.day, t.id))); }
}
