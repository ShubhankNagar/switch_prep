import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ErrorHandler, Injectable, Injector, PLATFORM_ID, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { ToastService } from '../shared/toast';

/** What browsers say when a script file of the app cannot be fetched: offline, or replaced by a newer deploy. */
const MISSING_SCRIPT = /dynamically imported module|Importing a module script failed|error loading|ChunkLoadError/i;
const RELOADED_AT = 'switchprep.reloaded';
const CHECK_EVERY_MS = 60 * 60 * 1000;

/** Keeps a tab that stays open for days working: offers new versions, recovers after a deploy, and says when it is offline. */
@Injectable({ providedIn: 'root' })
export class UpdateService {
  private toast = inject(ToastService);
  private sw = inject(SwUpdate);
  private window = inject(DOCUMENT).defaultView;
  readonly offline = signal(false);

  constructor() {
    const win = this.window;
    if (!isPlatformBrowser(inject(PLATFORM_ID)) || !win) return;
    this.offline.set(!win.navigator.onLine);
    win.addEventListener('offline', () => this.offline.set(true));
    win.addEventListener('online', () => this.offline.set(false));
    if (!this.sw.isEnabled) return;
    this.sw.versionUpdates.subscribe(e => {
      if (e.type !== 'VERSION_READY') return;
      this.toast.show('A new version of SwitchPrep is ready.', {
        key: 'update', sticky: true, icon: 'refresh', action: { label: 'Reload', run: () => win.location.reload() },
      });
    });
    this.sw.unrecoverable.subscribe(() => this.reloadOnce(win.location.href));
    win.setInterval(() => void this.sw.checkForUpdate().catch(() => false), CHECK_EVERY_MS);
  }

  /** A page of the app could not be opened. */
  navigationFailed(error: unknown, url: string): void {
    if (!isMissingScript(error)) {
      console.error(error);
      return;
    }
    // resolved against <base href>, so it also works under /switch_prep/
    const address = new URL(url.replace(/^\//, ''), this.window?.document.baseURI).href;
    if (this.window?.navigator.onLine && this.reloadOnce(address)) return;
    this.toast.show('That page could not be loaded. Check your connection.', {
      key: 'load', icon: 'alert', action: { label: 'Try again', run: () => this.window?.location.assign(address) },
    });
  }

  /** A reload fetches the current version. Only once a minute, so a file that is really missing cannot cause a loop. */
  private reloadOnce(url: string): boolean {
    try {
      const last = Number(sessionStorage.getItem(RELOADED_AT));
      if (Date.now() - last < 60_000) return false;
      sessionStorage.setItem(RELOADED_AT, String(Date.now()));
    } catch {
      return false;
    }
    this.window?.location.assign(url);
    return true;
  }
}

const isMissingScript = (e: unknown) => MISSING_SCRIPT.test(String((e as Error)?.message ?? e));

/** Logs every error, and tells the learner when something on the page broke. */
@Injectable()
export class AppErrorHandler implements ErrorHandler {
  private injector = inject(Injector);
  private told = false;

  handleError(error: unknown): void {
    console.error(error);
    if (this.told || isMissingScript(error)) return;
    this.told = true;
    this.injector.get(ToastService).show('Something on this page stopped working. Your saved progress is safe.', {
      icon: 'alert', action: { label: 'Reload', run: () => globalThis.location.reload() },
    });
  }
}
