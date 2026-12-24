import { Injectable, signal } from '@angular/core';

export interface TestResult { name: string; ok: boolean; error?: string; }
export interface RunResult { results: TestResult[]; output: string; }

/** Code that runs longer than this is stopped (an endless loop would otherwise block the worker for good). */
const RUN_LIMIT_MS = 10_000;
const LOAD_LIMIT_MS = 90_000;

/** Runs Python in a web worker (public/py-worker.js), so the page stays usable while code runs. */
@Injectable({ providedIn: 'root' })
export class PythonService {
  readonly state = signal<'idle' | 'loading' | 'ready' | 'running'>('idle');
  private worker?: Worker;
  private booted?: Promise<void>;
  private nextId = 1;

  /** Starts downloading Python. Safe to call more than once. */
  load(): Promise<void> {
    if (this.booted) return this.booted;
    this.state.set('loading');
    // resolved against <base href>, so it also works under /switch_prep/
    const worker = this.worker = new Worker(new URL('py-worker.js', document.baseURI));
    this.booted = new Promise<void>((resolve, reject) => {
      const fail = (message: string) => {
        clearTimeout(limit);
        this.stop();
        reject(new Error(message));
      };
      const limit = setTimeout(() => fail('Python took too long to download. Check your connection and try again.'), LOAD_LIMIT_MS);
      worker.onmessage = ({ data }) => {
        if (data.type === 'failed') fail('Python could not be downloaded. Check your connection and try again.');
        if (data.type !== 'ready') return;
        clearTimeout(limit);
        this.state.set('ready');
        resolve();
      };
      worker.onerror = () => fail('Python could not start in this browser. You can still copy the code and run it on your machine.');
    });
    return this.booted;
  }

  async run(code: string, tests: { name: string; code: string }[]): Promise<RunResult> {
    await this.load();
    const worker = this.worker!;
    const id = this.nextId++;
    this.state.set('running');
    return new Promise<RunResult>((resolve, reject) => {
      const limit = setTimeout(() => {
        this.stop(); // the next run starts a fresh worker
        reject(new Error(`Stopped after ${RUN_LIMIT_MS / 1000} seconds. Is there a loop that never ends?`));
      }, RUN_LIMIT_MS);
      worker.onmessage = ({ data }) => {
        if (data.id !== id) return;
        clearTimeout(limit);
        this.state.set('ready');
        data.type === 'done' ? resolve({ results: data.results, output: data.output }) : reject(new Error(data.error));
      };
      worker.postMessage({ id, code, tests });
    });
  }

  private stop(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.booted = undefined;
    this.state.set('idle');
  }
}
