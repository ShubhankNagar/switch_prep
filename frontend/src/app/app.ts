import { DOCUMENT, Location, isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, afterNextRender, computed, effect, inject, signal, untracked } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { GOOGLE_CLIENT_ID, ISSUES_URL } from './core/api.config';
import { ContentService } from './core/content.service';
import { SearchDialog, SearchService } from './shared/search';
import { HabitService } from './core/habit.service';
import { ProgressService } from './core/progress.service';
import { isDue } from './core/review';
import { SPRINT_DAYS, TrackService } from './core/track.service';
import { SeoService } from './core/seo.service';
import { UpdateService } from './core/update.service';
import { ConfirmDialog } from './shared/confirm';
import { CopyCode } from './shared/copy-code';
import { Icon } from './shared/icon';
import { ToastService, Toasts } from './shared/toast';

interface NavItem { path: string; label: string; icon: string; tone: string; exact?: boolean; }
interface NavGroup { label: string; items: NavItem[]; }

const PAGES = {
  dashboard: { path: '/dashboard', label: 'Dashboard', icon: 'dashboard', tone: 'today', exact: true },
  plan: { path: '/plan', label: '60-day plan', icon: 'calendar', tone: 'plan' },
  sprint: { path: '/ai-sprint', label: '8-week AI sprint', icon: 'rocket', tone: 'ai' },
  habits: { path: '/habits', label: 'Daily routine', icon: 'routine', tone: 'today' },
  focus: { path: '/focus', label: 'High-yield focus', icon: 'target', tone: 'today' },
  dsa: { path: '/dsa', label: 'DSA', icon: 'code', tone: 'dsa' },
  sd: { path: '/system-design', label: 'System design', icon: 'network', tone: 'sd' },
  core: { path: '/core', label: 'Core subjects', icon: 'book', tone: 'core' },
  ai: { path: '/ai', label: 'AI engineer course', icon: 'cpu', tone: 'ai' },
  labs: { path: '/labs', label: 'Python labs', icon: 'terminal', tone: 'dsa' },
  career: { path: '/ai-career', label: 'AI jobs in 2027', icon: 'chart', tone: 'final' },
  traps: { path: '/traps', label: 'Common traps', icon: 'alert', tone: 'traps' },
  mock: { path: '/mock', label: 'Mock interview', icon: 'mic', tone: 'mock' },
  rounds: { path: '/rounds', label: 'Interview rounds', icon: 'compass', tone: 'rounds' },
  final: { path: '/final-round', label: 'Final round', icon: 'flag', tone: 'final' },
  revision: { path: '/revision', label: 'Revision list', icon: 'star', tone: 'review' },
  guide: { path: '/guide', label: 'Job switch guide', icon: 'briefcase', tone: 'neutral' },
  account: { path: '/account', label: 'Account and data', icon: 'user', tone: 'neutral' },
} satisfies Record<string, NavItem>;

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SearchDialog, Icon, Toasts, ConfirmDialog],
  host: { '(document:keydown.escape)': 'menuOpen.set(false)' },
  template: `
    <a class="skip-link" href="#main" (click)="skipToMain($event)">Skip to content</a>
    @if (navigating()) { <div class="nav-progress" role="progressbar" aria-label="Opening the page"></div> }
    <header class="topbar" [class.on-sky]="landing()">
      @if (!landing()) { <button class="icon-btn menu" (click)="menuOpen.set(!menuOpen())" aria-label="Menu" aria-controls="sidebar"
              [attr.aria-expanded]="menuOpen()"><app-icon name="menu" /></button> }
      <a [routerLink]="landing() || !progress.returning() ? '/' : '/dashboard'" class="brand" aria-label="SwitchPrep home"><span class="brand-mark" aria-hidden="true"></span>SwitchPrep</a>
      <button class="search-btn" (click)="search.open.set(true)" aria-label="Search (press /)">
        <app-icon name="search" /><span class="hide-sm">Search</span><kbd class="hide-sm">/</kbd>
      </button>
      <span class="spacer"></span>
      @if (updates.offline()) { <span class="offline-pill" title="Pages you opened before still work">Offline</span> }
      @if (landing()) {
        <nav class="land-nav" aria-label="Study material">
          <a routerLink="/dsa">DSA</a><a routerLink="/system-design">System design</a><a routerLink="/core">Core subjects</a><a routerLink="/ai">AI course</a>
        </nav>
        <a routerLink="/dashboard" class="btn small primary">{{ progress.returning() ? 'Continue' : 'Open the app' }}</a>
      } @else {
      @if (habits.timerRunning()) {
        <a routerLink="/habits" class="timer-pill" title="Focus timer running"><app-icon name="timer" />{{ timerClock() }}</a>
      }
      @if (progress.user() && progress.connection() === 'connecting') {
        <a routerLink="/account" class="sync-pill"
           title="Your changes are saved in this browser and will be sent when the sync server answers">
          {{ progress.waking() ? 'Waking sync server' : 'Connecting' }}</a>
      }
      <a [routerLink]="journey().link" class="journey-chip live" [title]="journey().title">
        {{ journey().label }}<span class="of">{{ journey().of }}</span></a>
      <a routerLink="/habits" class="streak hide-sm live"
         [title]="'Routine streak: ' + habits.streak() + ' day(s). Today ' + todayPct() + '% of habits done'">
        <app-icon name="flame" />{{ habits.streak() }}d</a>
      <span class="topbar-sep"></span>
      <a routerLink="/account" class="who live">
        {{ progress.user()?.displayName ?? (canSignIn() ? 'Sign in' : 'Saved in this browser') }}
      </a>
      }
      <button class="icon-btn" (click)="progress.toggleTheme()"
              [attr.aria-label]="progress.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'">
        <app-icon [name]="progress.theme() === 'dark' ? 'sun' : 'moon'" />
      </button>
    </header>
    <div class="layout" [class.bare]="landing()">
      @if (!landing()) {
      <nav class="sidebar" id="sidebar" [class.open]="menuOpen()" aria-label="Sections">
        <div class="track-switch" role="group" aria-label="I'm preparing for">
          <button [class.active]="track.isAi()" [attr.aria-pressed]="track.isAi()" (click)="track.choose('ai')">AI engineer</button>
          <button [class.active]="track.chosen() === 'java'" [attr.aria-pressed]="track.chosen() === 'java'"
                  (click)="track.choose('java')">Java backend</button>
        </div>
        @for (g of nav(); track g.label) {
          <div class="nav-group">{{ g.label }}</div>
          @for (item of g.items; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: !!item.exact }"
               [attr.data-tone]="item.tone">
              <span class="nav-icon"><app-icon [name]="item.icon" /></span>{{ item.label }}
              @if (item.path === '/revision' && dueCount()) {
                <span class="nav-count" title="Due for review">{{ dueCount() }}</span>
              }
            </a>
          }
        }
      </nav>
      }
      @if (menuOpen()) { <div class="scrim" (click)="menuOpen.set(false)"></div> }
      <main class="content" id="main" tabindex="-1" [attr.data-tone]="section()?.tone ?? 'today'" (click)="openInApp($event)">
        @if (content.failed()) {
          <div class="banner warn" role="alert">Some study material could not be loaded. Check your connection.
            <button class="link" (click)="reload()">Retry</button></div>
        }
        @if (progress.syncError(); as err) {
          <div class="banner warn">{{ err }} <button class="link" (click)="progress.syncError.set(null)">Dismiss</button></div>
        }
        <router-outlet />
        <footer class="site-foot">
          <nav aria-label="Site">
            @for (l of footLinks; track l[1]) { <a [routerLink]="l[1]">{{ l[0] }}</a> }
            <a [href]="issues" target="_blank" rel="noopener">Report a problem</a>
          </nav>
          <p>SwitchPrep is free and open to everyone. Company names show where a question was reported, not a partnership.</p>
        </footer>
      </main>
    </div>
    @if (!landing()) {
    <nav class="tabbar" aria-label="Quick links">
      @for (item of tabs(); track item.path) {
        <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: !!item.exact }"
           ariaCurrentWhenActive="page"><app-icon [name]="item.icon" />{{ item.label }}</a>
      }
    </nav>
    }
    <app-search />
    <app-toasts />
    <app-confirm />
  `,
})
export class App {
  protected progress = inject(ProgressService);
  protected habits = inject(HabitService);
  protected track = inject(TrackService);
  protected content = inject(ContentService);
  protected search = inject(SearchService);
  protected menuOpen = signal(false);
  protected canSignIn = computed(() => !!GOOGLE_CLIENT_ID || this.progress.backendAvailable());
  protected todayPct = computed(() => Math.round(this.habits.today().score * 100));
  protected timerClock = computed(() => {
    const r = this.habits.timerRemaining();
    return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
  });
  /**
   * Grouped by what the learner is doing. The chosen track leads and the other track's own pages follow in a group near
   * the end, so nothing is ever hidden.
   */
  protected nav = computed<NavGroup[]>(() => this.track.isAi() ? [
    { label: 'Today', items: [PAGES.dashboard, PAGES.sprint, PAGES.habits, PAGES.focus] },
    { label: 'Learn', items: [PAGES.ai, PAGES.labs, PAGES.dsa, PAGES.sd, PAGES.core] },
    { label: 'Practice', items: [PAGES.mock, PAGES.rounds, PAGES.traps, PAGES.revision] },
    { label: 'Get hired', items: [PAGES.career, PAGES.guide] },
    { label: 'Java backend track', items: [PAGES.plan, PAGES.final] },
    { label: 'You', items: [PAGES.account] },
  ] : [
    { label: 'Today', items: [PAGES.dashboard, PAGES.plan, PAGES.habits, PAGES.focus] },
    { label: 'Learn', items: [PAGES.dsa, PAGES.sd, PAGES.core] },
    { label: 'Practice', items: [PAGES.traps, PAGES.mock, PAGES.rounds, PAGES.final] },
    { label: 'AI engineer track', items: [PAGES.sprint, PAGES.ai, PAGES.labs, PAGES.career] },
    { label: 'Review', items: [PAGES.revision, PAGES.guide, PAGES.account] },
  ]);
  /** The bar at the bottom of small screens: the pages used every day. */
  protected tabs = computed<NavItem[]>(() => [
    { ...PAGES.dashboard, label: 'Today' },
    this.track.isAi() ? { ...PAGES.sprint, label: 'Sprint' } : { ...PAGES.plan, label: 'Plan' },
    PAGES.dsa,
    { ...PAGES.mock, label: 'Mock' },
    { ...PAGES.revision, label: 'Revise' },
  ]);
  protected dueCount = computed(() => {
    const now = Date.now();
    return Object.values(this.progress.items()).filter(i => i.revise && isDue(i.updatedAt, now)).length;
  });
  /** The journey position, shown in the top bar on every page. */
  protected journey = computed(() => {
    if (this.track.isAi()) {
      if (this.track.finished()) return { label: 'Done', of: '', link: '/ai-sprint', title: 'Sprint complete' };
      const s = this.track.sprintDay();
      return { label: `Day ${s}`, of: ` / ${SPRINT_DAYS}`, link: `/ai-sprint/${s}`, title: `AI sprint, day ${s} of ${SPRINT_DAYS}` };
    }
    const d = this.progress.currentDay();
    if (d <= 60) return { label: `Day ${d}`, of: ' / 60', link: `/plan/${d}`, title: `Study plan, day ${d} of 60` };
    if (d <= 74) return { label: `Final ${d - 60}`, of: ' / 14', link: `/final-round/${d - 60}`, title: `Final round, day ${d - 60} of 14` };
    return { label: 'Done', of: '', link: '/revision', title: 'Plan and final round complete' };
  });

  private doc = inject(DOCUMENT);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected updates = inject(UpdateService);
  protected issues = ISSUES_URL;
  protected footLinks = [['About', '/'], ['Study plan', '/plan'], ['AI sprint', '/ai-sprint'], ['Interview rounds', '/rounds'],
    ['Job switch guide', '/guide'], ['Privacy', '/privacy'], ['Terms', '/terms']];

  /** Known before the first navigation ends, so a prerendered page is not drawn twice. */
  private url = signal(inject(Location).path() || '/');
  private path = computed(() => this.url().split(/[?#]/)[0].replace(/(.)\/$/, '$1') || '/');
  protected landing = computed(() => this.path() === '/');
  /** The nav entry that owns the current page, by its first path segment; it sets the page's colour. */
  protected section = computed(() => {
    const first = '/' + (this.path().split('/')[1] ?? '');
    return this.nav().flatMap(g => g.items).find(i => i.path === first);
  });
  protected navigating = signal(false);

  constructor() {
    inject(SeoService);
    inject(CopyCode);
    let slow: ReturnType<typeof setTimeout> | undefined;
    this.router.events.subscribe(e => {
      if (e instanceof NavigationStart) {
        clearTimeout(slow);
        if (isPlatformBrowser(this.platform)) slow = setTimeout(() => this.navigating.set(true), 120); // quick pages need no progress bar
      } else if (e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError) {
        clearTimeout(slow);
        this.navigating.set(false);
      }
      if (!(e instanceof NavigationEnd)) return;
      this.menuOpen.set(false);
      const from = this.path();
      this.url.set(e.urlAfterRedirects);
      // keyboard and screen reader users continue at the top of the new page, not in the old one's link
      if (e.id > 1 && this.path() !== from) this.doc.getElementById('main')?.focus({ preventScroll: true });
    });
    // parts that depend on the learner stay invisible in prerendered pages until their data is in (.live in styles.scss)
    afterNextRender(() => this.doc.documentElement.setAttribute('data-ready', ''));
    this.celebrate();
    this.suggestSignIn();
  }

  private platform = inject(PLATFORM_ID);

  /** Finishing the last task of the day is the moment the whole plan is about. */
  private celebrate() {
    let before: boolean | undefined;
    effect(() => {
      const plan = this.habits.today().statuses.find(s => s.habit.id === 'plan');
      const done = plan ? plan.value >= 100 : undefined;
      const justNow = Date.now() - this.progress.changedAt < 1500; // not when saved progress loads
      if (before === false && done && justNow) {
        untracked(() => this.toast.show(`${this.journey().label} is done.`, {
          key: 'day', icon: 'flame', action: { label: 'Dashboard', run: () => void this.router.navigateByUrl('/dashboard') },
        }));
      }
      before = done;
    });
  }

  /** Offered once, after a few items, when there is something worth keeping. */
  private suggestSignIn() {
    const asked = 'switchprep.signin-tip';
    effect(() => {
      const done = Object.values(this.progress.items()).filter(i => i.done).length;
      if (done < 5 || this.progress.user() || !this.canSignIn() || Date.now() - this.progress.changedAt > 1500) return;
      try {
        if (localStorage.getItem(asked)) return;
        localStorage.setItem(asked, '1');
      } catch {
        return;
      }
      untracked(() => this.toast.show('Your progress is saved in this browser only.', {
        key: 'signin', icon: 'cloud', sticky: true, action: { label: 'Sync my devices', run: () => void this.router.navigateByUrl('/account') },
      }));
    });
  }

  /** Links inside rendered notes are plain HTML; open the ones to this site without loading the page again. */
  openInApp(e: MouseEvent) {
    const link = (e.target as Element | null)?.closest?.('.md a');
    if (!(link instanceof HTMLAnchorElement) || link.target || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!link.href.startsWith(this.doc.baseURI)) return;
    e.preventDefault();
    void this.router.navigateByUrl('/' + link.href.slice(this.doc.baseURI.length));
  }

  skipToMain(e: Event) {
    e.preventDefault();
    this.doc.getElementById('main')?.focus();
  }

  reload() {
    location.reload();
  }
}
