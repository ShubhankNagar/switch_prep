import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { DsaPattern } from '../core/models';
import { RecentService } from '../core/recent.service';
import { ProgressService } from '../core/progress.service';
import { SeoService, plainText } from '../core/seo.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { PageFoot } from '../shared/page-foot';
import { DoneToggle, PageState, ProgressBar, ReviseToggle } from '../shared/ui';

@Component({
  selector: 'app-dsa-pattern',
  imports: [RouterLink, MarkdownPipe, DoneToggle, ReviseToggle, ProgressBar, PageState, PageFoot],
  template: `
    <a routerLink="/dsa" class="back">← All patterns</a>
    @if (data(); as d) {
      <h1>{{ d.p.name }}</h1>
      <app-progress-bar [done]="done()" [total]="d.p.problems.length" />
      <section class="card md" [innerHTML]="d.p.intro | md"></section>
      <h2 class="section-title">Problems</h2>
      <table class="table problems">
        <thead><tr><th><span class="sr-only">Done</span></th><th>Problem</th><th>Difficulty</th><th class="hide-sm">Companies</th><th><span class="sr-only">Revise</span></th></tr></thead>
        <tbody>
          @for (p of d.p.problems; track p.id) {
            <tr [class.done]="progress.isDone(key(p.id))">
              <td><app-done-toggle [key]="key(p.id)" section="dsa" /></td>
              <td><a [routerLink]="['/dsa', d.p.id, p.id]">{{ p.title }}</a>
                @if (p.mustDo) { <span class="tag must">must-do</span> }</td>
              <td><span class="tag" [class]="'tag ' + p.difficulty.toLowerCase()">{{ p.difficulty }}</span></td>
              <td class="hide-sm muted small">{{ p.companies.slice(0, 5).join(', ') }}</td>
              <td><app-revise-toggle [key]="key(p.id)" section="dsa" /></td>
            </tr>
          }
        </tbody>
      </table>
      <app-page-foot [prev]="d.prev" [next]="d.next" />
    } @else {
      <app-page-state [loading]="res.isLoading()" backLink="/dsa" backLabel="All DSA patterns" />
    }
  `,
})
export class DsaPatternPage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  pattern = input.required<string>();
  protected res = this.content.use(this.content.dsa);
  protected key = keys.dsa;

  protected data = computed(() => {
    const all = this.res.value() ?? [];
    const i = all.findIndex(p => p.id === this.pattern());
    const link = (p?: DsaPattern) => p && { title: p.name, link: `/dsa/${p.id}` };
    return i < 0 ? undefined : { p: all[i], prev: link(all[i - 1]), next: link(all[i + 1]) };
  });
  protected done = computed(() => this.progress.countDone((this.data()?.p.problems ?? []).map(p => keys.dsa(p.id))));

  constructor() {
    inject(SeoService).describe(() => {
      const p = this.data()?.p;
      return p ? { title: `${p.name}: ${p.problems.length} interview problems with Java solutions`, description: plainText(p.intro) } : { noindex: true };
    });
    inject(RecentService).track(() => {
      const d = this.data();
      return d ? `${d.p.name} · DSA` : undefined;
    });
  }
}
