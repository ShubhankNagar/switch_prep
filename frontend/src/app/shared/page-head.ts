import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * One small drawing per area of the site, each showing what the area is about. Drawn in code so they follow the
 * section colour and the theme. Classes: `l` line, `ls` strong line, `s` soft fill, `f` full fill, `m` mid fill.
 * Every drawing sits on a 280 x 160 grid.
 */
const rect = (c: string, x: number, y: number, w: number, h: number, r = 4) =>
  `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const circle = (c: string, x: number, y: number, r: number) => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const path = (c: string, d: string) => `<path class="${c}" d="${d}"/>`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Your building now, and the one you are moving to with its lights coming on. */
function plan() {
  const panes = (x: number, y: number, cols: number, rows: number, lit: number) => range(cols * rows).map(i =>
    rect(i < lit ? 'k' : 'm', x + (i % cols) * 17, y - Math.floor(i / cols) * 19, 11, 12, 1.5)).join('');
  return path('l', 'M4 154H276') + rect('s', 34, 84, 64, 70) + panes(43, 134, 3, 3, 4)
    + rect('f', 142, 22, 92, 132) + panes(152, 134, 5, 6, 17) + rect('f', 158, 4, 60, 12, 3) + path('ls', 'M170 16v6M206 16v6')
    + path('l dash', 'M104 118H136');
}

/** A binary tree with one root-to-leaf search path. */
function dsa() {
  const at = (d: number, i: number) => ({ x: 140 + (i - (2 ** d - 1) / 2) * (256 / 2 ** d), y: 18 + d * 41 });
  const onPath = (d: number, i: number) => i === [0, 1, 2, 5][d];
  let lines = '', nodes = '';
  for (let d = 0; d < 4; d++) for (let i = 0; i < 2 ** d; i++) {
    const p = at(d, i), on = onPath(d, i);
    if (d) { const q = at(d - 1, i >> 1); lines += path(on ? 'ls' : 'l', `M${q.x} ${q.y}L${p.x} ${p.y}`); }
    nodes += circle('bg', p.x, p.y, d === 3 ? 8 : 11) + circle(on ? 'f' : 's', p.x, p.y, d === 3 ? 8 : 11);
  }
  return lines + nodes;
}

/** Client, load balancer, three services, two stores. */
function sd() {
  const svc = [14, 62, 110];
  return svc.map((y, i) => path(i === 1 ? 'ls' : 'l', `M96 80H112Q120 80 120 ${y === 62 ? 80 : y < 62 ? 72 : 88}V${y + 18}Q120 ${y + 18} 128 ${y + 18}H140`)).join('')
    + path('ls', 'M34 80H62') + path('l', 'M196 32H212Q220 32 220 40V48H234') + path('ls', 'M196 80H212Q220 80 220 72V48H234') + path('l', 'M196 128H234')
    + circle('s', 22, 80, 14) + circle('f', 22, 80, 5) + rect('f', 62, 62, 34, 36, 9)
    + svc.map((y, i) => rect(i === 1 ? 'm' : 's', 140, y, 56, 36, 9)).join('')
    + [34, 114].map((y, i) => `<g>${path(i ? 's' : 'm', `M234 ${y}v28a18 6 0 0 0 36 0v-28`)}<ellipse class="${i ? 'm' : 'f'}" cx="252" cy="${y}" rx="18" ry="6"/></g>`).join('');
}

/** Knowledge as a stack of layers. */
function core() {
  return [3, 2, 1, 0].map(i => {
    const y = 14 + i * 27;
    return path('bg', `M140 ${y}l104 32-104 32-104-32z`) + path(['f', 'm', 's', 's'][i], `M140 ${y}l104 32-104 32-104-32z`);
  }).join('');
}

/** A sentence of tokens; the last one attends to the ones before it. */
function ai() {
  const w = [34, 48, 28, 52, 36, 30];
  let x = 10;
  const mid = w.map(n => { const m = x + n / 2; x += n + 6; return m; });
  const strength = [2, 5, 1, 3.5, 1.5];
  return strength.map((s, i) => `<path class="ls" style="stroke-width:${s};opacity:${.3 + s / 8}" d="M${mid[i]} 116C${mid[i]} ${104 - (5 - i) * 20} ${mid[5]} ${104 - (5 - i) * 20} ${mid[5]} 116"/>`).join('')
    + w.map((n, i) => rect(i === 5 ? 'f' : i === 1 ? 'm' : 's', mid[i] - n / 2, 118, n, 26, 7)).join('');
}

function labs() {
  const row = (y: number, w: number, ok: boolean) => rect('m', 62, y, w, 7, 3.5) + (ok ? path('ls', `M38 ${y + 3}l4 5 8-9`) : circle('m', 43, y + 4, 3));
  return rect('s', 16, 10, 248, 140, 14) + path('l', 'M16 38H264') + [32, 46, 60].map(x => circle('m', x, 24, 4)).join('')
    + row(56, 132, true) + row(80, 96, true) + row(104, 154, true) + row(128, 70, false) + rect('f', 140, 124, 8, 14, 2);
}

/** The obvious road ends; the right one takes the turn. */
function traps() {
  return path('l dash', 'M124 80C160 80 158 36 196 36H214') + path('ls', 'M14 80H112C160 80 158 124 204 124H232')
    + circle('s', 60, 80, 11) + circle('f', 60, 80, 4) + circle('bg', 118, 80, 11) + circle('m', 118, 80, 11)
    + circle('s', 232, 36, 16) + path('l', 'M226 30l12 12M238 30l-12 12') + circle('f', 246, 124, 18) + path('kl', 'M238 124l6 6 10-11');
}

/** A spoken answer. */
export const WAVE = range(35).map(i => Math.round(8 + 104 * Math.abs(Math.sin(i * .62) * Math.sin(i * .19 + .5)) * (.55 + .45 * Math.abs(Math.cos(i * 1.7)))));
const mock = () => WAVE.map((h, i) => rect(i < 21 ? 'f' : 's', 2 + i * 8, 80 - h / 2, 4, h, 2)).join('');

function rounds() {
  return range(5).map(i => rect(i < 2 ? 'f' : i === 2 ? 'm' : 's', 10 + i * 53, 116 - i * 25, 47, 34 + i * 25, 8)).join('')
    + path('kl', 'M26 134l5 5 9-10M79 122l5 5 9-10');
}

const final = () => range(14).map(i => rect(i < 4 ? 'f' : i === 4 ? 'm' : 's', 8 + (i % 7) * 38, 42 + Math.floor(i / 7) * 40, 32, 34, 8)).join('');

/** Many topics, few in the middle. */
function focus() {
  const dots = [[92, 34], [206, 48], [190, 128], [78, 112], [58, 66], [226, 92], [136, 14], [112, 142]];
  return [70, 46, 22].map((r, i) => circle(i === 2 ? 'f' : 's', 140, 80, r)).join('') + dots.map(([x, y]) => circle('m', x, y, 4)).join('')
    + [[134, 76], [146, 78], [139, 87]].map(([x, y]) => circle('k', x, y, 3)).join('');
}

/** Memory fades; each review lifts it and slows the next fade. */
function review() {
  let line = '', x = 8;
  [.075, .036, .018, .008].forEach((k, n) => {
    const len = [40, 56, 74, 94][n];
    for (let t = 0; t <= len; t += 4) line += `${n || t ? 'L' : 'M'}${x + t} ${(146 - 126 * Math.exp(-k * t)).toFixed(1)}`;
    x += len;
  });
  return path('s', `${line}V150H8Z`) + path('ls', line) + [48, 104, 178].map(cx => circle('f', cx, 20, 6)).join('');
}

const career = () => [40, 58, 52, 78, 96, 132].map((h, i) => rect(i === 5 ? 'f' : i > 2 ? 'm' : 's', 14 + i * 43, 150 - h, 34, h, 8)).join('');

function guide() {
  return path('l', 'M20 136C90 136 60 74 122 74S172 118 206 96 214 34 256 28') + path('ls', 'M20 136C90 136 60 74 122 74')
    + circle('f', 20, 136, 8) + circle('bg', 122, 74, 11) + circle('f', 122, 74, 11) + circle('k', 122, 74, 4)
    + circle('bg', 206, 96, 8) + circle('s', 206, 96, 8) + circle('bg', 256, 28, 12) + circle('m', 256, 28, 12);
}

const ART = { plan, dsa, sd, core, ai, labs, traps, mock, rounds, final, focus, review, career, guide };
export type ArtName = keyof typeof ART;

@Component({
  selector: 'app-section-art',
  template: '',
  host: { class: 'section-art', '[innerHTML]': 'svg()' },
})
export class SectionArt {
  private sanitizer = inject(DomSanitizer);
  name = input.required<ArtName>();
  /** Safe to trust: the markup is built above from constants only. */
  protected svg = computed<SafeHtml>(() => this.sanitizer.bypassSecurityTrustHtml(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 160" fill="none" aria-hidden="true">${ART[this.name()]()}</svg>`));
}

/** The opening of a section page: title, what it is for and progress on the left, the section's drawing on the right. */
@Component({
  selector: 'app-page-head',
  imports: [SectionArt],
  template: `
    <div class="page-head-body"><ng-content /></div>
    @if (art(); as a) { <app-section-art [name]="a" /> }
    <ng-content select="[headArt]" />
  `,
  host: { class: 'page-head' },
})
export class PageHead {
  /** Leave it out when the page projects its own live picture with `headArt`. */
  art = input<ArtName>();
}
