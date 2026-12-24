import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { Trap } from '../core/models';
import { RecentService } from '../core/recent.service';
import { SeoService, plainText } from '../core/seo.service';
import { PageFoot } from '../shared/page-foot';
import { PageState } from '../shared/ui';
import { TRAP_AREAS, TrapCard } from '../shared/trap-card';

@Component({
  selector: 'app-trap',
  imports: [RouterLink, TrapCard, PageState, PageFoot],
  template: `
    <a routerLink="/traps" class="back">← All traps</a>
    @if (data(); as d) {
      <app-trap-card [trap]="d.t" [page]="true" />
      <app-page-foot [prev]="d.prev" [next]="d.next" />
    } @else {
      <app-page-state [loading]="res.isLoading()" backLink="/traps" backLabel="All traps" />
    }
  `,
})
export class TrapPage {
  private content = inject(ContentService);
  id = input.required<string>();
  protected res = this.content.use(this.content.traps);
  protected data = computed(() => {
    const all = this.res.value() ?? [];
    const i = all.findIndex(t => t.id === this.id());
    if (i < 0) return undefined;
    // prev/next within the same area keeps practice focused
    const same = all.filter(t => t.area === all[i].area);
    const j = same.findIndex(t => t.id === this.id());
    const link = (t?: Trap) => t && { title: t.title, link: `/traps/${t.id}` };
    return { t: all[i], prev: link(same[j - 1]), next: link(same[j + 1]) };
  });

  constructor() {
    inject(SeoService).describe(() => {
      const t = this.data()?.t;
      return t ? { title: `${t.title}: ${TRAP_AREAS[t.area] ?? ''} interview trap`, description: plainText(t.prompt) } : { noindex: true };
    });
    inject(RecentService).track(() => {
      const d = this.data();
      return d ? `Trap: ${d.t.title}` : undefined;
    });
  }
}
