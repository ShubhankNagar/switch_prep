import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { RecentService } from '../core/recent.service';
import { QA } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { SeoService, plainText } from '../core/seo.service';
import { CodePipe, MarkdownPipe } from '../shared/markdown.pipe';
import { QaList } from '../shared/qa-list';
import { Quiz } from '../shared/quiz';
import { PageFoot } from '../shared/page-foot';
import { DoneToggle, NoteBox, PageState, ReviseToggle } from '../shared/ui';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-final-day',
  imports: [Icon, RouterLink, MarkdownPipe, CodePipe, Quiz, QaList, DoneToggle, ReviseToggle, NoteBox, PageState, PageFoot],
  template: `
    <a routerLink="/final-round" class="back">← Final round</a>
    @if (data(); as d) {
      <p class="eyebrow">Final Round · Day {{ d.day.day }}</p>
      <h1>{{ d.day.title }}</h1>
      <p class="muted">{{ d.day.theme }}</p>
      <div class="tabs">
        <button [class.active]="tab() === 'mcq'" (click)="tab.set('mcq')">MCQ test ({{ d.day.mcqs.length }})</button>
        <button [class.active]="tab() === 'coding'" (click)="tab.set('coding')">Coding ({{ d.day.coding.length }})</button>
        <button [class.active]="tab() === 'theory'" (click)="tab.set('theory')">Theory ({{ d.day.theory.length }})</button>
      </div>
      <!-- hidden, not removed, so switching tabs does not throw away a test in progress -->
      <div [hidden]="tab() !== 'mcq'">
        <app-quiz [questions]="d.day.mcqs" [quizKey]="quizKey()" [timed]="true" [secondsPerQuestion]="72" />
      </div>
      <div [hidden]="tab() !== 'coding'">
          @for (c of d.day.coding; track c.id; let i = $index) {
            <section class="card coding" [id]="'item-' + c.id" [class.done]="isDone(c.id)" [class.target]="c.id === item()">
              <div class="card-head">
                <h2>{{ i + 1 }}. {{ c.title }}</h2>
                <div class="row">
                  <app-done-toggle [key]="k(c.id)" section="final" label="Solved" doneLabel="Solved" />
                  <app-revise-toggle [key]="k(c.id)" section="final" />
                </div>
              </div>
              <div class="row wrap">
                <span class="tag" [class]="'tag ' + c.difficulty.toLowerCase()">{{ c.difficulty }}</span>
                @for (co of c.askedAt; track co) { <span class="tag company">{{ co }}</span> }
                @if (c.leetcode) { <a [href]="c.leetcode" target="_blank" rel="noopener" class="small">Practice link ↗</a> }
              </div>
              <div class="md" [innerHTML]="c.statement | md"></div>
              <div class="row wrap">
                <button class="btn small" (click)="reveal(c.id, 'h1')">Hint 1</button>
                <button class="btn small" (click)="reveal(c.id, 'h2')">Hint 2</button>
                <button class="btn small" (click)="reveal(c.id, 'sol')">Show solution</button>
              </div>
              @if (shown(c.id, 'h1')) { <p class="hint"><app-icon name="lightbulb" />{{ c.hints[0] }}</p> }
              @if (shown(c.id, 'h2')) { <p class="hint"><app-icon name="lightbulb" />{{ c.hints[1] }}</p> }
              <div [hidden]="!shown(c.id, 'sol')">
                <div class="md" [innerHTML]="c.explanation | md"></div>
                <p><b>Time:</b> {{ c.time }} · <b>Space:</b> {{ c.space }}</p>
                <div [innerHTML]="c.solution | code"></div>
              </div>
              <app-note-box [key]="k(c.id)" section="final" />
            </section>
          }
      </div>
      <div [hidden]="tab() !== 'theory'">
          <p class="muted">Answer each out loud first (as you would in the interview), then open the model answer.</p>
          <app-qa-list [items]="d.day.theory" section="final" [keyFn]="theoryKey" [openIds]="item() ? [item()!] : []" />
      </div>
      <app-page-foot [prev]="d.prev" [next]="d.next" />
    } @else {
      <app-page-state [loading]="res.isLoading()" backLink="/final-round" backLabel="All final-round days" />
    }
  `,
})
export class FinalDayPage {
  private content = inject(ContentService);
  private progress = inject(ProgressService);
  private progressKeys = keys;
  day = input.required<string>();
  protected res = this.content.use(this.content.finalRound);
  /** ?tab=coding or ?tab=theory, from search and revision-list links. */
  tabParam = input<string>(undefined, { alias: 'tab' });
  /** ?item=<id>: the coding problem to scroll to, or the theory question to open. */
  item = input<string>();
  protected tab = signal<'mcq' | 'coding' | 'theory'>('mcq');
  private revealed = signal<Set<string>>(new Set());

  protected data = computed(() => {
    const all = this.res.value() ?? [];
    const d = all.find(x => x.day === Number(this.day()));
    const link = (n: number) => (all.some(x => x.day === n) ? { title: `Day ${n}`, link: `/final-round/${n}` } : undefined);
    return d ? { day: d, prev: link(d.day - 1), next: link(d.day + 1) } : undefined;
  });
  protected quizKey = computed(() => keys.finalQuiz(Number(this.day())));
  protected theoryKey = (q: QA) => keys.final(q.id ?? q.q);

  k(id: string) { return this.progressKeys.final(id); }
  isDone(id: string) { return this.progress.isDone(keys.final(id)); }
  reveal(id: string, what: string) { this.revealed.update(s => new Set(s).add(id + what)); }
  shown(id: string, what: string) { return this.revealed().has(id + what); }

  constructor() {
    effect(() => {
      const t = this.tabParam();
      untracked(() => this.tab.set(t === 'coding' || t === 'theory' ? t : 'mcq'));
    });
    effect(() => {
      const id = this.item();
      if (id && this.data()) setTimeout(() => document.getElementById('item-' + id)?.scrollIntoView({ block: 'start' }));
    });
    inject(SeoService).describe(() => {
      const d = this.data()?.day;
      return d ? { title: `Interview questions, day ${d.day}: ${d.title}`,
        description: plainText(`${d.mcqs.length} MCQs, ${d.coding.length} coding problems and ${d.theory.length} theory questions from real interviews. ${d.theme}`) } : { noindex: true };
    });
    inject(RecentService).track(() => {
      const d = this.data();
      return d ? `Final round day ${d.day.day}: ${d.day.title}` : undefined;
    });
  }
}
