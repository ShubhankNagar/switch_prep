import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { CoreOutline } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { TrackService } from '../core/track.service';
import { ProgressBar } from '../shared/ui';
import { PageHead } from '../shared/page-head';

const SENIOR_FROM = 12;
const AI_FROM = 30;

@Component({
  selector: 'app-core',
  imports: [RouterLink, ProgressBar, PageHead],
  template: `
    <app-page-head art="core">
      <h1>Core subjects</h1>
      <p class="muted">Study notes + the interview questions actually asked for each subject. Product companies grill
        2-YOE backend candidates hardest on Core Java, Spring Boot, SQL and your project; CS fundamentals (OS, CN, DBMS)
        show up in OAs and the first technical round.</p>
    </app-page-head>
    @for (g of groups(); track g.title) {
      @if (g.items.length) {
        <h2 class="section-title">{{ g.title }}</h2>
        <p class="muted small">{{ g.note }}</p>
        <div class="grid three">
          @for (s of g.items; track s.id) {
            <a class="card stat-card" [routerLink]="['/core', s.id]">
              <div class="stat-top"><h3>{{ s.name }}</h3></div>
              <p class="muted small">{{ s.description }}</p>
              <app-progress-bar [done]="done(s)" [total]="s.notes.length + s.qa.length" />
              <p class="muted small">{{ s.notes.length }} chapters · {{ s.qa.length }} questions</p>
            </a>
          }
        </div>
      }
    }
  `,
})
export class CorePage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  private track = inject(TrackService);
  private outline = this.content.use(this.content.outline);
  protected subjects = computed(() => this.outline.value()?.core ?? []);
  /** Subjects 12 to 29 are the senior 2027 additions (production debugging, performance, ...), 30+ the AI ones. */
  protected groups = computed(() => {
    const ai = { title: 'AI engineer interviews', note: 'The question bank for AI engineer loops, from tokens to AI system design.',
      items: this.subjects().filter(s => s.order >= AI_FROM) };
    const rest = [
    { title: 'Your stack and fundamentals', note: 'The resume deep-dive round probes these for 45-60 minutes.',
      items: this.subjects().filter(s => s.order < SENIOR_FROM) },
    { title: 'Senior signals (2027)', note: 'What separates a senior answer: debugging live systems, performance, '
      + 'concurrency, testing and review, cloud, security, working with AI tools, and leading without authority.',
      items: this.subjects().filter(s => s.order >= SENIOR_FROM && s.order < AI_FROM) },
    ];
    return this.track.isAi() ? [ai, ...rest] : [...rest, ai];
  });
  done(s: CoreOutline) {
    return this.progress.countDone([...s.notes.map(n => keys.note(s.id, n.id)), ...s.qa.map(keys.qa)]);
  }
}
