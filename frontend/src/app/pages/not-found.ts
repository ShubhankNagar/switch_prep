import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { SearchService } from '../shared/search';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  template: `
    <div class="missing">
      <div class="missing-floor" aria-hidden="true"><i class="day-pane lit"></i><i class="day-pane lit"></i><i class="day-pane"></i><i class="day-pane lit"></i></div>
      <h1>Nobody works in this room</h1>
      <p class="muted">This page does not exist. The address may have changed or been mistyped. Your progress is not affected.</p>
      <div class="row wrap">
        <button class="btn primary" (click)="search.open.set(true)"><app-icon name="search" />Search the site</button>
        <a class="btn" routerLink="/dsa">DSA</a><a class="btn" routerLink="/system-design">System design</a><a class="btn" routerLink="/core">Core subjects</a>
      </div>
    </div>
  `,
})
export class NotFoundPage {
  protected search = inject(SearchService);
}
