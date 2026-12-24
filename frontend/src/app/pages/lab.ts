import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { ProgressService } from '../core/progress.service';
import { PythonService, RunResult } from '../core/python.service';
import { RecentService } from '../core/recent.service';
import { SeoService, plainText } from '../core/seo.service';
import { Icon } from '../shared/icon';
import { CodePipe, MarkdownPipe } from '../shared/markdown.pipe';
import { PageFoot } from '../shared/page-foot';
import { DoneToggle, NoteBox, PageState, ReviseToggle } from '../shared/ui';

/** Unfinished code stays on this device; it isn't progress. */
const draftKey = (id: string) => `switchprep.lab.${id}`;

@Component({
  selector: 'app-lab',
  imports: [RouterLink, Icon, MarkdownPipe, CodePipe, DoneToggle, ReviseToggle, NoteBox, PageState, PageFoot],
  template: `
    <a routerLink="/labs" class="back">← Python labs</a>
    @if (lab(); as l) {
      <p class="eyebrow">Lab {{ l.order }} of {{ labs().length }} · {{ l.minutes }} min</p>
      <h1>{{ l.title }}</h1>
      <p class="muted">{{ l.why }}</p>
      <div class="lab-layout">
        <div>
          <section class="card md" [innerHTML]="l.brief | md"></section>
          <section class="card">
            <h2>Stuck?</h2>
            @for (h of l.hints.slice(0, hintsShown()); track h) {
              <div class="hint"><app-icon name="lightbulb" /><div class="md" [innerHTML]="h | md"></div></div>
            }
            <div class="row wrap">
              @if (hintsShown() < l.hints.length) {
                <button class="btn small" (click)="hintsShown.set(hintsShown() + 1)">
                  {{ hintsShown() ? 'Next hint' : 'Show a hint' }}</button>
              }
              <button class="btn small" (click)="showSolution.set(!showSolution())">
                {{ showSolution() ? 'Hide the solution' : 'Show the solution' }}</button>
              <a class="btn small" [routerLink]="l.lesson">Read the lesson</a>
            </div>
          </section>
        </div>
        <div>
          <section class="card editor-card">
            <div class="editor-bar">
              <span class="muted small">Python</span><span class="spacer"></span>
              <button class="link small" (click)="copy()">{{ copied() ? 'Copied' : 'Copy' }}</button>
              <button class="link small" (click)="reset(l.starter)">Start over</button>
            </div>
            <textarea class="editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your code" wrap="off"
                      aria-describedby="editor-help" [rows]="rows()" [value]="code()" (input)="edit($any($event.target).value)"
                      (keydown)="onKey($event)"></textarea>
            <div class="row wrap">
              <button class="btn primary" [disabled]="busy()" (click)="run()"><app-icon name="play" />{{ runLabel() }}</button>
              <span class="muted small" id="editor-help"><kbd>Ctrl</kbd><kbd>Enter</kbd> runs. <kbd>Esc</kbd> then <kbd>Tab</kbd> leaves the editor.</span>
            </div>
            <div aria-live="polite">
              @if (python.state() === 'loading') {
                <p class="muted small">Downloading Python, about 5 MB. Only the first time.</p>
              }
              @if (error(); as e) { <div class="banner warn">{{ e }}</div> }
              @if (result(); as r) {
                <p class="lab-verdict" [class.good]="passed() === r.results.length">
                  {{ passed() === r.results.length ? 'All ' + r.results.length + ' tests pass' : passed() + ' of ' + r.results.length + ' tests pass' }}</p>
                <ul class="test-list">
                  @for (t of r.results; track t.name) {
                    <li [class.ok]="t.ok"><app-icon [name]="t.ok ? 'check' : 'x'" />
                      <span>{{ t.name }} @if (t.error) { <code>{{ t.error }}</code> }</span></li>
                  }
                </ul>
                @if (r.output) { <p class="muted small">Printed output</p><pre class="code">{{ r.output }}</pre> }
              }
            </div>
          </section>
          @if (showSolution()) {
            <section class="card"><h2>One good solution</h2><div [innerHTML]="l.solution | code: 'python'"></div></section>
          }
          @if (showSolution() || progress.isDone(key())) {
            <section class="card">
              <h2>The follow-up question</h2>
              <p>{{ l.followUp.q }}</p>
              <details><summary>Answer it aloud, then compare</summary><div class="md" [innerHTML]="l.followUp.a | md"></div></details>
            </section>
          }
        </div>
      </div>
      <section class="card">
        <div class="row wrap actions">
          <app-done-toggle [key]="key()" section="labs" label="Mark done" doneLabel="Done" />
          <app-revise-toggle [key]="key()" section="labs" [label]="true" />
        </div>
        <app-note-box [key]="key()" section="labs" />
      </section>
      <app-page-foot [prev]="prev()" [next]="next()" />
    } @else {
      <app-page-state [loading]="res.isLoading()" backLink="/labs" backLabel="Python labs" />
    }
  `,
})
export class LabPage {
  protected progress = inject(ProgressService);
  protected python = inject(PythonService);
  private content = inject(ContentService);
  id = input.required<string>();

  protected res = this.content.use(this.content.labs);
  protected labs = computed(() => this.res.value() ?? []);
  private index = computed(() => this.labs().findIndex(l => l.id === this.id()));
  protected lab = computed(() => this.labs()[this.index()]);
  private at = (i: number) => { const l = this.labs()[i]; return l && { title: l.title, link: `/labs/${l.id}` }; };
  protected prev = computed(() => this.at(this.index() - 1));
  protected next = computed(() => this.at(this.index() + 1));
  protected key = computed(() => keys.lab(this.id()));

  protected code = signal('');
  protected rows = computed(() => Math.min(32, Math.max(14, this.code().split('\n').length + 2)));
  protected hintsShown = signal(0);
  protected showSolution = signal(false);
  protected result = signal<RunResult | null>(null);
  protected error = signal('');
  protected copied = signal(false);
  protected passed = computed(() => this.result()?.results.filter(t => t.ok).length ?? 0);
  protected busy = computed(() => this.python.state() === 'loading' || this.python.state() === 'running');
  protected runLabel = computed(() => {
    const s = this.python.state();
    return s === 'loading' ? 'Getting Python ready' : s === 'running' ? 'Running' : 'Run the tests';
  });

  constructor() {
    // prev/next reuses this component: start every lab from its own draft
    effect(() => {
      const lab = this.lab();
      if (!lab) return;
      untracked(() => {
        this.code.set(this.readDraft(lab.id) ?? lab.starter);
        this.hintsShown.set(0);
        this.showSolution.set(false);
        this.result.set(null);
        this.error.set('');
      });
    });
    inject(SeoService).describe(() => {
      const l = this.lab();
      return l ? { title: `${l.title}: Python interview exercise`, description: plainText(`${l.why} Write it in your browser and run the tests.`) } : { noindex: true };
    });
    inject(RecentService).track(() => this.lab()?.title);
  }

  async run() {
    const lab = this.lab();
    if (!lab || this.busy()) return;
    this.error.set('');
    this.result.set(null);
    try {
      const result = await this.python.run(this.code(), lab.tests);
      if (this.id() !== lab.id) return; // moved on to another lab meanwhile
      this.result.set(result);
      if (result.results.every(t => t.ok) && !this.progress.isDone(keys.lab(lab.id))) {
        this.progress.toggleDone(keys.lab(lab.id), 'labs');
      }
    } catch (e) {
      if (this.id() === lab.id) this.error.set((e as Error).message);
    }
  }

  edit(code: string) {
    this.code.set(code);
    try {
      localStorage.setItem(draftKey(this.id()), code);
    } catch { /* storage blocked: the code still works for this visit */ }
  }

  reset(starter: string) {
    this.edit(starter);
    this.result.set(null);
    this.error.set('');
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.code());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    } catch { this.error.set('Your browser blocked copying. Select the code and copy it by hand.'); }
  }

  private escaped = false;
  /** Tab indents, Enter keeps the indentation, Ctrl/Cmd+Enter runs. Escape lets the next Tab leave the editor. */
  onKey(e: KeyboardEvent) {
    const el = e.target as HTMLTextAreaElement;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void this.run();
    } else if (e.key === 'Escape') {
      this.escaped = true;
      return;
    } else if (e.key === 'Tab' && !this.escaped) {
      e.preventDefault();
      const from = el.value.lastIndexOf('\n', el.selectionStart - 1) + 1;
      if (e.shiftKey) {
        const spaces = /^ {1,4}/.exec(el.value.slice(from))?.[0].length ?? 0;
        if (spaces) this.replace(el, from, from + spaces, '', Math.max(from, el.selectionStart - spaces));
      } else {
        this.replace(el, el.selectionStart, el.selectionEnd, '    ');
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const line = el.value.slice(el.value.lastIndexOf('\n', el.selectionStart - 1) + 1, el.selectionStart);
      const indent = /^ */.exec(line)![0] + (/:\s*$/.test(line) ? '    ' : '');
      this.replace(el, el.selectionStart, el.selectionEnd, '\n' + indent);
    }
    this.escaped = false;
  }

  private replace(el: HTMLTextAreaElement, from: number, to: number, text: string, caret = from + text.length) {
    el.setSelectionRange(from, to);
    // execCommand is the only way to edit a textarea that keeps undo working; setRangeText is the fallback
    if (!document.execCommand(text ? 'insertText' : 'delete', false, text)) el.setRangeText(text, from, to, 'end');
    el.setSelectionRange(caret, caret);
    this.edit(el.value);
  }

  private readDraft(id: string): string | null {
    try {
      return localStorage.getItem(draftKey(id));
    } catch {
      return null;
    }
  }
}
