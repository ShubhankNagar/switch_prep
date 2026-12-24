import { inject } from '@angular/core';
import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { ContentService, Dataset } from './core/content.service';

/** Every page with study material becomes an HTML file; `list` turns a dataset into the addresses under a route. */
const pages = <T>(path: string, pick: (c: ContentService) => Dataset<T>, list: (data: T) => Record<string, string>[]): ServerRoute => ({
  path, renderMode: RenderMode.Prerender, fallback: PrerenderFallback.None,
  getPrerenderParams: async () => list((await pick(inject(ContentService)).load())!),
});
/** Personal pages are drawn in the browser. scripts/postbuild.mjs gives each its own copy of the empty shell. */
const personal = (path: string): ServerRoute => ({ path, renderMode: RenderMode.Client });

export const serverRoutes: ServerRoute[] = [
  personal('dashboard'), personal('habits'), personal('revision'), personal('account'), personal('plan/:day'), personal('ai-sprint/:day'),
  pages('dsa/:pattern', c => c.dsa, ps => ps.map(p => ({ pattern: p.id }))),
  pages('dsa/:pattern/:problem', c => c.dsa, ps => ps.flatMap(p => p.problems.map(q => ({ pattern: p.id, problem: q.id })))),
  pages('system-design/:group/:topic', c => c.outline, o => o.sd.flatMap(g => g.topics.map(t => ({ group: g.id, topic: t.id })))),
  pages('core/:subject', c => c.outline, o => o.core.map(s => ({ subject: s.id }))),
  pages('core/:subject/:view', c => c.outline, o => o.core.flatMap(s => [...s.notes.map(n => n.slug), 'questions'].map(view => ({ subject: s.id, view })))),
  pages('final-round/:day', c => c.finalRound, ds => ds.map(d => ({ day: String(d.day) }))),
  pages('ai/:module', c => c.outline, o => o.ai.map(m => ({ module: m.id }))),
  pages('ai/:module/:lesson', c => c.outline, o => o.ai.flatMap(m => m.lessons.map(l => ({ module: m.id, lesson: l.id })))),
  pages('labs/:id', c => c.labs, ls => ls.map(l => ({ id: l.id }))),
  pages('traps/:id', c => c.traps, ts => ts.map(t => ({ id: t.id }))),
  pages('rounds/:id', c => c.rounds, f => f.rounds.map(r => ({ id: r.id }))),
  pages('guide/:section', c => c.guide, g => g.sections.map(s => ({ section: s.id }))),
  { path: '**', renderMode: RenderMode.Prerender },
];
