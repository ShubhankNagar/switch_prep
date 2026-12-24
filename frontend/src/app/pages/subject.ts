import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { QA, Subject } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { RecentService } from '../core/recent.service';
import { SeoService, plainText } from '../core/seo.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { QaList } from '../shared/qa-list';
import { PageFoot } from '../shared/page-foot';
import { DoneToggle, PageState, ProgressBar, ReviseToggle } from '../shared/ui';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-subject',
  imports: [Icon, RouterLink, NgTemplateOutlet, FormsModule, MarkdownPipe, QaList, DoneToggle, ReviseToggle, ProgressBar, PageState, PageFoot],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    @if (subject(); as s) {
      <a [routerLink]="mode() === 'overview' ? '/core' : ['/core', s.id]" class="back">← {{ mode() === 'overview' ? 'Core subjects' : s.name }}</a>
      <h1>{{ heading() }}</h1>
      @if (mode() === 'overview') { <p class="muted">{{ s.description }}</p> }
      <nav class="tabs" [attr.aria-label]="s.name">
        <a [routerLink]="['/core', s.id]" [class.active]="mode() === 'overview' || mode() === 'chapter'">Notes ({{ notesDone() }}/{{ s.notes.length }})</a>
        <a [routerLink]="['/core', s.id, 'questions']" [class.active]="mode() === 'questions'">Interview Q&A ({{ qaDone() }}/{{ s.qa.length }})</a>
        <a [routerLink]="['/core', s.id, 'flashcards']" [class.active]="mode() === 'flashcards'">Flashcards</a>
      </nav>

      @switch (mode()) {
        @case ('overview') {
          <div class="subject-start">
            @if (resumeChapter(); as n) {
              <a class="btn primary" [routerLink]="chapterLink(n)">{{ notesDone() ? 'Continue' : 'Start' }}: {{ s.notes[n - 1].title }} <app-icon name="arrow-right" /></a>
            }
            <a class="btn" [routerLink]="['/core', s.id, 'questions']">Practise {{ coreCount() || s.qa.length }} {{ coreCount() ? 'core ' : '' }}questions</a>
          </div>
          @for (g of chapterLists(); track g.title) {
            <h2 class="section-title">{{ g.title }}</h2>
            <ol class="chapter-list card">
              @for (i of g.items; track i) {
                <li [class.done]="progress.isDone(noteKey(s.notes[i].id))">
                  <app-done-toggle [key]="noteKey(s.notes[i].id)" section="core" />
                  <a [routerLink]="chapterLink(i + 1)">{{ s.notes[i].title }}</a>
                </li>
              }
            </ol>
          }
          @if (sample().length) {
            <h2 class="section-title">Asked most often</h2>
            <ul class="question-list card">
              @for (q of sample(); track q.id) {
                <li><a [routerLink]="['/core', s.id, 'questions']" [queryParams]="{ qa: q.id }">{{ q.q }}</a></li>
              }
            </ul>
          }
        }
        @case ('chapter') {
          <div class="notes-layout">
            <nav class="toc card" aria-label="Chapters">
              @for (i of chapterGroups().core; track i) {
                <ng-container *ngTemplateOutlet="tocItem; context: { $implicit: i }" />
              }
              @if (chapterGroups().optional.length) {
                <details class="toc-more" [open]="!isCoreChapter(noteIdx()) || !chapterGroups().core.length">
                  <summary>More chapters (optional) · {{ chapterGroups().optional.length }}</summary>
                  @for (i of chapterGroups().optional; track i) {
                    <ng-container *ngTemplateOutlet="tocItem; context: { $implicit: i }" />
                  }
                </details>
              }
              <ng-template #tocItem let-i>
                <a [routerLink]="chapterLink(i + 1)" [class.active]="noteIdx() === i" [attr.aria-current]="noteIdx() === i ? 'page' : null">
                  <span [class.ok]="progress.isDone(noteKey(s.notes[i].id))">{{ progress.isDone(noteKey(s.notes[i].id)) ? '✓' : tocNum(i) }}</span>
                  {{ s.notes[i].title }}
                </a>
              </ng-template>
            </nav>
            @if (s.notes[noteIdx()]; as n) {
              <article class="card md article">
                @if (guide(n.id); as g) {
                  <aside class="takeaways">
                    <h2><app-icon name="target" />What to take away</h2>
                    <ul>@for (t of g.takeaways; track $index) { <li [innerHTML]="t | md"></li> }</ul>
                  </aside>
                }
                <div [innerHTML]="n.content | md"></div>
                @if (guide(n.id); as g) {
                  <section class="self-check">
                    <h2><app-icon name="message" />Check yourself</h2>
                    <p class="muted small">Answer each out loud before revealing. Recalling beats re-reading.</p>
                    @for (c of g.check; track $index; let i = $index) {
                      <div class="check-q">
                        <p><b>{{ i + 1 }}. {{ c.q }}</b></p>
                        @if (checkOpen().has(i)) { <div class="check-a" [innerHTML]="c.a | md"></div> }
                        @else { <button class="btn small" (click)="revealCheck(i)">Reveal</button> }
                      </div>
                    }
                  </section>
                }
                <div class="row actions">
                  <app-done-toggle [key]="noteKey(n.id)" section="core" label="Mark chapter read" doneLabel="Read" />
                  <app-revise-toggle [key]="noteKey(n.id)" section="core" [label]="true" />
                </div>
              </article>
            }
          </div>
          <app-page-foot [prev]="prevLink()" [next]="nextLink()" />
        }
        @case ('questions') {
          <div class="filters">
            <input type="search" placeholder="Search questions…" aria-label="Search questions"
                   [ngModel]="q()" (ngModelChange)="q.set($event); onlyId.set('')" />
            <select [ngModel]="level()" (ngModelChange)="level.set($event)" aria-label="Level">
              <option value="">All levels</option><option>Basic</option><option>Intermediate</option><option>Advanced</option>
            </select>
            <select [ngModel]="status()" (ngModelChange)="statusChoice.set($event)" aria-label="Which questions">
              @if (coreCount()) {
                <option value="core">Core ({{ coreCount() }})</option>
                <option value="core-todo">Core, not yet known</option>
              }
              <option value="">All questions</option>
              <option value="todo">Not yet known</option><option value="done">Known</option><option value="revise">Revise later</option>
            </select>
          </div>
          <app-progress-bar [done]="qaDone()" [total]="s.qa.length" />
          @if (!onlyId() && (status() === 'core' || status() === 'core-todo')) {
            <p class="muted small">The {{ coreCount() }} core questions are the ones worth knowing cold.
              The other {{ s.qa.length - coreCount() }} are at the end.</p>
          }
          @if (onlyId()) {
            <p class="banner">Showing one question. <button class="link" (click)="onlyId.set('')">Show all {{ s.qa.length }} questions</button></p>
          }
          <app-qa-list [items]="filtered()" [openIds]="onlyId() ? [onlyId()] : []" />
          @if (rest().length) {
            <details class="optional-group">
              <summary>More questions (optional) · {{ rest().length }}</summary>
              <app-qa-list [items]="rest()" />
            </details>
          }
          <app-page-foot />
        }
        @case ('flashcards') {
          @if (card(); as c) {
            <div class="flash-deck" [class.last]="cardPos() + 1 === deck().length"><div class="flashcard card" [class.flipped]="revealed()">
              <p class="muted small">Card {{ cardPos() + 1 }} of {{ deck().length }}, unknown questions first<span class="hide-sm">. Keys: Space to reveal, 1 knew it, 2 didn't</span></p>
              <h2>{{ c.q }}</h2>
              @if (revealed()) {
                @if (c.id && coaching.value()?.qa?.[c.id]; as s) {
                  <div class="say-first"><span class="say-label">Say this first</span>{{ s }}</div>
                }
                <div class="md" [innerHTML]="c.a | md"></div>
                <div class="row">
                  <button class="btn primary" (click)="answerCard(true)">I knew it</button>
                  <button class="btn" (click)="answerCard(false)">Didn't know, revise later</button>
                </div>
              } @else {
                <button class="btn primary" (click)="revealed.set(true)">Show answer</button>
              }
            </div></div>
          } @else {
            <div class="card">
              <p>Deck finished. You knew {{ knewCount() }} of {{ deck().length }}.
                @if (deck().length - knewCount() > 0) { The rest are in your <a routerLink="/revision">revision list</a>. }</p>
              <button class="btn" (click)="startCards()">Shuffle again</button>
            </div>
          }
        }
      }
      @if (s.sources.length) {
        <section class="sources muted small"><b>Sources:</b>
          @for (src of s.sources; track src.url) { <a [href]="src.url" target="_blank" rel="noopener">{{ src.title }}</a> }
        </section>
      }
    } @else {
      <app-page-state [loading]="res().isLoading()" backLink="/core" backLabel="All core subjects" />
    }
  `,
})
export class SubjectPage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  subject_ = input.required<string>({ alias: 'subject' });
  /** What to show of the subject: a chapter's address, 'questions' or 'flashcards'. Without it, the overview. */
  view = input<string>();
  /** On the questions page: ?filter=frequent-todo and ?qa=<id>, from plan, search and revision links. */
  filter = input<string>();
  qa = input<string>();
  protected res = computed(() => this.content.subject(this.subject_()));
  protected coaching = this.content.use(this.content.coreCoaching);
  private slugs = computed(() => this.content.outline.value()?.core.find(s => s.id === this.subject_())?.notes.map(n => n.slug) ?? []);
  protected noteIdx = computed(() => this.slugs().indexOf(this.view() ?? ''));
  protected mode = computed<'overview' | 'chapter' | 'questions' | 'flashcards' | null>(() => {
    const v = this.view();
    return !v ? 'overview' : v === 'questions' || v === 'flashcards' ? v : this.noteIdx() >= 0 ? 'chapter' : null;
  });
  protected subject = computed(() => (this.mode() ? this.res().value() : undefined));
  protected heading = computed(() => {
    const s = this.subject();
    switch (this.mode()) {
      case 'chapter': return s?.notes[this.noteIdx()].title;
      case 'questions': return `${s?.name} interview questions`;
      case 'flashcards': return `${s?.name} flashcards`;
      default: return s?.name;
    }
  });
  /** Revealed self-check answers in the current chapter. */
  protected checkOpen = signal<Set<number>>(new Set());

  protected q = signal('');
  protected level = signal('');
  /** null means "not chosen": the list then starts on the core questions when the subject has any. */
  protected statusChoice = signal<string | null>(null);
  protected status = computed(() => this.statusChoice() ?? (this.coreCount() ? 'core' : ''));
  /** Set by a ?qa=<id> link: the list shows only that question, opened. */
  protected onlyId = signal('');

  constructor() {
    effect(() => {
      const filter = this.filter();
      const qa = this.qa();
      untracked(() => {
        this.statusChoice.set(filter === 'frequent-todo' ? 'core-todo' : filter === 'frequent' ? 'core' : filter ?? null);
        this.onlyId.set(qa ?? '');
      });
    });
    effect(() => {
      this.subject_(); // another subject or chapter reuses this component
      this.view();
      untracked(() => {
        this.checkOpen.set(new Set());
        this.q.set('');
        if (this.mode() === 'flashcards') this.startCards();
      });
    });
    inject(SeoService).describe(() => {
      const s = this.subject();
      if (!s) return { noindex: true };
      const crumbs: [string, string][] = [['Core subjects', '/core'], [s.name, `/core/${s.id}`]];
      switch (this.mode()) {
        case 'chapter': {
          const n = s.notes[this.noteIdx()];
          return { title: `${n.title}: ${s.name} interview notes`, crumbs, description: plainText(this.guide(n.id)?.takeaways.join(' ') ?? n.content),
            schema: [{ '@type': 'TechArticle', headline: n.title, about: s.name, inLanguage: 'en', isAccessibleForFree: true }] };
        }
        case 'questions': return { title: `${s.qa.length} ${s.name} interview questions and answers`, crumbs,
          description: plainText(`${s.qa.length} ${s.name} questions with a short answer to say first and the full explanation. ${s.qa.slice(0, 3).map(q => q.q).join(' ')}`),
          schema: [this.flashcardSchema(s)] };
        case 'flashcards': return { title: `${s.name} flashcards`, noindex: true };
        default: return { title: `${s.name} interview preparation: notes and ${s.qa.length} questions`, description: plainText(s.description) };
      }
    });
    inject(RecentService).track(() => {
      const s = this.subject();
      return s && (this.mode() === 'chapter' ? `${this.heading()} · ${s.name}` : this.heading());
    });
  }

  private flashcardSchema(s: Subject) {
    return {
      '@type': 'Quiz', name: `${s.name} interview questions`, about: { '@type': 'Thing', name: s.name },
      hasPart: this.filtered().map(q => ({
        '@type': 'Question', eduQuestionType: 'Flashcard', text: plainText(q.q, 300),
        acceptedAnswer: { '@type': 'Answer', text: plainText(this.coaching.value()?.qa[q.id ?? ''] ?? q.a, 400) },
      })),
    };
  }

  /** `n` counts from 1, so that the template can test it. */
  chapterLink(n: number) { return ['/core', this.subject_(), this.slugs()[n - 1]]; }
  noteKey(id: string) { return keys.note(this.subject_(), id); }
  private coreQa = computed(() => new Set(this.coaching.value()?.core ?? []));
  protected coreCount = computed(() => (this.subject()?.qa ?? []).filter(q => this.coreQa().has(q.id ?? '')).length);
  /** Chapter indexes split into core (scheduled in the plan) and optional depth. */
  protected chapterGroups = computed(() => {
    const core = new Set(this.coaching.value()?.coreNotes ?? []);
    const groups = { core: [] as number[], optional: [] as number[] };
    (this.subject()?.notes ?? []).forEach((n, i) => (core.has(`${this.subject_()}:${n.id}`) ? groups.core : groups.optional).push(i));
    return groups;
  });
  /** Chapters are numbered in the order the list shows them, so hiding optional ones leaves no gaps. */
  tocNum(i: number) {
    const g = this.chapterGroups();
    return [...g.core, ...g.optional].indexOf(i) + 1;
  }
  isCoreChapter(i: number) { return this.chapterGroups().core.includes(i); }
  protected chapterLists = computed(() => {
    const { core, optional } = this.chapterGroups();
    return [{ title: 'Chapters', items: core.length ? core : optional }, { title: 'More chapters (optional)', items: core.length ? optional : [] }]
      .filter(g => g.items.length);
  });
  /** The first chapter still to read, counted from 1. */
  protected resumeChapter = computed(() => {
    const { core, optional } = this.chapterGroups();
    const all = core.length ? core : optional;
    const open = all.find(i => !this.progress.isDone(this.noteKey(this.subject()!.notes[i].id)));
    return (open ?? all[0] ?? -1) + 1;
  });
  protected sample = computed(() => (this.subject()?.qa ?? []).filter(q => this.coreQa().has(q.id ?? '')).slice(0, 8));
  private toLink(i: number | undefined) {
    const n = i === undefined ? undefined : this.subject()?.notes[i];
    return n && { title: n.title, link: `/core/${this.subject_()}/${this.slugs()[i!]}` };
  }
  protected prevLink = computed(() => {
    const { core } = this.chapterGroups();
    const pos = core.indexOf(this.noteIdx());
    return this.toLink(pos >= 0 ? core[pos - 1] : this.noteIdx() - 1);
  });
  protected nextLink = computed(() => this.toLink(this.nextChapter())
    ?? { title: `${this.subject()?.name} interview questions`, link: `/core/${this.subject_()}/questions` });
  /** Within the core chapters, next goes to the next core chapter; elsewhere, to the next chapter in order. */
  protected nextChapter = computed(() => {
    const { core } = this.chapterGroups();
    const i = this.noteIdx();
    const pos = core.indexOf(i);
    if (pos >= 0) return pos + 1 < core.length ? core[pos + 1] : undefined;
    return i + 1 < (this.subject()?.notes.length ?? 0) ? i + 1 : undefined;
  });
  guide(noteId: string) { return this.coaching.value()?.notes[`${this.subject_()}:${noteId}`]; }
  revealCheck(i: number) { this.checkOpen.update(s => new Set(s).add(i)); }
  private qaKey(item: QA) { return keys.qa(item.id ?? item.q); }

  protected notesDone = computed(() => this.progress.countDone((this.subject()?.notes ?? []).map(n => this.noteKey(n.id))));
  protected qaDone = computed(() => this.progress.countDone((this.subject()?.qa ?? []).map(x => this.qaKey(x))));

  protected filtered = computed(() => {
    const q = this.q().toLowerCase();
    const only = this.onlyId();
    if (only) return (this.subject()?.qa ?? []).filter(item => item.id === only);
    return (this.subject()?.qa ?? []).filter(item => {
      const k = this.qaKey(item);
      if (q && !(item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q))) return false;
      if (this.level() && item.level !== this.level()) return false;
      switch (this.status()) {
        case 'core': return this.coreQa().has(item.id ?? '');
        case 'core-todo': return this.coreQa().has(item.id ?? '') && !this.progress.isDone(k);
        case 'todo': return !this.progress.isDone(k);
        case 'done': return this.progress.isDone(k);
        case 'revise': return this.progress.isRevise(k);
      }
      return true;
    });
  });

  /** The questions outside the core set, listed at the end while no filter is used. */
  protected rest = computed(() => {
    if (this.status() !== 'core' || this.q() || this.level() || this.onlyId()) return [];
    return (this.subject()?.qa ?? []).filter(item => !this.coreQa().has(item.id ?? ''));
  });

  // flashcards
  protected deck = signal<QA[]>([]);
  protected cardPos = signal(0);
  protected revealed = signal(false);
  protected card = computed(() => this.deck()[this.cardPos()]);
  protected knewCount = signal(0);

  /** The deck follows the question list's current filter, so by default it drills the core questions. */
  startCards() {
    const qa = [...this.filtered()].sort(() => Math.random() - 0.5);
    qa.sort((a, b) => Number(this.progress.isDone(this.qaKey(a))) - Number(this.progress.isDone(this.qaKey(b))));
    this.deck.set(qa);
    this.cardPos.set(0);
    this.knewCount.set(0);
    this.revealed.set(false);
  }

  answerCard(knew: boolean) {
    const c = this.card();
    if (!c) return;
    const k = this.qaKey(c);
    this.progress.update(k, 'core', knew ? { done: true } : { revise: true });
    if (knew) this.knewCount.update(n => n + 1);
    this.revealed.set(false);
    this.cardPos.update(p => p + 1);
  }

  /** Flashcard shortcuts: Space or Enter reveals, 1 = knew it, 2 = didn't. */
  onKey(e: KeyboardEvent) {
    if (this.mode() !== 'flashcards' || !this.card() || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, a')) return;
    if (!this.revealed() && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      this.revealed.set(true);
    } else if (this.revealed() && (e.key === '1' || e.key === '2')) {
      this.answerCard(e.key === '1');
    }
  }
}
