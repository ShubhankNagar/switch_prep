import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { sectionOfKey } from '../core/catalog.service';
import { Section } from '../core/models';
import { ProgressService } from '../core/progress.service';
import { Icon } from './icon';
import { MarkdownPipe } from './markdown.pipe';
import { DoneToggle, LinkPipe } from './ui';

/** A task as today's list shows it, from either plan. */
export interface TaskRow {
  key: string; type: string; title: string; minutes: number; link?: string; url?: string; detail?: string; section?: Section;
}

const TYPE_LABELS: Record<string, string> = {
  dsa: 'DSA', core: 'Core', sd: 'Design', ai: 'AI', mock: 'Mock', revise: 'Revise', career: 'Career', trap: 'Trap', round: 'Round',
  learn: 'Learn', lab: 'Lab', watch: 'Watch', recall: 'Answer', build: 'Build', gate: 'Gate',
};

/** A day's tasks with their done boxes. Used by the dashboard and the sprint page. */
@Component({
  selector: 'app-task-list',
  imports: [RouterLink, DoneToggle, LinkPipe, Icon, MarkdownPipe],
  template: `
    <ul class="tasks">
      @for (t of tasks(); track t.key) {
        <li [attr.data-tone]="t.type" [class.done]="progress.isDone(t.key)">
          <app-done-toggle [key]="t.key" [section]="t.section ?? section(t.key)" />
          <div class="task-body">
            <span class="task-type">{{ label(t.type) }}</span>
            <span class="task-title">
              @if (t.link) { <a [routerLink]="t.link | link">{{ t.title }}</a> }
              @else if (t.url) { <a [href]="t.url" target="_blank" rel="noopener">{{ t.title }} <app-icon name="external" class="ext" /></a> }
              @else { <strong>{{ t.title }}</strong> }
              @if (details() && t.detail) { <span class="muted small md task-detail" [innerHTML]="t.detail | md"></span> }
            </span>
            <span class="task-min">{{ t.minutes }} min</span>
          </div>
        </li>
      }
    </ul>
  `,
})
export class TaskList {
  protected progress = inject(ProgressService);
  tasks = input.required<TaskRow[]>();
  details = input(false);
  protected section = sectionOfKey;
  protected label(type: string) { return TYPE_LABELS[type] ?? type; }
}
