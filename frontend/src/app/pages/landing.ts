import { isPlatformServer } from '@angular/common';
import { Component, PLATFORM_ID, TransferState, computed, inject, makeStateKey, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { Trap } from '../core/models';
import { ProgressService, todayIso } from '../core/progress.service';
import { SeoService } from '../core/seo.service';
import { SPRINT_DAYS, Track, TrackService } from '../core/track.service';
import { Icon } from '../shared/icon';
import { SectionArt } from '../shared/page-head';
import { Tower } from '../shared/tower';
import { javaDays } from '../shared/tower-days';
import { TrapCard } from '../shared/trap-card';

const DAYS = 74;
const STUDY_DAYS = 60;
/** The question visitors can try without leaving the page. */
const SAMPLE_TRAP = 'trap-java-integer-cache';
const SAMPLE = makeStateKey<Trap>('sample-trap');

const QUESTIONS = [
  { q: 'Is it free?', a: 'Yes. There is no paid tier, no trial and no advertising.' },
  { q: 'Do I need an account?', a: 'No. Your progress is saved in your browser. Signing in with Google is optional and keeps it in step on every device you use.' },
  { q: 'Who is it for?', a: 'Developers with about two years of experience who want to move from a service company to a product company as a Java backend developer, or into an AI engineer role.' },
  { q: 'How much time does it take?', a: 'The Java plan is about 3 hours a day for 60 days, then 14 days of real interview questions. The AI sprint is about 2 hours a day for 8 weeks, or twice that for 4 weeks.' },
  { q: 'Can I use it offline?', a: 'Yes. Pages you have opened keep working without a connection, and you can install the site as an app from your browser.' },
];

/** What a visitor sees first. Learners who have started go straight to the dashboard (index.html). */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, Icon, Tower, SectionArt, TrapCard],
  template: `
    <section class="land-hero skyline" aria-labelledby="land-title">
      <app-tower [days]="towerDays()" [now]="day()" sign="PRODUCT COMPANY" [sweep]="true" (pick)="day.set($event)" />
      <div class="skyline-copy">
        <h1 id="land-title">Your next company is 74 days away</h1>
        <p class="skyline-line">A free, day-by-day plan to move from a service company to a product company: coding, system design, core subjects and mock interviews.
          Every day you finish lights a window.</p>
        <div class="skyline-go">
          <button class="btn glow" (click)="start('java')">Start the Java plan</button>
          <button class="btn on-sky" (click)="start('ai')">Start the AI sprint</button>
        </div>
      </div>
    </section>

    <section class="card land-day" aria-label="Look inside the 74-day Java plan">
      <div class="land-dial">
        <p class="skyline-where">Day {{ day() }} of ${DAYS}</p>
        <h2>{{ shown().title }}</h2>
        <div class="land-slide">
          <button class="icon-btn" (click)="day.set(day() - 1)" [disabled]="day() === 1" aria-label="Previous day"><app-icon name="arrow-left" /></button>
          <input type="range" min="1" max="${DAYS}" [value]="day()" [style.--at]="(day() - 1) / ${DAYS - 1}" (input)="day.set(+$any($event.target).value)"
                 aria-label="Day of the plan" [attr.aria-valuetext]="'Day ' + day() + ': ' + shown().title" />
          <button class="icon-btn" (click)="day.set(day() + 1)" [disabled]="day() === ${DAYS}" aria-label="Next day"><app-icon name="arrow-right" /></button>
        </div>
        <p class="muted small">Slide through the plan and watch the tower fill up</p>
      </div>
      <ul class="land-tasks">
        @for (t of shown().tasks; track $index) { <li [attr.data-tone]="t.type"><i class="dot"></i><span>{{ t.title }}</span><span class="num">{{ t.minutes }} min</span></li> }
      </ul>
    </section>

    <section aria-labelledby="land-inside">
      <h2 id="land-inside" class="land-h2">What you will study</h2>
      <div class="land-areas">
        @for (a of areas(); track a.link) {
          <a class="card" [routerLink]="a.link" [attr.data-tone]="a.tone">
            <app-section-art [name]="a.art" />
            <span class="grow"><b>{{ a.title }}</b><span>{{ a.text }}</span></span>
          </a>
        }
      </div>
    </section>

    <section class="land-try" data-tone="traps" aria-labelledby="land-try">
      <div>
        <h2 id="land-try" class="land-h2">Try one that most candidates get wrong</h2>
        <p class="muted">Commit to an answer first. You then see what most people say, why it is wrong, and what the interviewer wants to hear.</p>
        <a class="btn" routerLink="/traps">See all {{ counts()?.traps }} traps</a>
      </div>
      @if (trap(); as t) { <app-trap-card [trap]="t" /> }
    </section>

    <section aria-labelledby="land-tracks">
      <h2 id="land-tracks" class="land-h2">Pick a track, switch any time</h2>
      <div class="land-tracks">
        <article class="card" data-tone="dsa">
          <h3>Java backend</h3>
          <p>{{ studyDays }} study days, then 14 days of questions reported from real interviews. Builds to the senior bar at product companies.</p>
          <ul>
            <li>Core Java, Spring Boot, SQL and microservices</li>
            <li>{{ counts()?.mustDo }} must-do coding problems, grouped by pattern</li>
            <li>High-level and low-level system design</li>
          </ul>
          <div class="row wrap"><button class="btn primary" (click)="start('java')">Start the Java plan</button><a class="btn" routerLink="/plan">See all {{ studyDays }} days</a></div>
        </article>
        <article class="card" data-tone="ai">
          <h3>AI engineer</h3>
          <p>{{ sprintDays }} days for a working developer: from the first model call to agents you can put in production and defend.</p>
          <ul>
            <li>Short lessons on LLM apps, retrieval, evals and agents</li>
            <li>{{ counts()?.labs }} Python labs that run in your browser</li>
            <li>A build every week, for a portfolio you can explain</li>
          </ul>
          <div class="row wrap"><button class="btn primary" (click)="start('ai')">Start the AI sprint</button><a class="btn" routerLink="/ai-sprint">See all 8 weeks</a></div>
        </article>
      </div>
    </section>

    <section class="land-faq" aria-labelledby="land-faq">
      <h2 id="land-faq" class="land-h2">Questions</h2>
      <div>
        @for (f of questions; track f.q) { <details><summary>{{ f.q }}</summary><p>{{ f.a }}</p></details> }
      </div>
    </section>
  `,
  host: { class: 'landing' },
})
export class LandingPage {
  private content = inject(ContentService);
  private progress = inject(ProgressService);
  private track = inject(TrackService);
  private router = inject(Router);
  protected studyDays = STUDY_DAYS;
  protected sprintDays = SPRINT_DAYS;
  protected questions = QUESTIONS;
  protected counts = computed(() => this.content.outline.value()?.counts);

  /** The day the slider is on. */
  protected day = signal(12);
  /** Days up to the chosen one count as done, so moving through the plan shows what it adds up to. */
  private planDays = computed(() => javaDays(this.content.plan.value(), undefined, () => 0));
  protected towerDays = computed(() => this.planDays().map(d => ({ ...d, done: d.day <= this.day() ? 1 : 0 })));
  protected shown = computed(() => {
    const n = this.day();
    const d = this.content.plan.value()?.days.find(x => x.day === n);
    if (d) return { title: d.title, tasks: d.tasks.filter(t => t.type !== 'ai').slice(0, 4) };
    const c = this.counts();
    const each = (total = 0) => Math.round(total / (DAYS - STUDY_DAYS));
    return { title: `Final round, day ${n - STUDY_DAYS} of ${DAYS - STUDY_DAYS}`, tasks: [
      { title: `${each(c?.mcqs)} multiple-choice questions against the clock`, minutes: 24, type: 'mock' },
      { title: `${each(c?.coding)} coding problems, 35 to 40 minutes each`, minutes: 150, type: 'dsa' },
      { title: `${each(c?.theory)} theory questions, answered out loud`, minutes: 30, type: 'core' },
    ] };
  });

  protected areas = computed(() => {
    const c = this.counts();
    return [
      { link: '/dsa', art: 'dsa', tone: 'dsa', title: 'DSA by pattern', text: `${c?.problems} problems in ${c?.patterns} patterns, with hints in steps and Java solutions` },
      { link: '/system-design', art: 'sd', tone: 'sd', title: 'System design', text: `${c?.designs} written guides: concepts, case studies and machine coding` },
      { link: '/core', art: 'core', tone: 'core', title: 'Core subjects', text: `${c?.questions} questions with the short answer to say first, and ${c?.chapters} chapters of notes` },
      { link: '/ai', art: 'ai', tone: 'ai', title: 'AI engineer course', text: `${c?.lessons} lessons, from tokens to agents, with projects` },
      { link: '/mock', art: 'mock', tone: 'mock', title: 'Mock interview', text: 'Answer out loud against a timer, then grade yourself on the model answer' },
      { link: '/rounds', art: 'rounds', tone: 'rounds', title: 'Interview rounds', text: `${c?.rounds} rounds: how each is scored and where people fail` },
    ] as const;
  });

  /** One trap travels inside the page, so that opening the site does not download them all. */
  private state = inject(TransferState);
  private carried = this.state.get(SAMPLE, null);
  protected trap = computed(() => this.carried ?? this.content.traps.value()?.find(t => t.id === SAMPLE_TRAP));

  constructor() {
    if (!this.carried) {
      const loading = this.content.traps.load();
      if (isPlatformServer(inject(PLATFORM_ID))) {
        void loading.then(all => this.state.set(SAMPLE, all!.find(t => t.id === SAMPLE_TRAP)!));
      }
    }
    inject(SeoService).describe(() => ({
      schema: [
        { '@type': 'WebSite', name: 'SwitchPrep', url: '/', inLanguage: 'en' },
        { '@type': 'FAQPage', mainEntity: QUESTIONS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
      ],
    }));
  }

  start(track: Track) {
    this.track.choose(track);
    if (track === 'java') this.progress.setStartDate(todayIso());
    void this.router.navigateByUrl('/dashboard');
  }
}
