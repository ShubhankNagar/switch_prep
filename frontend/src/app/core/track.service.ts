import { Injectable, computed, effect, inject } from '@angular/core';
import { ContentService } from './content.service';
import { SprintDay, SprintTask } from './models';
import { ProgressService, toIso, todayIso } from './progress.service';

export type Track = 'java' | 'ai';
export const SPRINT_DAYS = 56;

/** Settings are stored as notes on these keys, so they sync, export and import like any other progress. */
const PREF = { track: 'pref:track', start: 'pref:ai-start', pace: 'pref:ai-pace' };
const DAY_MS = 86400000;
const midnight = (iso: string) => new Date(iso + 'T00:00:00').getTime();

/** Sprint days that fall on a date: one a day over 8 weeks, or two a day over 4. Empty outside the sprint. */
export function sprintDaysOn(date: string, start: string, pace: 1 | 2): number[] {
  const elapsed = Math.round((midnight(date) - midnight(start)) / DAY_MS);
  const first = elapsed * pace + 1;
  if (elapsed < 0 || first > SPRINT_DAYS) return [];
  return pace === 1 ? [first] : [first, first + 1];
}

/**
 * Which job the learner prepares for. It decides what the dashboard, menu, mock interview and daily routine show first;
 * every page stays reachable on both tracks. Until someone chooses, the site behaves as the Java backend track.
 */
@Injectable({ providedIn: 'root' })
export class TrackService {
  private progress = inject(ProgressService);
  private content = inject(ContentService);

  readonly chosen = computed<Track | null>(() => {
    const t = this.progress.note(PREF.track);
    return t === 'ai' || t === 'java' ? t : null;
  });
  readonly isAi = computed(() => this.chosen() === 'ai');
  /** First day of the sprint, or null while it has not been started. */
  readonly startDate = computed(() => this.progress.note(PREF.start) || null);
  readonly pace = computed<1 | 2>(() => (this.progress.note(PREF.pace) === '2' ? 2 : 1));

  /** Loaded once someone is on the sprint, not for every visitor. */
  readonly days = computed<SprintDay[]>(() => this.content.sprint.value()?.days ?? []);

  /** Calendar day of the sprint, from 1. Stays at 1 before the start date and grows past the end. */
  readonly calendarDay = computed(() => {
    const start = this.startDate();
    return start ? Math.max(1, Math.round((midnight(todayIso()) - midnight(start)) / DAY_MS) + 1) : 1;
  });
  readonly calendarLength = computed(() => SPRINT_DAYS / this.pace());
  readonly finished = computed(() => this.calendarDay() > this.calendarLength());
  /** Today's place in the plan (the first of the two days at the fast pace). */
  readonly sprintDay = computed(() => Math.min(SPRINT_DAYS, (this.calendarDay() - 1) * this.pace() + 1));
  readonly todayDays = computed(() => {
    if (this.finished()) return [];
    const first = this.sprintDay();
    return this.days().filter(d => d.day >= first && d.day < first + this.pace());
  });

  constructor() {
    effect(() => {
      if (this.isAi() || this.startDate()) void this.content.sprint.load();
    });
  }

  /** Sprint tasks scheduled for a date; empty on the Java track. */
  tasksOn(date: string): SprintTask[] {
    const start = this.startDate();
    if (!this.isAi() || !start) return [];
    const on = sprintDaysOn(date, start, this.pace());
    return this.days().filter(d => on.includes(d.day)).flatMap(d => d.tasks);
  }

  choose(track: Track): void {
    this.set(PREF.track, track);
    if (track === 'ai' && !this.startDate()) this.setStart(todayIso());
  }

  setStart(date: string): void {
    if (date) this.set(PREF.start, date);
  }

  /** Changes the pace and moves the start date, so today keeps its place in the plan. */
  setPace(pace: 1 | 2): void {
    if (pace === this.pace()) return;
    if (this.startDate()) {
      const d = new Date();
      d.setDate(d.getDate() - Math.floor((this.sprintDay() - 1) / pace));
      this.setStart(toIso(d));
    }
    this.set(PREF.pace, String(pace));
  }

  private set(key: string, value: string): void {
    this.progress.setNote(key, 'pref', value);
  }
}

/** Tasks that make a sprint day complete. Revision and catch-up slots are there when needed. */
export const requiredTasks = (d: SprintDay) => d.tasks.filter(t => t.type !== 'revise');
