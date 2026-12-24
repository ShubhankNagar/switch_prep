import { TestBed } from '@angular/core/testing';
import { PythonService } from './python.service';

/** Stands in for py-worker.js: ready at once, then answers each run with what it was sent. */
class FakeWorker {
  static answer = true;
  static started = 0;
  onmessage?: (e: { data: unknown }) => void;
  onerror?: () => void;
  constructor() {
    FakeWorker.started++;
    setTimeout(() => this.onmessage?.({ data: { type: 'ready' } }));
  }
  postMessage(m: { id: number; code: string; tests: { name: string }[] }) {
    if (!FakeWorker.answer) return;
    setTimeout(() => this.onmessage?.({
      data: { type: 'done', id: m.id, output: m.code, results: m.tests.map(t => ({ name: t.name, ok: true })) },
    }));
  }
  terminate() { this.onmessage = undefined; }
}

describe('PythonService', () => {
  const real = window.Worker;
  let service: PythonService;

  beforeEach(() => {
    (window as unknown as { Worker: unknown }).Worker = FakeWorker;
    FakeWorker.answer = true;
    FakeWorker.started = 0;
    service = TestBed.inject(PythonService);
  });
  afterEach(() => { window.Worker = real; });

  it('sends the code and tests to the worker and returns its results', async () => {
    const r = await service.run('x = 1', [{ name: 'a', code: 'assert x == 1' }]);
    expect(r).toEqual({ output: 'x = 1', results: [{ name: 'a', ok: true }] });
    expect(service.state()).toBe('ready');
  });

  it('stops code that never ends, and the next run starts a fresh worker', async () => {
    jasmine.clock().install();
    try {
      FakeWorker.answer = false;
      const run = service.run('while True: pass', []);
      const failed = expectAsync(run).toBeRejectedWithError(/Stopped after 10 seconds/);
      jasmine.clock().tick(1);
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      jasmine.clock().tick(10_001);
      await failed;
    } finally { jasmine.clock().uninstall(); }
    FakeWorker.answer = true;
    expect((await service.run('y', [])).output).toBe('y');
    expect(FakeWorker.started).toBe(2);
  });
});
