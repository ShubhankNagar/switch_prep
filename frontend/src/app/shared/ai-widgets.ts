import { Component, computed, input, model, signal } from '@angular/core';
import { AiWidgetId } from '../core/models';

/** Small interactive models for the AI sprint lessons: move a value, see what it does. Pure maths, exported for tests. */

export function softmax(logits: number[], temperature: number): number[] {
  const scaled = logits.map(l => l / temperature);
  const top = Math.max(...scaled);
  const exp = scaled.map(s => Math.exp(s - top));
  const sum = exp.reduce((a, b) => a + b, 0);
  return exp.map(e => e / sum);
}

/** Keeps the smallest set of tokens that adds up to p and rescales it. `probs` must be sorted, highest first. */
export function topP(probs: number[], p: number): number[] {
  let sum = 0;
  const kept = probs.map(x => {
    const keep = sum < p - 1e-9;
    sum += x;
    return keep ? x : 0;
  });
  const total = kept.reduce((a, b) => a + b, 0);
  return kept.map(x => x / total);
}

/** 95% Wilson interval for a pass rate, as shares from 0 to 1. */
export function wilson(rate: number, n: number): [number, number] {
  const z = 1.96, d = 1 + (z * z) / n;
  const mid = (rate + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((rate * (1 - rate)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

export const kvBytesPerToken = (layers: number, kvHeads: number, headSize: number, bytes: number) => 2 * layers * kvHeads * headSize * bytes;

export function chunkWords(words: string[], size: number, overlap: number): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  for (let from = 0; ; from += size - overlap) {
    const to = Math.min(words.length, from + size);
    out.push({ from, to });
    if (to >= words.length) return out;
  }
}

const usd = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 4 : n < 100 ? 2 : 0 });

@Component({
  selector: 'app-slider',
  template: `
    <label class="ctl"><span>{{ label() }} <b class="num">{{ shown() }}</b></span>
      <input type="range" [min]="min()" [max]="max()" [step]="step()" [value]="value()" (input)="value.set(+$any($event.target).value)" /></label>`,
})
export class Slider {
  label = input.required<string>();
  value = model.required<number>();
  min = input(0);
  max = input(100);
  step = input(1);
  unit = input('');
  shown = computed(() => this.value().toLocaleString('en-US') + this.unit());
}

@Component({
  selector: 'app-w-sampling',
  imports: [Slider],
  template: `
    <h2>Pick the next token</h2>
    <p class="muted">The model has read <b>"Refunds are paid within"</b> and scored seven continuations.</p>
    <div class="ctls">
      <app-slider label="Temperature" [(value)]="temp" [min]="0.1" [max]="2" [step]="0.1" />
      <app-slider label="Top-p" [(value)]="p" [min]="0.1" [max]="1" [step]="0.05" />
    </div>
    <div class="bars">
      @for (t of tokens; track t; let i = $index) {
        <div class="bar-row" [class.off]="!probs()[i]"><span class="mono">{{ t }}</span>
          <span class="bar-track"><span class="bar-fill" [style.width.%]="probs()[i] * 100"></span></span>
          <span class="num">{{ probs()[i] ? (probs()[i] * 100).toFixed(1) + '%' : 'cut' }}</span></div>
      }
    </div>
    <div class="row wrap"><button class="btn small" (click)="draw()">Pick ten times</button>
      @if (drawn().length) { <span class="mono small" aria-live="polite">{{ drawn().join(' · ') }}</span> }</div>
    <p class="small"><b>Notice:</b> no setting makes the answer true. It only changes how often you see the likely one.</p>
  `,
})
export class SamplingWidget {
  protected tokens = ['14', '5', '30', 'two', 'a', '24', 'forty'];
  private logits = [4.2, 3.6, 3.1, 2.3, 1.7, 1.2, 0.1];
  protected temp = signal(1);
  protected p = signal(1);
  protected probs = computed(() => topP(softmax(this.logits, this.temp()), this.p()));
  protected drawn = signal<string[]>([]);
  draw() {
    this.drawn.set(Array.from({ length: 10 }, () => {
      let r = Math.random();
      return this.tokens[this.probs().findIndex(x => (r -= x) < 0)] ?? this.tokens[0];
    }));
  }
}

@Component({
  selector: 'app-w-cost',
  imports: [Slider],
  template: `
    <h2>What would it cost?</h2>
    <div class="ctls">
      <app-slider label="Requests a day" [(value)]="requests" [min]="1000" [max]="200000" [step]="1000" />
      <app-slider label="Input tokens" [(value)]="tokensIn" [min]="200" [max]="20000" [step]="200" />
      <app-slider label="Output tokens" [(value)]="tokensOut" [min]="50" [max]="3000" [step]="50" />
    </div>
    <p class="big-number">{{ usd(month(plain())) }} <span class="muted small">a month · {{ usd(plain()) }} a request</span></p>
    <h3>Pull one lever</h3>
    <div class="bars">
      @for (l of levers(); track l.name) {
        <div class="bar-row"><span>{{ l.name }}</span>
          <span class="bar-track"><span class="bar-fill" [style.width.%]="(l.cost / plain()) * 100"></span></span>
          <span class="num">−{{ (100 - (l.cost / plain()) * 100).toFixed(0) }}%</span></div>
      }
    </div>
    <p class="small"><b>Best lever here:</b> {{ best().name.toLowerCase() }}. What it risks: {{ best().risk }}</p>
    <p class="muted small">Large model at $4 per million input tokens and $20 output, small model at $0.10 and $0.50 (Claude Opus 5.6 and Haiku 5.5,
      December 2026). Cached input counted at a tenth of the price; writing the cache costs a little extra and is left out.</p>
  `,
})
export class CostWidget {
  protected requests = signal(10000);
  protected tokensIn = signal(4000);
  protected tokensOut = signal(400);
  protected usd = usd;
  private price = (inTok: number, outTok: number, pIn = 4, pOut = 20) => (inTok * pIn + outTok * pOut) / 1e6;
  protected plain = computed(() => this.price(this.tokensIn(), this.tokensOut()));
  protected month = (perRequest: number) => perRequest * this.requests() * 30;
  protected levers = computed(() => {
    const i = this.tokensIn(), o = this.tokensOut();
    return [
      { name: 'Send half the input', cost: this.price(i / 2, o), risk: 'the passage with the answer may be the one you cut. Check recall.' },
      { name: 'Cache 80% of the input', cost: this.price(i * 0.2 + i * 0.8 * 0.1, o), risk: 'almost nothing, but the start of every prompt must stay identical.' },
      { name: 'Halve the answer', cost: this.price(i, o / 2), risk: 'missing detail. Ask for structure, not only for "short".' },
      { name: 'Send 70% to a small model', cost: 0.3 * this.price(i, o) + 0.7 * this.price(i, o, 0.1, 0.5), risk: 'worse answers on hard cases. Run your evals on both routes.' },
    ];
  });
  protected best = computed(() => this.levers().reduce((a, b) => (b.cost < a.cost ? b : a)));
}

const POLICY = ('Notice periods. Employees. The notice period is 60 days for permanent staff and starts on the day the letter is accepted. '
  + 'Managers may shorten it in writing. Contractors. Contracts end on the date in the agreement. If either side ends one early, '
  + 'the period is 14 days. Unused leave is not paid out. Interns. Interns may leave at any time.').split(' ');
const HEADING = POLICY.indexOf('Contractors.');
const ANSWER = POLICY.indexOf('14');

@Component({
  selector: 'app-w-chunk',
  imports: [Slider],
  template: `
    <h2>Cut the document</h2>
    <p class="muted">Question: <b>"What notice do contractors get?"</b> A useful chunk holds both the heading and the number.</p>
    <div class="ctls">
      <app-slider label="Chunk size" [(value)]="size" [min]="8" [max]="60" unit=" words" />
      <app-slider label="Overlap" [(value)]="overlapPct" [min]="0" [max]="50" [step]="10" unit="%" />
    </div>
    <div class="chunks">
      @for (c of chunks(); track c.from) {
        <p [class.hit]="c.good" [class.half]="c.hasAnswer && !c.good">@for (w of c.words; track $index) {<span [class.key]="w.key">{{ w.text }}</span>{{ ' ' }}}</p>
      }
    </div>
    <p class="small" aria-live="polite">{{ verdict() }}</p>
  `,
})
export class ChunkWidget {
  protected size = signal(16);
  protected overlapPct = signal(0);
  protected chunks = computed(() => {
    const overlap = Math.min(this.size() - 1, Math.round((this.size() * this.overlapPct()) / 100));
    return chunkWords(POLICY, this.size(), overlap).map(c => {
      const has = (i: number) => i >= c.from && i < c.to;
      return { from: c.from, hasAnswer: has(ANSWER), good: has(ANSWER) && has(HEADING),
        words: POLICY.slice(c.from, c.to).map((text, i) => ({ text, key: [HEADING, ANSWER, ANSWER + 1].includes(c.from + i) })) };
    });
  });
  protected verdict = computed(() => {
    const good = this.chunks().find(c => c.good);
    if (!good) return 'The number has lost its heading: "the period is 14 days", but for whom? Search may miss it, and the model may guess.';
    const share = Math.round((good.words.length / POLICY.length) * 100);
    return share > 70 ? `Found, but the chunk is ${share}% of the document. Its vector is a blur of three topics, and you pay for all of it.`
      : 'One chunk answers the question on its own. Splitting on headings would get you here without tuning any number.';
  });
}

const STAGES = ['Not in the documents', 'Lost in parsing or chunking', 'Not retrieved', 'Retrieved, but cut before the prompt', 'In the prompt, model got it wrong'];
const CASES = [
  { say: 'The bot says the laptop budget is ₹80,000. The policy PDF says ₹95,000.', facts: ['The PDF has a table of budgets', 'In the stored chunks, the numbers stand in one chunk and the row names in another', 'Recall@50 for this question: 0'], stage: 1,
    why: 'The sentence was damaged before search ever ran. Keep tables whole with their header row, then embed again.' },
  { say: 'A user asks for part KX-2207B and gets KX-2270.', facts: ['The chunk for KX-2207B is stored correctly', 'It isn\'t in the top 50', 'Search uses embeddings only'], stage: 2,
    why: 'Embeddings blur codes. Add keyword search and fuse both lists.' },
  { say: 'The bot says it can\'t find the remote work rule.', facts: ['The right chunk exists', 'It is at rank 31', 'The top 5 go into the prompt'], stage: 3,
    why: 'Search found it and the cut-off dropped it. A reranker over the top 50 is made for this.' },
  { say: 'The bot answers "14 days" for employees. The right answer is 60.', facts: ['The passage with both rules is in the prompt', 'It is passage 2 of 5', 'The answer cites passage 2'], stage: 4,
    why: 'Retrieval did its job. Now the prompt, the passage headings or the model are worth your time.' },
  { say: 'The bot invents a parental leave rule for a country you don\'t cover.', facts: ['No document mentions that country', 'The top passages are about other countries', 'The prompt never says what to do when nothing fits'], stage: 0,
    why: 'There was nothing to find. The fix is a clear refusal, tested with questions that can\'t be answered.' },
];

@Component({
  selector: 'app-w-ragdebug',
  template: `
    <h2>Which stage failed?</h2>
    <p class="muted small">Case {{ at() + 1 }} of {{ cases.length }} · {{ right() }} right so far</p>
    <p><b>{{ c().say }}</b></p>
    <ul>@for (f of c().facts; track f) { <li>{{ f }}</li> }</ul>
    <div class="options">
      @for (s of stages; track s; let i = $index) {
        <button type="button" class="option" [disabled]="picked() !== null" [class.right]="picked() !== null && i === c().stage"
                [class.bad]="picked() === i && i !== c().stage" (click)="pick(i)"><span class="letter">{{ i + 1 }}</span> {{ s }}</button>
      }
    </div>
    @if (picked() !== null) {
      <div class="explain" aria-live="polite">{{ c().why }}</div>
      <div class="row"><button class="btn small" (click)="next()">{{ at() + 1 < cases.length ? 'Next case' : 'Start again' }}</button></div>
    }
  `,
})
export class RagDebugWidget {
  protected stages = STAGES;
  protected cases = CASES;
  protected at = signal(0);
  protected right = signal(0);
  protected picked = signal<number | null>(null);
  protected c = computed(() => CASES[this.at()]);
  pick(i: number) {
    this.picked.set(i);
    if (i === this.c().stage) this.right.update(n => n + 1);
  }
  next() {
    if (this.at() + 1 === CASES.length) this.right.set(0);
    this.at.update(i => (i + 1) % CASES.length);
    this.picked.set(null);
  }
}

@Component({
  selector: 'app-w-ci',
  imports: [Slider],
  template: `
    <h2>How sure is that score?</h2>
    <div class="ctls">
      <app-slider label="Test cases" [(value)]="n" [min]="10" [max]="2000" [step]="10" />
      <app-slider label="Pass rate" [(value)]="rate" [min]="50" [max]="99" unit="%" />
    </div>
    <div class="ci-scale" role="img" [attr.aria-label]="'True rate plausibly ' + low() + ' to ' + high() + ' percent'">
      <span class="ci-range" [style.left.%]="(ci()[0] - 0.4) / 0.6 * 100" [style.width.%]="(ci()[1] - ci()[0]) / 0.6 * 100"></span>
      <span class="ci-point" [style.left.%]="(rate() / 100 - 0.4) / 0.6 * 100"></span>
    </div>
    <div class="ci-ticks num"><span>40%</span><span>60%</span><span>80%</span><span>100%</span></div>
    <p>The true rate is plausibly between <b class="num">{{ low() }}%</b> and <b class="num">{{ high() }}%</b>.</p>
    <p class="small">Compared with another version on its own {{ n().toLocaleString('en-US') }} cases, you'd reliably notice a change of about
      <b class="num">{{ detectable() }} points</b>. Running both versions on the same cases needs fewer.</p>
  `,
})
export class CiWidget {
  protected n = signal(100);
  protected rate = signal(80);
  protected ci = computed(() => wilson(this.rate() / 100, this.n()));
  protected low = computed(() => Math.round(this.ci()[0] * 100));
  protected high = computed(() => Math.round(this.ci()[1] * 100));
  /** Two independent samples, 95% confidence, 80% power. */
  protected detectable = computed(() => {
    const p = this.rate() / 100;
    return Math.max(1, Math.round(2.8 * Math.sqrt((2 * p * (1 - p)) / this.n()) * 100));
  });
}

@Component({
  selector: 'app-w-reliability',
  imports: [Slider],
  template: `
    <h2>Will the whole task succeed?</h2>
    <div class="ctls">
      <app-slider label="Each step works" [(value)]="p" [min]="80" [max]="99.5" [step]="0.5" unit="%" />
      <app-slider label="Steps" [(value)]="steps" [min]="1" [max]="50" />
      <app-slider label="Failures caught and fixed" [(value)]="caught" [min]="0" [max]="95" [step]="5" unit="%" />
    </div>
    <p class="big-number">{{ (success(steps()) * 100).toFixed(0) }}% <span class="muted small">of tasks finish</span></p>
    <svg class="curve" viewBox="0 0 300 90" role="img" aria-label="Success rate falls as the number of steps grows">
      <line x1="0" x2="300" y1="89" y2="89" class="axis" /><polyline [attr.points]="points()" />
      <circle [attr.cx]="steps() * 6" [attr.cy]="y(steps())" r="4" />
    </svg>
    <div class="ci-ticks num"><span>0 steps</span><span>25</span><span>50 steps</span></div>
    <p class="small"><b>Try:</b> 20 steps at 95%, then catch 80% of the failures. A check after each step does more than a slightly better model.</p>
  `,
})
export class ReliabilityWidget {
  protected p = signal(95);
  protected steps = signal(20);
  protected caught = signal(0);
  protected success = (n: number) => {
    const p = this.p() / 100;
    return Math.pow(p + (1 - p) * (this.caught() / 100), n);
  };
  protected y = (n: number) => 88 - this.success(n) * 84;
  protected points = computed(() => Array.from({ length: 51 }, (_, n) => `${n * 6},${this.y(n).toFixed(1)}`).join(' '));
}

@Component({
  selector: 'app-w-kv',
  imports: [Slider],
  template: `
    <h2>How many users fit on the GPU?</h2>
    <div class="area-chips">
      @for (m of models; track m.name) {
        <button class="chip" [class.active]="model() === m" [attr.aria-pressed]="model() === m" (click)="model.set(m)">{{ m.name }}</button>
      }
    </div>
    <div class="ctls">
      <app-slider label="Tokens per user" [(value)]="tokens" [min]="1000" [max]="128000" [step]="1000" />
      <app-slider label="Free GPU memory" [(value)]="free" [min]="8" [max]="160" [step]="8" unit=" GiB" />
      <app-slider label="Bits per number" [(value)]="bits" [min]="8" [max]="16" [step]="8" />
    </div>
    <p class="mono small">2 × {{ model().layers }} layers × {{ model().kv }} KV heads × {{ model().head }} × {{ bits() / 8 }} bytes = {{ perToken() / 1024 }} KiB a token</p>
    <p class="big-number">{{ users() }} <span class="muted small">{{ users() === 1 ? 'user fits' : 'users fit' }}, at {{ perUser().toFixed(1) }} GiB each</span></p>
    <p class="small"><b>Notice:</b> doubling the context halves the users. "Free" means what is left after the model's own weights.</p>
  `,
})
export class KvWidget {
  protected models = [
    { name: 'Llama 3 8B', layers: 32, kv: 8, head: 128 },
    { name: 'Llama 3 70B', layers: 80, kv: 8, head: 128 },
    { name: '70B without shared heads', layers: 80, kv: 64, head: 128 },
  ];
  protected model = signal(this.models[1]);
  protected tokens = signal(8000);
  protected free = signal(40);
  protected bits = signal(16);
  protected perToken = computed(() => kvBytesPerToken(this.model().layers, this.model().kv, this.model().head, this.bits() / 8));
  protected perUser = computed(() => (this.perToken() * this.tokens()) / 1024 ** 3);
  protected users = computed(() => Math.floor(this.free() / this.perUser()));
}

@Component({
  selector: 'app-ai-widget',
  imports: [SamplingWidget, CostWidget, ChunkWidget, RagDebugWidget, CiWidget, ReliabilityWidget, KvWidget],
  template: `
    <section class="card widget">
      @switch (id()) {
        @case ('sampling') { <app-w-sampling /> }
        @case ('cost') { <app-w-cost /> }
        @case ('chunk') { <app-w-chunk /> }
        @case ('ragdebug') { <app-w-ragdebug /> }
        @case ('ci') { <app-w-ci /> }
        @case ('reliability') { <app-w-reliability /> }
        @case ('kv') { <app-w-kv /> }
      }
    </section>
  `,
})
export class AiWidget {
  id = input.required<AiWidgetId>();
}
