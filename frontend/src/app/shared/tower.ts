import { Component, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, input, model, output, signal, untracked, viewChild } from '@angular/core';
import { ProgressService } from '../core/progress.service';
import type { TowerDay } from './tower-days';
import type { TowerScene } from './tower-scene';

/** After the page has loaded and has nothing urgent to do, so the tower never holds up reading or tapping. */
const quietMoment = async () => {
  if (document.readyState !== 'complete') await new Promise(done => addEventListener('load', done, { once: true }));
  await new Promise<unknown>(done => ('requestIdleCallback' in window ? requestIdleCallback(done, { timeout: 1200 }) : setTimeout(done, 200)));
};

/**
 * The plan as an office tower: the company the learner is moving to. Every week is a floor, every day a window that lights up
 * when the day is done, and the name of the job on the roof turns on with the last one.
 *
 * The 3D picture arrives after the page (tower-scene.ts). Where it cannot run, a drawing with the same windows stands in.
 * The canvas is only a picture for screen readers and the keyboard: pages that use it also list the days as links.
 */
@Component({
  selector: 'app-tower',
  template: `
    <div #view class="tower-view" [class.ready]="ready()" [hidden]="flat()" role="img" [attr.aria-label]="summary()"></div>
    @if (flat()) {
      <svg class="tower-flat" [attr.viewBox]="'0 0 220 ' + (floors().length * 24 + 74)" role="img" [attr.aria-label]="summary()">
        <rect class="tf-sign" [class.on]="full()" x="30" y="4" width="160" height="26" rx="5" /><text x="110" y="22">{{ sign() }}</text>
        <path class="tf-pole" d="M56 30v10M164 30v10" />
        <rect class="tf-wall" x="14" y="40" width="192" [attr.height]="floors().length * 24 + 6" rx="3" />
        @for (f of floors(); track $index; let row = $index) {
          @for (d of f; track d.day; let i = $index) {
            <rect class="tf-pane" [class.on]="d.done >= 1" [class.part]="d.done > 0 && d.done < 1" [class.now]="d.day === now()"
                  [attr.x]="22 + i * 25.4" [attr.y]="46 + (floors().length - 1 - row) * 24" width="21" height="18" rx="2" (click)="pick.emit(d.day)" />
          }
        }
        <rect class="tf-base" x="6" [attr.y]="floors().length * 24 + 46" width="208" height="28" rx="3" />
      </svg>
    }
    @if (tip(); as t) {
      <p class="tower-tip" [class.left]="t.left" [style.left.px]="t.x" [style.top.px]="t.y" aria-hidden="true"><b>Day {{ t.day.day }}</b>{{ t.day.title }}
        <small>{{ t.day.done >= 1 ? 'Done' : t.day.done > 0 ? 'Started' : t.day.mock ? 'Mock interview' : 'To do' }}</small></p>
    }
  `,
  host: { class: 'tower' },
})
export class Tower {
  days = input.required<TowerDay[]>();
  now = input.required<number>();
  /** The words on the roof. */
  sign = input.required<string>();
  /** The day being pointed at, here or in a list next to the tower. */
  pointed = model<number | null>(null);
  /** Light the whole tower once when it appears. */
  sweep = input(false);
  pick = output<number>();

  protected ready = signal(false);
  protected flat = signal(false);
  protected tip = signal<{ day: TowerDay; x: number; y: number; left: boolean } | null>(null);
  protected full = computed(() => this.days().every(d => d.done >= 1));
  protected summary = computed(() => `Your plan as an office tower with ${this.days().length} windows. ${this.days().filter(d => d.done >= 1).length} are lit.`);
  protected floors = computed(() => {
    const out: TowerDay[][] = [];
    for (const d of this.days()) (out[d.floor - 1] ??= []).push(d);
    return out;
  });

  private view = viewChild.required<ElementRef<HTMLElement>>('view');
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private zone = inject(NgZone);
  private progress = inject(ProgressService);
  private scene = signal<TowerScene | null>(null);
  private onPage = signal(false);
  private gone = false;
  /** A tower is built once per plan: other days mean another building. */
  private plan = computed(() => (this.onPage() && this.days().length ? `${this.sign()} ${this.days().length}` : ''));

  constructor() {
    afterNextRender(() => this.onPage.set(true));
    effect(() => { if (this.plan()) untracked(() => void this.build()); });
    effect(() => this.scene()?.update(this.days(), this.now(), this.pointed()));
    effect(() => this.scene()?.theme(this.progress.theme() === 'dark'));
    inject(DestroyRef).onDestroy(() => { this.gone = true; this.scene()?.dispose(); });
  }

  private building = '';
  private async build() {
    const plan = this.building = this.plan();
    this.scene()?.dispose();
    this.scene.set(null);
    this.ready.set(false);
    this.tip.set(null);
    try {
      await quietMoment();
      const { createTower } = await import('./tower-scene');
      if (this.gone || this.building !== plan) return;
      // a canvas cannot be used for a second scene, so every building gets its own
      const canvas = document.createElement('canvas');
      this.view().nativeElement.replaceChildren(canvas);
      const scene = this.zone.runOutsideAngular(() => createTower(this.host, canvas, {
        sign: this.sign(), days: this.days(), dark: this.progress.theme() === 'dark',
        calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onPoint: (n, x, y) => this.zone.run(() => {
          const day = this.days().find(d => d.day === n);
          this.pointed.set(n);
          this.tip.set(day ? { day, x, y, left: x > this.host.clientWidth - 260 } : null);
        }),
        onPick: n => this.zone.run(() => this.pick.emit(n)),
      }));
      this.scene.set(scene);
      this.ready.set(true);
      if (this.sweep()) scene.sweep();
    } catch {
      this.flat.set(true); // no WebGL, or the file did not load
    }
  }
}
