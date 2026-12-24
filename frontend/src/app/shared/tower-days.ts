import { CatalogEntry, Plan, SprintDay } from '../core/models';
import { keys } from '../core/catalog.service';
import { requiredTasks } from '../core/track.service';

/** One day of a plan as the tower draws it: a window, on the floor of its week. */
export interface TowerDay {
  day: number;
  title: string;
  link: string;
  /** Counted from 1 at the bottom. */
  floor: number;
  /** Mock interviews and gate days have an awning. */
  mock: boolean;
  /** Share of the day that is done, 0 to 1. The window is lit at 1. */
  done: number;
}

type CountDone = (keys: string[]) => number;
const share = (list: string[], count: CountDone) => (list.length ? count(list) / list.length : 0);

const STUDY_DAYS = 60;
const FINAL_DAYS = 14;

/** The Java plan: nine floors of study and the two floors of the final round on top. */
export function javaDays(plan: Plan | undefined, catalog: CatalogEntry[] | undefined, count: CountDone): TowerDay[] {
  if (!plan) return [];
  return [
    ...plan.days.map(d => ({ day: d.day, title: d.title, link: `/plan/${d.day}`, floor: d.week, mock: d.tasks.some(t => t.type === 'mock'),
      done: share(d.tasks.filter(t => t.type !== 'ai').map(t => keys.plan(d.day, t.id)), count) })),
    ...Array.from({ length: FINAL_DAYS }, (_, i) => {
      const link = `/final-round/${i + 1}`;
      const items = (catalog ?? []).filter(e => e.section === 'final' && e.link.split('?')[0] === link).map(e => e.key);
      return { day: STUDY_DAYS + 1 + i, title: `Final round, day ${i + 1}`, link, floor: 10 + Math.floor(i / 7), mock: false, done: share(items, count) };
    }),
  ];
}

export function sprintDays(days: SprintDay[], count: CountDone): TowerDay[] {
  return days.map(d => ({ day: d.day, title: d.title, link: `/ai-sprint/${d.day}`, floor: d.week,
    mock: d.kind === 'gate' || d.tasks.some(t => t.type === 'mock'), done: share(requiredTasks(d).map(t => t.key), count) }));
}
