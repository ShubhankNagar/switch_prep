import { Component, Injectable, inject, signal } from '@angular/core';
import { Icon } from './icon';

export interface ToastOptions {
  icon?: string;
  action?: { label: string; run: () => void };
  /** Stays until dismissed. For things the learner has to decide, such as reloading. */
  sticky?: boolean;
  /** A toast with the same key replaces the earlier one instead of stacking. */
  key?: string;
}
interface Toast extends ToastOptions { id: number; text: string; }

const SHOW_MS = 6000;
const MAX = 3;

/** Short messages at the bottom of the screen: what just happened, and a way to undo it or go on. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private timers = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 1;

  show(text: string, options: ToastOptions = {}): void {
    const toast: Toast = { ...options, id: this.nextId++, text };
    this.toasts.update(list => [...list.filter(t => !options.key || t.key !== options.key), toast].slice(-MAX));
    this.resume(toast);
  }

  dismiss(id: number): void {
    this.pause(id);
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  /** Reading or reaching for the button takes longer than the timer allows, so it waits while a toast has the pointer or focus. */
  pause(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }
  resume(t: Toast): void {
    if (!t.sticky) this.timers.set(t.id, setTimeout(() => this.dismiss(t.id), SHOW_MS));
  }
}

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  template: `
    <div class="toasts" role="status" aria-live="polite">
      @for (t of service.toasts(); track t.id) {
        <div class="toast" (mouseenter)="service.pause(t.id)" (mouseleave)="service.resume(t)"
             (focusin)="service.pause(t.id)" (focusout)="service.resume(t)">
          @if (t.icon) { <app-icon [name]="t.icon" /> }
          <span class="grow">{{ t.text }}</span>
          @if (t.action; as a) { <button class="toast-action" (click)="service.dismiss(t.id); a.run()">{{ a.label }}</button> }
          <button class="toast-close" (click)="service.dismiss(t.id)" aria-label="Dismiss"><app-icon name="x" /></button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected service = inject(ToastService);
}
