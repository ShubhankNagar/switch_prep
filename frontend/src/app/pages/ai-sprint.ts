import { Component, computed, effect, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { SprintDay } from '../core/models';
import { ProgressService, todayIso } from '../core/progress.service';
import { SPRINT_DAYS, TrackService, requiredTasks } from '../core/track.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { TaskList } from '../shared/task-list';
import { PageState, ProgressBar } from '../shared/ui';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-ai-sprint',
  imports: [FormsModule, RouterLink, MarkdownPipe, TaskList, ProgressBar, PageState, PageHead],
  template: `
    <app-page-head art="plan">
      <h1>8-week AI engineer sprint</h1>
      @if (sprint(); as s) {
        <p class="muted">{{ s.intro }}</p>
        <div class="md intro" [innerHTML]="s.honest | md"></div>
        <app-progress-bar [done]="doneAll()" [total]="allKeys().length" />
      }
    </app-page-head>
    @if (sprint(); as s) {
      @if (!track.isAi() || !track.startDate()) {
        <div class="banner">
          <span class="grow">Start the sprint and it takes over your dashboard, menu and daily routine. Your Java progress stays, and you can switch back any time.</span>
          <button class="btn primary" (click)="track.choose('ai')">Start day 1 today</button>
        </div>
      } @else {
        <section class="card sprint-settings">
          <label>Day 1 <input type="date" [ngModel]="track.startDate()" (ngModelChange)="track.setStart($event)" /></label>
          <div class="seg" role="group" aria-label="Pace">
            <button [class.active]="track.pace() === 1" [attr.aria-pressed]="track.pace() === 1" (click)="track.setPace(1)">
              8 weeks <span class="muted">about 2 h a day</span></button>
            <button [class.active]="track.pace() === 2" [attr.aria-pressed]="track.pace() === 2" (click)="track.setPace(2)">
              4 weeks <span class="muted">4 to 5 h a day</span></button>
          </div>
          <span class="muted small">{{ position() }}</span>
        </section>
      }

      @if (selected(); as d) {
        <section class="card day-detail" id="day">
          <div class="card-head">
            <h2>Day {{ d.day }}: {{ d.title }}</h2>
            <div class="row">
              @if (d.day > 1) { <a class="btn small" [routerLink]="['/ai-sprint', d.day - 1]">Day {{ d.day - 1 }}</a> }
              @if (d.day < last) { <a class="btn small" [routerLink]="['/ai-sprint', d.day + 1]">Day {{ d.day + 1 }}</a> }
            </div>
          </div>
          <p class="muted">Week {{ d.week }} · about {{ hours(d.minutes) }} · a tick here also ticks the lesson, lab or question itself</p>
          <app-task-list [tasks]="d.tasks" [details]="true" />
        </section>
      }

      @for (w of s.weeks; track w.week) {
        <section class="week">
          <h2><span class="floor-num">Week {{ w.week }}</span> <a [routerLink]="['/ai', w.module]">{{ w.title }}</a></h2>
          <p class="muted">{{ w.goal }}</p>
          <div class="day-grid seven">
            @for (d of daysOf(s.days, w.week); track d.day) {
              <a class="day-cell" [routerLink]="['/ai-sprint', d.day]" [class.today]="isToday(d)"
                 [class.active]="d.day === selected()?.day" [class.mock]="isMock(d)" [class.complete]="done(d) === required(d).length">
                <i class="day-pane" [class.part]="done(d) > 0" aria-hidden="true"></i>
                <span class="day-num">Day {{ d.day }}</span>
                <span class="day-title">{{ d.title }}</span>
              </a>
            }
          </div>
          <details class="gate">
            <summary>Week {{ w.week }} gate: {{ w.gate.length }} checks before you move on</summary>
            <ul>@for (g of w.gate; track g) { <li>{{ g }}</li> }</ul>
          </details>
        </section>
      }
    } @else {
      <app-page-state [loading]="res.isLoading()" backLink="/ai" backLabel="AI engineer course" />
    }
  `,
})
export class AiSprintPage {
  protected progress = inject(ProgressService);
  protected track = inject(TrackService);
  private content = inject(ContentService);
  day = input<string>();
  protected last = SPRINT_DAYS;

  protected res = this.content.use(this.content.sprint);
  protected sprint = computed(() => (this.res.value()?.days.length ? this.res.value() : undefined));
  protected selected = computed(() => {
    const n = this.day() ? Number(this.day()) : this.track.sprintDay();
    return this.sprint()?.days.find(d => d.day === n);
  });
  protected allKeys = computed(() => (this.sprint()?.days ?? []).flatMap(d => d.tasks.map(t => t.key)));
  protected doneAll = computed(() => this.progress.countDone(this.allKeys()));
  protected position = computed(() => {
    if (this.track.finished()) return 'All days are behind you. Finish what is open and keep interviewing.';
    if ((this.track.startDate() ?? '') > todayIso()) return 'Starts on that date.';
    return `Today is day ${this.track.calendarDay()} of ${this.track.calendarLength()}`;
  });

  constructor() {
    effect(() => {
      if (this.day() && this.selected()) {
        setTimeout(() => document.getElementById('day')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    });
  }

  isToday(d: SprintDay) { return this.track.isAi() && this.track.todayDays().some(t => t.day === d.day); }
  daysOf(days: SprintDay[], week: number) { return days.filter(d => d.week === week); }
  isMock(d: SprintDay) { return d.tasks.some(t => t.type === 'mock'); }
  required = requiredTasks;
  done(d: SprintDay) { return this.progress.countDone(requiredTasks(d).map(t => t.key)); }
  hours(minutes: number) {
    const h = Math.floor(minutes / 60), m = Math.round((minutes % 60) / 5) * 5;
    return m === 60 ? `${h + 1} h` : m ? `${h} h ${m} min` : `${h} h`;
  }
}
