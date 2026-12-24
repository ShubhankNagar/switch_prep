import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, afterNextRender, inject } from '@angular/core';
import { iconSvg } from './icon';
import { ToastService } from './toast';

/** Puts a copy button on every code block. The blocks come from rendered markdown, which cannot hold components. */
@Injectable({ providedIn: 'root' })
export class CopyCode {
  private doc = inject(DOCUMENT);
  private toast = inject(ToastService);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const root = this.doc.getElementById('main')!;
      const watch = new MutationObserver(() => this.addButtons(root));
      watch.observe(root, { childList: true, subtree: true });
      this.addButtons(root);
      destroy.onDestroy(() => watch.disconnect());
    });
  }

  private addButtons(root: HTMLElement): void {
    for (const pre of root.querySelectorAll('pre.code:not(.has-copy)')) {
      pre.classList.add('has-copy');
      const button = this.doc.createElement('button');
      button.type = 'button';
      button.className = 'copy-code';
      button.setAttribute('aria-label', 'Copy code');
      button.title = 'Copy code';
      button.innerHTML = iconSvg('copy');
      button.addEventListener('click', () => void this.copy(pre));
      // before the block, not inside it: the block scrolls sideways and the button should not
      const wrap = this.doc.createElement('div');
      wrap.className = 'code-wrap';
      pre.replaceWith(wrap);
      wrap.append(pre, button);
    }
  }

  private async copy(pre: Element): Promise<void> {
    try {
      await this.doc.defaultView!.navigator.clipboard.writeText(pre.textContent ?? '');
      this.toast.show('Code copied', { icon: 'check', key: 'copy' });
    } catch {
      this.toast.show('Your browser blocked copying. Select the code and copy it by hand.', { key: 'copy' });
    }
  }
}
