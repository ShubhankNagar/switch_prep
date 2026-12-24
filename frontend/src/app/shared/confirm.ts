import { Component, ElementRef, Injectable, effect, inject, signal, viewChild } from '@angular/core';

export interface Question { title: string; body: string; action: string; }

/** Asks before something that cannot be undone: `if (await confirm.ask({...})) ...` */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly question = signal<Question | null>(null);
  private answer?: (yes: boolean) => void;

  ask(question: Question): Promise<boolean> {
    this.settle(false);
    this.question.set(question);
    return new Promise(resolve => (this.answer = resolve));
  }

  settle(yes: boolean): void {
    this.answer?.(yes);
    this.answer = undefined;
    this.question.set(null);
  }
}

@Component({
  selector: 'app-confirm',
  template: `
    <dialog #dialog class="confirm" aria-labelledby="confirm-title" aria-describedby="confirm-body" (close)="service.settle(false)">
      @if (service.question(); as q) {
        <h2 id="confirm-title">{{ q.title }}</h2>
        <p id="confirm-body" class="muted">{{ q.body }}</p>
        <div class="row">
          <button class="btn" autofocus (click)="service.settle(false)">Cancel</button>
          <button class="btn danger solid" (click)="service.settle(true)">{{ q.action }}</button>
        </div>
      }
    </dialog>
  `,
})
export class ConfirmDialog {
  protected service = inject(ConfirmService);
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const open = !!this.service.question();
      const el = this.dialog().nativeElement;
      // the prerenderer's document has no showModal; nothing asks a question there
      if (open && !el.open) setTimeout(() => el.showModal());
      else if (!open && el.open) el.close();
    });
  }
}
