import { Component, OnDestroy, Pipe, PipeTransform, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink, UrlTree } from '@angular/router';
import { ContentService } from '../core/content.service';
import { modernLink } from '../core/links';
import { FormsModule } from '@angular/forms';
import { ProgressService } from '../core/progress.service';
import { Section } from '../core/models';
import { Icon } from './icon';
import { REVIEW_AFTER_DAYS } from '../core/review';
import { ToastService } from './toast';

@Component({
  selector: 'app-progress-bar',
  template: `
    <div class="pbar" [class.accent]="accent()" [title]="done() + ' / ' + total()">
      <div class="pbar-fill" [style.width.%]="pct()"></div>
    </div>
    @if (showLabel()) { <span class="pbar-label">{{ done() }}/{{ total() }} · {{ pct() }}%</span> }
  `,
  host: { class: 'pbar-wrap' },
})
export class ProgressBar {
  done = input.required<number>();
  total = input.required<number>();
  showLabel = input(true);
  accent = input(false);
  pct = computed(() => (this.total() ? Math.round((this.done() / this.total()) * 100) : 0));
}

/** A ring with one segment per item; each segment fills by its own share (0 to 1). */
@Component({
  selector: 'app-segment-ring',
  template: `
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
      @for (s of arcs(); track $index) {
        <circle class="seg-track" cx="50" cy="50" r="43" pathLength="100" [attr.stroke-dasharray]="s.track" [attr.stroke-dashoffset]="s.offset" />
        @if (s.fill) { <circle class="seg-fill" cx="50" cy="50" r="43" pathLength="100" [attr.stroke-dasharray]="s.fill" [attr.stroke-dashoffset]="s.offset" /> }
      }
    </svg>
    <span class="ring-label"><ng-content /></span>
  `,
  host: { class: 'segment-ring' },
})
export class SegmentRing {
  segments = input.required<number[]>();
  protected arcs = computed(() => {
    const n = this.segments().length;
    const size = n > 1 ? 100 / n - 2 : 100;
    return this.segments().map((share, i) => {
      const f = size * Math.min(1, Math.max(0, share));
      return { track: `${size} ${100 - size}`, fill: f ? `${f} ${100 - f}` : '', offset: -(i * 100) / n };
    });
  });
}

/** Done checkbox bound to a progress key. */
@Component({
  selector: 'app-done-toggle',
  imports: [Icon],
  template: `
    <button type="button" class="check" [class.on]="done()" (click)="toggle($event)"
            [attr.aria-pressed]="done()" [attr.aria-label]="label() ? null : 'Done'" [title]="done() ? 'Mark as not done' : 'Mark as done'">
      <span class="box">@if (done()) { <app-icon name="check" /> }</span>
      @if (label()) { <span>{{ done() ? doneLabel() : label() }}</span> }
    </button>
  `,
})
export class DoneToggle {
  private progress = inject(ProgressService);
  key = input.required<string>();
  section = input.required<Section>();
  label = input('');
  doneLabel = input('Done');
  done = computed(() => this.progress.isDone(this.key()));
  toggle(e: Event) {
    e.stopPropagation();
    e.preventDefault();
    this.progress.toggleDone(this.key(), this.section());
  }
}

/** "Revise later" star bound to a progress key. */
@Component({
  selector: 'app-revise-toggle',
  imports: [Icon],
  template: `
    <button type="button" class="star" [class.on]="on()" (click)="toggle($event)" [attr.aria-pressed]="on()"
            [attr.aria-label]="label() ? null : 'Revise later'" [title]="on() ? 'Remove from revision list' : 'Add to revision list'">
      <app-icon name="star" /> @if (label()) { <span>{{ on() ? 'In revision list' : 'Revise later' }}</span> }
    </button>
  `,
})
export class ReviseToggle {
  private toast = inject(ToastService);
  private progress = inject(ProgressService);
  key = input.required<string>();
  section = input.required<Section>();
  label = input(false);
  on = computed(() => this.progress.isRevise(this.key()));
  toggle(e: Event) {
    e.stopPropagation();
    e.preventDefault();
    const key = this.key(), section = this.section();
    this.progress.toggleRevise(key, section);
    const undo = { label: 'Undo', run: () => this.progress.toggleRevise(key, section) };
    this.toast.show(this.progress.isRevise(key) ? `Added to your revision list. It comes back in ${REVIEW_AFTER_DAYS} days.` : 'Removed from your revision list',
      { icon: 'star', key: 'revise', action: undo });
  }
}

/** Personal notes for an item, saved a moment after typing stops, on blur, and when the page changes. */
@Component({
  selector: 'app-note-box',
  imports: [FormsModule],
  template: `
    <label class="note-box">
      <span class="muted small">My notes {{ saved() ? '· saved' : '' }}</span>
      <textarea rows="4" [(ngModel)]="text" (blur)="save()" (ngModelChange)="changed()"
                placeholder="Key insight, mistakes you made, edge cases..."></textarea>
    </label>
  `,
})
export class NoteBox implements OnDestroy {
  private progress = inject(ProgressService);
  key = input.required<string>();
  section = input.required<Section>();
  text = '';
  saved = signal(false);
  /** The item `text` belongs to; prev/next navigation reuses this component for another item. */
  private shownKey = '';
  private shownSection: Section = 'core';
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const key = this.key();
      const section = this.section();
      untracked(() => {
        if (key !== this.shownKey) this.save(); // keep what was typed for the previous item
        this.shownKey = key;
        this.shownSection = section;
        this.text = this.progress.note(key);
        this.saved.set(false);
      });
    });
  }

  changed() {
    this.saved.set(false);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 1200);
  }

  save() {
    clearTimeout(this.timer);
    if (this.shownKey && this.text !== this.progress.note(this.shownKey)) {
      this.progress.setNote(this.shownKey, this.shownSection, this.text);
      this.saved.set(true);
    }
  }

  ngOnDestroy() {
    this.save();
  }
}

/** What a detail page shows while its content loads, or when the address points at nothing. */
@Component({
  selector: 'app-page-state',
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <div class="skeleton" aria-busy="true" aria-label="Loading">
        <span class="sk sk-title"></span><span class="sk"></span><span class="sk"></span><span class="sk sk-short"></span>
      </div>
    } @else {
      @if (content.failed()) {
      <div class="card empty">
        <h1>Could not load this page</h1>
        <p>You may be offline. Pages you opened before still work without a connection.</p>
        <button class="btn primary" (click)="reload()">Try again</button>
      </div>
      } @else {
      <div class="card empty">
        <h1>Nothing here</h1>
        <p>This page does not exist, or its address has changed.</p>
        <a class="btn primary" [routerLink]="backLink()">{{ backLabel() }}</a>
      </div>
      }
    }
  `,
})
export class PageState {
  loading = input.required<boolean>();
  backLink = input('/');
  backLabel = input('Back to the dashboard');
  protected content = inject(ContentService);
  protected reload() { globalThis.location.reload(); }
}

/**
 * Turns a content link like "/core/java?chapter=3" into the address of that page, as a UrlTree so routerLink keeps a query
 * string. Routes that show such links preload `outline`, which knows the chapters.
 */
@Pipe({ name: 'link' })
export class LinkPipe implements PipeTransform {
  private router = inject(Router);
  private content = inject(ContentService);
  transform(link: string): UrlTree {
    return this.router.parseUrl(modernLink(link, this.content.outline.value()));
  }
}
