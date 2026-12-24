import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { isAiTrackItem, keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { Section } from '../core/models';
import { HabitService } from '../core/habit.service';
import { ProgressService, toIso, todayIso } from '../core/progress.service';
import { RecentService } from '../core/recent.service';
import { GOOGLE_CLIENT_ID } from '../core/api.config';
import { isDue } from '../core/review';
import { SPRINT_DAYS, TrackService, requiredTasks } from '../core/track.service';
import { trapOfTheDay } from '../shared/trap-card';
import { TaskList, TaskRow } from '../shared/task-list';
import { LinkPipe, ProgressBar, SegmentRing } from '../shared/ui';
import { SectionArt } from '../shared/page-head';
import { Tower } from '../shared/tower';
import { javaDays, sprintDays } from '../shared/tower-days';
import { Icon, habitIcon, habitTone } from '../shared/icon';

interface SectionCard { section: Section | 'sprint'; title: string; icon: string; link: string; unit: string; }

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Tower, ProgressBar, SegmentRing, SectionArt, TaskList, LinkPipe, Icon],
  template: `
    <section class="skyline" aria-labelledby="today-title">
      <app-tower [days]="days()" [now]="now()" [sign]="track.isAi() ? 'AI ENGINEER' : 'PRODUCT COMPANY'" [(pointed)]="pointed" (pick)="open($event)" />
      <div class="skyline-copy">
        <p class="skyline-where">{{ phase() }}</p>
        <h1 id="today-title">{{ headline() }}</h1>
        <p class="skyline-line">{{ invitation() }}</p>
        <div class="skyline-go">
          @if (nextTask(); as t) {
            @if (t.link) { <a class="btn glow" [routerLink]="t.link | link">{{ todayDone() ? 'Continue' : 'Start today' }}</a> }
            @else if (t.url) { <a class="btn glow" [href]="t.url" target="_blank" rel="noopener">{{ todayDone() ? 'Continue' : 'Start today' }} <app-icon name="external" /></a> }
            @else { <a class="btn glow" [routerLink]="todayLink()">{{ todayDone() ? 'Continue' : 'Start today' }}</a> }
            <span class="next-task"><span>{{ t.title }}</span><span class="num">{{ t.minutes }} min</span></span>
          } @else {
            <a class="btn glow" [routerLink]="todayLink()">Open {{ todayLabel() }}</a>
            @if (todayTasks()?.length) { <span class="next-task">Every task for today is done</span> }
          }
        </div>
      </div>
      <div class="floor-strip">
        <div class="floor-pick">
          <button class="icon-btn" (click)="floor.set(shownFloor() - 1)" [disabled]="shownFloor() <= 1" aria-label="One floor down"><app-icon name="chevron" class="turn-down" /></button>
          <p aria-live="polite"><b>{{ floorName() }}</b><span>{{ floorLit() }} of {{ floorDays().length }} lit</span></p>
          <button class="icon-btn" (click)="floor.set(shownFloor() + 1)" [disabled]="shownFloor() >= floorCount()" aria-label="One floor up"><app-icon name="chevron" class="turn-up" /></button>
        </div>
        <ul>
          @for (d of floorDays(); track d.day) {
            <li><a class="pane" [routerLink]="d.link" [class.lit]="d.done >= 1" [class.part]="d.done > 0 && d.done < 1" [class.now]="d.day === now()"
                   [class.mock]="d.mock" [class.pointed]="d.day === pointed()" [attr.aria-current]="d.day === now() ? 'date' : null"
                   (mouseenter)="pointed.set(d.day)" (mouseleave)="pointed.set(null)" (focus)="pointed.set(d.day)" (blur)="pointed.set(null)">
              <i aria-hidden="true"></i><span><b>Day {{ d.day }}</b><span>{{ d.title }}</span>
              <span class="sr-only">{{ d.done >= 1 ? ', done' : d.done > 0 ? ', started' : '' }}{{ d.mock ? ', mock interview' : '' }}</span></span></a></li>
          }
        </ul>
      </div>
    </section>

    <dl class="tally live">
      <div><dt>windows lit</dt><dd>{{ daysComplete() }}<small> of {{ days().length }}</small></dd></div>
      <div><dt>day streak</dt><dd>{{ progress.streak() }}</dd></div>
      <div><dt>items done</dt><dd>{{ totalDone() }}</dd></div>
      <div><dt>{{ track.isAi() ? 'of the sprint' : 'of everything' }}</dt><dd>{{ overallPct() }}<small>%</small></dd></div>
      <p>{{ startsLater() ? 'Starts' : 'Started' }} {{ startLabel() }} <a [routerLink]="track.isAi() ? '/ai-sprint' : '/account'">Change</a></p>
    </dl>

    @if (!track.chosen()) {
      <section class="card chooser" aria-labelledby="choose-title">
        <h2 id="choose-title">Which job are you preparing for?</h2>
        <p class="muted small">This sets your plan, menu and mock interviews. You can switch any time and keep your progress.</p>
        <div class="grid two">
          <button class="choice tone-ai" (click)="track.choose('ai')">
            <span class="tile"><app-icon name="rocket" /></span>
            <span><b>AI engineer</b><span class="muted small">8 weeks, or 4 at full pace. LLM apps, RAG, agents, evals, Python labs, AI interview rounds.</span></span></button>
          <button class="choice tone-plan" (click)="track.choose('java')">
            <span class="tile"><app-icon name="calendar" /></span>
            <span><b>Java backend</b><span class="muted small">60 days plus a 14-day final round. DSA, system design, Spring Boot, core subjects.</span></span></button>
        </div>
      </section>
    }

    @if (isNew()) {
      <section class="card start-here">
        <h2>Start here</h2>
        <p class="muted small">{{ track.isAi() ? 'The goal: ready to interview as an AI engineer, with three projects you can defend. Applications start in week 5.'
          : 'The goal: a product-company offer (~15 LPA) after 60 days of study and 14 days of final-round practice.' }}</p>
        <ol>
          <li><b>Set your day 1</b>It is {{ startLabel() }}. Started earlier or starting later?
            <a [routerLink]="track.isAi() ? '/ai-sprint' : '/account'">Change the start date</a></li>
          <li><b>Work through today's plan</b>Tick each task as you finish it. Every item on the site has a done box
            and a star for revising later</li>
          <li><b>Find weak spots fast</b>Press <kbd>/</kbd> to search everything, or try the
            <a routerLink="/traps">trap of the day</a>, the questions most candidates get wrong</li>
        </ol>
        <p class="muted small">Progress saves in this browser.
          @if (canSync()) { <a routerLink="/account">Sign in with Google</a> to keep it on every device. }</p>
      </section>
    }

    @if (resume(); as r) {
      <a class="card resume" [routerLink]="r.link | link" [attr.data-tone]="sectionOf(r.link)">
        <span class="tile"><app-icon name="book" /></span>
        <span class="grow"><span class="muted small">Continue where you left off</span><br /><b>{{ r.title }}</b></span>
        <span class="btn small primary">Resume</span>
      </a>
    }

    @if (behind() > 0) {
      <div class="banner warn">{{ behind() }} plan {{ behind() === 1 ? 'task' : 'tasks' }} from earlier days still open.
        <a [routerLink]="track.isAi() ? '/ai-sprint' : '/plan'">Catch up in the plan</a></div>
    }

    <div class="dash-main">
      <div class="dash-side">
        <section class="card" [class.tone-ai]="track.isAi()" [class.tone-plan]="!track.isAi()">
          <div class="card-head">
            <h2>Today's plan</h2>
            <a [routerLink]="todayLink()" class="card-link">Open {{ todayLabel() }} <app-icon name="chevron" /></a>
          </div>
          @if (todayTasks(); as tasks) {
            <p class="muted small">{{ todayFocus() }}</p>
            <div class="today-meta">
              <span><span class="num">{{ todayDone() }}/{{ tasks.length }}</span> done</span>
              <app-progress-bar [done]="todayDone()" [total]="tasks.length" [showLabel]="false" />
              <span><span class="num">{{ todayMinutes() }}</span> min</span>
            </div>
            <app-task-list [tasks]="tasks" />
          } @else if (track.isAi() && track.finished()) {
            <p>The eight weeks are behind you. Keep going with 15 applications and a <a routerLink="/mock">mock interview</a> a week, and finish what is
              still open in <a routerLink="/ai-sprint">the plan</a>.</p>
          } @else if (track.isAi()) {
            <p class="muted">Loading plan…</p>
          } @else if (progress.currentDay() > 60 && progress.currentDay() <= 74) {
            <p>You're in the final round. Today's set is
              <a [routerLink]="['/final-round', progress.currentDay() - 60]">day {{ progress.currentDay() - 60 }}</a>.</p>
          } @else if (progress.currentDay() > 74) {
            <p>You've finished the plan and the final round. Keep working through your
              <a routerLink="/revision">revision list</a> and take mock interviews again.</p>
          } @else {
            <p class="muted">Loading plan…</p>
          }
        </section>

        <a class="card mock-card tone-mock" routerLink="/mock">
          <span class="grow"><b>Mock interview</b>
            <span class="muted small">10 questions out loud, timed, graded against the model answer</span></span>
          <app-section-art name="mock" />
        </a>
      </div>

      <div class="dash-side">
        <section class="card">
          <div class="card-head">
            <h2>Routine</h2>
            <a routerLink="/habits" class="card-link">Open <app-icon name="chevron" /></a>
          </div>
          <div class="routine-now">
            <app-segment-ring [segments]="routineShares()"><b>{{ routineMet() }}</b></app-segment-ring>
            <p><b>{{ routineMet() }} of {{ habits.today().statuses.length }} habits today</b><br />
              <span class="muted small"><span class="num">{{ habits.streak() }}</span>-day routine streak</span></p>
          </div>
          <ul class="habit-list compact">
            @for (st of habits.today().statuses; track st.habit.id) {
              <li [class.met]="st.met">
                <span class="tile sm" [attr.data-tone]="habitTone(st.habit.id)"><app-icon [name]="habitIcon(st.habit.id)" /></span>
                <span class="grow">{{ st.habit.title }}</span>
                <span class="num">{{ st.met ? 'done' : (st.habit.kind === 'plan' ? st.value + '%' : st.habit.kind === 'journal' ? '' : st.value + '/' + st.habit.target) }}</span>
              </li>
            }
          </ul>
          @if (!habits.timerRunning()) {
            <button class="btn small" (click)="habits.startTimer(25)"><app-icon name="timer" />Start a 25-min focus block</button>
          }
        </section>

        @if (trap(); as t) {
          <section class="card trap-teaser tone-traps">
            <div class="card-head">
              <h2>Trap of the day</h2>
              <a [routerLink]="['/traps', t.id]" class="btn small">Try it</a>
            </div>
            <p><b>{{ t.title }}</b></p>
            <p class="muted small">Most candidates get this one wrong</p>
          </section>
        }
      </div>
    </div>

    <div class="dash-bottom">
      <section class="card">
        <h2>Progress by section</h2>
        <ul class="section-list">
          @for (c of cards(); track c.section) {
            <li [attr.data-tone]="tone(c.section)"><a [routerLink]="c.link">
              <span class="tile sm"><app-icon [name]="c.icon" /></span>
              <span>{{ c.title }}</span>
              <app-progress-bar [done]="doneFor(c.section)" [total]="totalFor(c.section)" [showLabel]="false" />
              <span class="count" [title]="c.unit"><b>{{ doneFor(c.section) }}</b>/{{ totalFor(c.section) }}</span>
            </a></li>
          }
          <li data-tone="neutral"><a routerLink="/final-round">
            <span class="tile sm"><app-icon name="flask" /></span>
            <span>Quiz attempts</span>
            <span class="muted small">average score {{ avgScore() }}%</span>
            <span class="count"><b>{{ progress.attempts().length }}</b></span>
          </a></li>
        </ul>
      </section>
      <section class="card">
        <h2>Activity, last 12 weeks</h2>
        <div class="heatmap" role="img" aria-label="Items completed per day over the last 12 weeks">
          @for (cell of heatmap(); track cell.date) {
            <span class="cell" [attr.data-l]="cell.level" [title]="cell.date + ': ' + cell.count"></span>
          }
        </div>
        <p class="muted small">One square per day. A stronger colour means more items completed</p>
        <a routerLink="/revision" class="revise-link tone-review"><span class="tile sm"><app-icon name="star" /></span>
          <span><span class="num">{{ reviseCount() }}</span> in your revision list</span>
          @if (dueCount() > 0) { <span class="due">{{ dueCount() }} due</span> }</a>
      </section>
    </div>
  `,
})
export class Dashboard {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  protected habits = inject(HabitService);
  protected track = inject(TrackService);
  private router = inject(Router);
  private recent = inject(RecentService);
  protected trap = computed(() => {
    const traps = (this.catalogRes.value() ?? [])
      .filter(e => e.section === 'traps')
      .map(e => ({ id: e.key.slice('trap:'.length), title: e.title }));
    return trapOfTheDay(traps, k => this.progress.isDone(k), todayIso(), this.track.isAi());
  });
  /** Nothing tracked yet on this device: show the getting-started steps. */
  protected isNew = computed(() =>
    !Object.keys(this.progress.items()).some(k => !k.startsWith('pref:')) && this.progress.attempts().length === 0 && !this.recent.pages().length);
  protected canSync = computed(() => !!GOOGLE_CLIENT_ID || this.progress.backendAvailable());
  protected resume = computed(() => {
    const r = this.recent.pages()[0];
    return r ? { link: r.url, title: r.title } : undefined;
  });
  protected dueCount = computed(() => {
    const now = Date.now();
    return Object.values(this.progress.items()).filter(i => i.revise && isDue(i.updatedAt, now)).length;
  });
  protected habitIcon = habitIcon;
  protected habitTone = habitTone;
  /** Colour of the area a link points into, e.g. "/dsa/..." is DSA. */
  protected sectionOf(link: string) {
    const first = link.split(/[?#]/)[0].split('/')[1] ?? '';
    return ({ dsa: 'dsa', 'system-design': 'sd', core: 'core', ai: 'ai', traps: 'traps', rounds: 'rounds', 'final-round': 'final',
      plan: 'plan', mock: 'mock', labs: 'dsa', 'ai-sprint': 'ai' } as Record<string, string>)[first] ?? 'today';
  }
  protected routineShares = computed(() => this.habits.today().statuses.map(x => x.met ? 1 : x.pct / 100));
  protected routineMet = computed(() => this.habits.today().statuses.filter(x => x.met).length);

  private planRes = this.content.use(this.content.plan);
  private catalogRes = this.content.use(this.content.catalog);

  protected cards = computed<SectionCard[]>(() => {
    const c = Dashboard.CARDS;
    return this.track.isAi() ? [c.sprint, c.ai, c.labs, c.dsa, c.sd, c.core, c.traps, c.rounds]
      : [c.plan, c.dsa, c.sd, c.core, c.traps, c.rounds, c.final, c.ai];
  });
  private static CARDS = {
    plan: { section: 'plan', title: '60-day plan', icon: 'calendar', link: '/plan', unit: 'tasks' },
    sprint: { section: 'sprint', title: '8-week sprint', icon: 'rocket', link: '/ai-sprint', unit: 'tasks' },
    dsa: { section: 'dsa', title: 'DSA problems', icon: 'code', link: '/dsa', unit: 'problems' },
    sd: { section: 'sd', title: 'System design', icon: 'network', link: '/system-design', unit: 'topics' },
    core: { section: 'core', title: 'Core subjects', icon: 'book', link: '/core', unit: 'items' },
    traps: { section: 'traps', title: 'Common traps', icon: 'alert', link: '/traps', unit: 'beaten' },
    rounds: { section: 'rounds', title: 'Interview rounds', icon: 'compass', link: '/rounds', unit: 'ready' },
    final: { section: 'final', title: 'Final round', icon: 'flag', link: '/final-round', unit: 'items' },
    ai: { section: 'ai', title: 'AI engineer course', icon: 'cpu', link: '/ai', unit: 'items' },
    labs: { section: 'labs', title: 'Python labs', icon: 'terminal', link: '/labs', unit: 'labs' },
  } satisfies Record<string, SectionCard>;
  protected tone(s: string) { return s === 'sprint' ? 'ai' : s === 'labs' ? 'dsa' : s; }

  private totals = computed(() => {
    const map = new Map<Section, string[]>();
    for (const e of this.catalogRes.value() ?? []) {
      map.set(e.section, [...(map.get(e.section) ?? []), e.key]);
    }
    return map;
  });

  private sprintKeys = computed(() => this.track.days().flatMap(d => d.tasks.map(t => t.key)));
  private keysFor(s: Section | 'sprint') { return s === 'sprint' ? this.sprintKeys() : this.totals().get(s) ?? []; }
  totalFor(s: Section | 'sprint') { return this.keysFor(s).length; }
  doneFor(s: Section | 'sprint') { return this.progress.countDone(this.keysFor(s)); }

  protected totalDone = computed(() => Object.values(this.progress.items()).filter(i => i.done).length);
  /** Share of the sprint on the AI track; on the Java track, of everything except the items made for the AI track. */
  protected overallPct = computed(() => {
    const all = this.track.isAi() ? this.sprintKeys()
      : (this.catalogRes.value() ?? []).map(e => e.key).filter(k => !isAiTrackItem(k));
    return all.length ? Math.round((this.progress.countDone(all) / all.length) * 100) : 0;
  });
  protected reviseCount = computed(() => Object.values(this.progress.items()).filter(i => i.revise).length);

  private today = computed(() => this.planRes.value()?.days.find(d => d.day === this.progress.currentDay()));
  /** Today's tasks from the plan of the chosen track. */
  protected todayTasks = computed<TaskRow[] | undefined>(() => {
    if (this.track.isAi()) {
      const days = this.track.todayDays();
      return days.length ? days.flatMap(d => d.tasks) : undefined;
    }
    const d = this.today();
    return d?.tasks.map(t => ({ ...t, key: keys.plan(d.day, t.id), section: 'plan' }));
  });
  protected todayFocus = computed(() => {
    if (!this.track.isAi()) return this.today()?.focus;
    const kinds = this.track.todayDays().map(d => d.kind);
    return kinds.includes('build') ? 'Build day. One long, focused block beats four short ones.'
      : kinds.includes('gate') ? 'Gate day. Test yourself honestly, then catch up or rest.'
      : 'Study day. Learn it, write it, say it aloud. A tick here also ticks the item itself.';
  });
  protected todayLabel = computed(() => {
    if (this.track.isAi()) return this.track.finished() ? 'the plan' : `day ${this.track.sprintDay()}`;
    const d = this.progress.currentDay();
    return d <= 60 ? `day ${d}` : d <= 74 ? `final day ${d - 60}` : 'revision list';
  });
  protected todayLink = computed(() => {
    if (this.track.isAi()) return this.track.finished() ? '/ai-sprint' : `/ai-sprint/${this.track.sprintDay()}`;
    const d = this.progress.currentDay();
    return d <= 60 ? `/plan/${d}` : d <= 74 ? `/final-round/${d - 60}` : '/revision';
  });
  protected phase = computed(() => {
    if (this.track.isAi()) {
      if (this.track.finished()) return 'Interview mode';
      const days = this.track.todayDays();
      const day = days.length === 2 ? `Days ${days[0].day} and ${days[1].day}` : `Day ${this.track.sprintDay()}`;
      return `${day} of ${SPRINT_DAYS}, floor ${Math.ceil(this.track.sprintDay() / 7)} of 8`;
    }
    const d = this.progress.currentDay();
    if (d <= 60) return `Day ${d} of 60, floor ${Math.ceil(d / 7)} of 11`;
    if (d <= 74) return `Final round, day ${d - 60} of 14`;
    return 'Interview mode';
  });
  protected headline = computed(() => {
    if (this.track.isAi()) {
      if (this.track.finished()) return 'Sprint complete';
      return this.track.todayDays()[0]?.title ?? `Day ${this.track.sprintDay()}`;
    }
    const d = this.progress.currentDay();
    const t = this.today();
    if (d <= 60) return t?.title ?? `Day ${d}`;
    if (d <= 74) return this.days().find(x => x.day === d)?.title ?? 'Final round';
    return 'Plan complete';
  });
  private startIso = computed(() => (this.track.isAi() ? this.track.startDate() : null) ?? this.progress.startDate());
  protected startsLater = computed(() => this.startIso() > todayIso());
  protected startLabel = computed(() =>
    new Date(this.startIso() + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
  protected todayDone = computed(() => this.progress.countDone((this.todayTasks() ?? []).map(t => t.key)));
  /** The first open task of the day: what the main button on the dashboard opens. */
  protected nextTask = computed(() => this.todayTasks()?.find(t => !this.progress.isDone(t.key)));
  protected todayMinutes = computed(() => (this.todayTasks() ?? []).reduce((m, t) => m + t.minutes, 0));

  /** The day under the pointer or the keyboard focus, in the tower or in the row of windows below it. */
  protected pointed = signal<number | null>(null);
  protected days = computed(() => {
    const count = (list: string[]) => this.progress.countDone(list);
    return this.track.isAi() ? sprintDays(this.track.days(), count) : javaDays(this.planRes.value(), this.catalogRes.value(), count);
  });
  protected now = computed(() => this.track.isAi() ? this.track.sprintDay() : this.progress.currentDay());
  protected floorCount = computed(() => this.days().at(-1)?.floor ?? 1);
  /** The floor the row of windows shows: today's, until the learner looks at another one. */
  protected floor = linkedSignal(() => this.days().find(d => d.day === this.now())?.floor ?? 1);
  protected shownFloor = computed(() => Math.min(this.floor(), this.floorCount()));
  protected floorDays = computed(() => this.days().filter(d => d.floor === this.shownFloor()));
  protected floorLit = computed(() => this.floorDays().filter(d => d.done >= 1).length);
  protected floorName = computed(() => this.track.isAi() || this.shownFloor() < 10 ? `Floor ${this.shownFloor()}` : `Final round ${this.shownFloor() - 9}`);
  protected invitation = computed(() => {
    const left = this.days().filter(d => d.done < 1).length;
    if (!this.days().length) return '';
    if (!left) return 'Every window is lit. The sign on the roof is yours.';
    return this.todayTasks()?.length && !this.nextTask() ? `Today's window is lit. ${left} to go.`
      : `Finish today and its window lights up. ${left} to go until the sign on the roof turns on.`;
  });
  protected open(day: number) {
    const d = this.days().find(x => x.day === day);
    if (d) void this.router.navigateByUrl(d.link);
  }

  protected daysComplete = computed(() => this.days().filter(d => d.done >= 1).length);
  protected behind = computed(() => {
    if (this.track.isAi()) {
      const first = this.track.finished() ? SPRINT_DAYS + 1 : this.track.sprintDay();
      const open = this.track.days().filter(d => d.day < first).flatMap(d => requiredTasks(d).map(t => t.key));
      return open.length - this.progress.countDone(open);
    }
    const days = this.planRes.value()?.days ?? [];
    const cur = Math.min(this.progress.currentDay(), 61);
    let n = 0;
    for (const d of days) {
      if (d.day >= cur) break;
      d.tasks.forEach(t => { if (t.type !== 'ai' && !this.progress.isDone(keys.plan(d.day, t.id))) n++; });
    }
    return n;
  });

  protected avgScore = computed(() => {
    const a = this.progress.attempts();
    return a.length ? Math.round((a.reduce((s, x) => s + x.score / x.total, 0) / a.length) * 100) : 0;
  });

  protected heatmap = computed(() => {
    const act = this.progress.activity();
    const cells: { date: string; count: number; level: number }[] = [];
    const d = new Date();
    d.setDate(d.getDate() - 83);
    for (let i = 0; i < 84; i++) {
      const iso = toIso(d);
      const count = act.get(iso) ?? 0;
      cells.push({ date: iso, count, level: count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4 });
      d.setDate(d.getDate() + 1);
    }
    return cells;
  });
}
