import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { keys } from '../core/catalog.service';
import { ContentService } from '../core/content.service';
import { PayChart } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { MarkdownPipe } from '../shared/markdown.pipe';
import { DoneToggle, PageState } from '../shared/ui';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-ai-career',
  imports: [RouterLink, MarkdownPipe, DoneToggle, PageState, PageHead],
  template: `
    <app-page-head art="career">
      <h1>AI jobs in 2027</h1>
      @if (career(); as c) {
        <p class="muted">What companies ask for, what they pay, and what to build so that they call you. Checked {{ c.updated }}.</p>
      }
    </app-page-head>
    @if (career(); as c) {
      <div class="banner"><span>{{ c.caveat }}</span></div>

      <div class="fact-row">
        @for (h of c.headlines; track h.label) {
          <div class="fact"><b>{{ h.value }}</b><span>{{ h.label }}</span><a class="src" [href]="url(h.src)" target="_blank" rel="noopener">Source</a></div>
        }
      </div>

      <section class="card">
        <h2>Skills in job ads, and when you learn them</h2>
        <div class="bars" role="table" aria-label="Share of AI engineering ads that ask for each skill">
          @for (s of c.skills; track s.name) {
            <div class="bar-row" role="row">
              <span role="cell">{{ s.name }}</span>
              <span class="bar-track" aria-hidden="true"><span class="bar-fill" [style.width.%]="s.pct"></span></span>
              <span class="num" role="cell">{{ s.pct }}%</span>
              <span class="muted small" role="cell">week {{ s.week }}</span>
            </div>
          }
        </div>
        <p class="muted small">{{ c.skillsNote }}</p>
        <h3>What goes with higher pay</h3>
        <ul class="md">@for (p of c.premiums; track $index) { <li [innerHTML]="p | md"></li> }</ul>
      </section>

      <section class="card">
        <h2>Six jobs behind one title</h2>
        <div class="role-list">
          @for (r of c.roles; track r.title) {
            <article>
              <h3>{{ r.title }} <span class="tag" [class.must]="$index < 2">{{ r.fit }}</span></h3>
              <p>{{ r.what }}</p>
              <p class="muted small">{{ r.needs.join(' · ') }}</p>
              <p class="small"><b>You:</b> {{ r.you }}</p>
              <p class="muted small">{{ r.pay }}</p>
            </article>
          }
        </div>
        <p class="muted small">{{ c.rolesNote }}</p>
      </section>

      <div class="grid two pay">
        @for (p of [c.payIndia, c.payUs]; track p.title) {
          <section class="card">
            <h2>{{ p.title }}</h2>
            <div class="bars" role="table" [attr.aria-label]="p.title">
              @for (b of p.bands; track b.name) {
                <div class="bar-row pay-row" role="row">
                  <span role="cell">{{ b.name }}</span>
                  <span class="bar-track" aria-hidden="true">
                    <span class="bar-fill" [style.margin-left.%]="b.low === b.high ? 0 : pct(p, b.low)"
                          [style.width.%]="b.low === b.high ? pct(p, b.high) : pct(p, b.high - b.low)"></span></span>
                  <span class="num" role="cell">{{ b.low === b.high ? b.low : b.low + ' to ' + b.high }}</span>
                </div>
              }
            </div>
            <p class="muted small">{{ p.note }} <a [href]="url(p.src)" target="_blank" rel="noopener">Source</a></p>
          </section>
        }
      </div>

      <h2 class="section-title">Three projects that get you interviews</h2>
      <p class="muted">Three finished projects with numbers beat ten demos. You build them during the sprint. Fill the blanks in the resume line
        with what you measured.</p>
      @for (p of c.projects; track p.id) {
        <section class="card project">
          <div class="card-head">
            <h3>{{ p.title }} <span class="muted small">· {{ p.weeks }}</span></h3>
            <app-done-toggle [key]="projectKey(p.id)" section="ai" label="Mark built" doneLabel="Built" />
          </div>
          <p>{{ p.pitch }}</p>
          <ul>@for (a of p.accept; track a) { <li>{{ a }}</li> }</ul>
          <div class="takeaways"><h3>Resume line</h3>{{ p.resume }}</div>
          <a [routerLink]="['/ai', p.id]">Step-by-step brief</a>
        </section>
      }

      <section class="card">
        <h2>Twelve mistakes that cost people the switch</h2>
        <div class="mistakes">
          @for (m of c.mistakes; track m.title) {
            <div><h3>{{ m.title }}</h3><p class="muted small">{{ m.why }}</p><p class="small"><b>Instead:</b> {{ m.instead }}</p></div>
          }
        </div>
      </section>

      <section class="card">
        <h2>Real openings to learn the language from</h2>
        <div class="table-wrap">
          <table class="table plain">
            <thead><tr><th>Role</th><th>Company</th><th>City</th><th>Posted</th></tr></thead>
            <tbody>
              @for (j of c.jobs; track j.url) {
                <tr><td><a [href]="j.url" target="_blank" rel="noopener">{{ j.title }}</a></td><td>{{ j.company }}</td><td>{{ j.city }}</td><td class="nowrap">{{ j.posted }}</td></tr>
              }
            </tbody>
          </table>
        </div>
        <p class="muted small">{{ c.jobsNote }}</p>
      </section>

      <section class="card">
        <h2>Next</h2>
        <div class="row wrap">
          <a class="btn primary" routerLink="/ai-sprint">Open the 8-week sprint</a>
          <a class="btn" routerLink="/rounds">How the interviews are scored</a>
          <a class="btn" routerLink="/guide/ai-switch">Resume, messages and pay</a>
        </div>
      </section>

      <details class="card">
        <summary>Where the numbers come from</summary>
        <ul class="resources">
          @for (s of c.sources; track s.id) {
            <li><a [href]="s.url" target="_blank" rel="noopener">{{ s.title }}</a> <span class="muted small">· {{ s.note }}</span></li>
          }
        </ul>
      </details>
    } @else {
      <app-page-state [loading]="res.isLoading()" backLink="/ai" backLabel="AI engineer course" />
    }
  `,
})
export class AiCareerPage {
  protected progress = inject(ProgressService);
  private content = inject(ContentService);
  protected res = this.content.use(this.content.aiCareer);
  protected career = computed(() => this.res.value());
  protected projectKey = keys.aiProject;
  url(id: string) { return this.career()?.sources.find(s => s.id === id)?.url ?? ''; }
  /** Position on a bar whose full width is a little more than the highest value. */
  pct(chart: PayChart, value: number) { return (value / (Math.max(...chart.bands.map(b => b.high)) * 1.05)) * 100; }
}
