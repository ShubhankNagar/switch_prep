// Shapes of the JSON files in public/content/. See docs/CONTENT.md for the full schema.

export interface Source { title: string; url: string; }
export interface QA { id?: string; q: string; a: string; level?: string; tags?: string[]; frequent?: boolean; askedAt?: string[]; }
export interface Mcq { id: string; topic?: string; q: string; options: string[]; answer: number; explanation: string; askedAt?: string[]; }

export interface DsaProblem {
  id: string; title: string; difficulty: 'Easy' | 'Medium' | 'Hard'; companies: string[]; leetcode: string;
  summary: string; approach: string; solution: string; time: string; space: string; mustDo: boolean;
}
export interface DsaPattern { id: string; name: string; order: number; intro: string; problems: DsaProblem[]; }

export interface SdTopic {
  id: string; title: string; order: number; level: string; minutes: number; summary: string; content: string;
  keyPoints: string[]; interviewQuestions: QA[]; sources: Source[];
}

export interface Note { id: string; title: string; content: string; }
export interface Subject {
  id: string; name: string; order: number; icon: string; description: string; notes: Note[]; qa: QA[]; sources: Source[];
}

export interface CodingQuestion {
  id: string; title: string; difficulty: string; askedAt: string[]; statement: string; hints: string[];
  solution: string; explanation: string; time: string; space: string; leetcode: string | null;
}
export interface FinalDay { day: number; title: string; theme: string; mcqs: Mcq[]; coding: CodingQuestion[]; theory: QA[]; }

export interface Resource { title: string; url: string; type?: string; note?: string; }
export interface AiLesson {
  id: string; title: string; minutes: number; content: string; exercise: string; quiz: Mcq[] | Omit<Mcq, 'id'>[]; resources: Resource[];
  // the fields below are set on the sprint's lessons only (content-gen/ai3_*.py)
  /** The lesson in one or two sentences, shown first. */
  idea?: string;
  trap?: { mistake: string; fix: string };
  /** How to say it in an interview. */
  say?: string;
  widget?: AiWidgetId;
  /** Lab to do after the lesson. */
  lab?: string;
  /** "module/lesson" of the full course that covers the topic in depth. */
  deeper?: string;
}
export type AiWidgetId = 'sampling' | 'cost' | 'chunk' | 'ragdebug' | 'ci' | 'reliability' | 'kv';
export interface AiModule {
  id: string; order: number; title: string; level: string; weeks: number; description: string; outcomes: string[];
  lessons: AiLesson[]; project: { title: string; description: string };
  /** 'sprint' for the eight weekly modules; the full course has none. */
  track?: 'sprint';
  /** Checks to pass before the next sprint week. */
  gate?: string[];
}

/** The 8-week AI engineer sprint (ai-sprint.json). A task ticks the item it opens, so its `key` is that item's key. */
export type SprintTaskType = 'learn' | 'lab' | 'watch' | 'recall' | 'build' | 'gate' | 'dsa' | 'sd' | 'trap' | 'round' | 'mock' | 'revise' | 'career';
export interface SprintTask {
  id: string; key: string; type: SprintTaskType; title: string; minutes: number; link?: string; url?: string; detail?: string;
}
export interface SprintDay { day: number; week: number; title: string; kind: 'study' | 'build' | 'gate'; minutes: number; tasks: SprintTask[]; }
export interface SprintWeek { week: number; module: string; title: string; goal: string; gate: string[]; }
export interface Sprint { intro: string; honest: string; hours: number; weeks: SprintWeek[]; days: SprintDay[]; }

/** A Python exercise that runs in the browser (ai-labs.json). */
export interface Lab {
  id: string; order: number; week: number; title: string; minutes: number; why: string; brief: string; starter: string;
  tests: { name: string; code: string }[]; solution: string; hints: string[]; followUp: { q: string; a: string }; lesson: string;
}

export interface PayBand { name: string; low: number; high: number; }
export interface PayChart { title: string; bands: PayBand[]; note: string; src: string; }
/** The AI jobs page (ai-career.json). `src` names an entry of `sources`. */
export interface AiCareer {
  updated: string; caveat: string;
  headlines: { value: string; label: string; src: string }[];
  skills: { name: string; pct: number; week: string }[]; skillsNote: string;
  premiums: string[]; payIndia: PayChart; payUs: PayChart;
  roles: { title: string; fit: string; what: string; pay: string; needs: string[]; you: string }[]; rolesNote: string;
  projects: { id: string; title: string; weeks: string; pitch: string; accept: string[]; resume: string }[];
  mistakes: { title: string; why: string; instead: string }[];
  jobs: { title: string; company: string; city: string; posted: string; url: string }[]; jobsNote: string;
  sources: { id: string; title: string; url: string; note: string }[];
}

export type TaskType = 'dsa' | 'core' | 'sd' | 'ai' | 'mock' | 'revise' | 'career' | 'trap' | 'round';
export interface PlanTask { id: string; type: TaskType; title: string; link?: string; minutes: number; detail?: string; }
export interface PlanDay { day: number; week: number; title: string; focus: string; tasks: PlanTask[]; }
export interface PlanWeek { week: number; title: string; goal: string; }
export interface Plan { intro: string; hoursPerDay: string; weeks: PlanWeek[]; days: PlanDay[]; }

export interface GuideSection { id: string; title: string; icon: string; content: string; }
export interface Guide { sections: GuideSection[]; }

/** 'aiplan' holds sprint tasks without a page of their own; 'pref' holds settings (see track.service.ts) and is never listed. */
export type Section = 'plan' | 'dsa' | 'sd' | 'core' | 'final' | 'ai' | 'traps' | 'rounds' | 'labs' | 'aiplan' | 'pref';
/** Titles, summaries and counts of the big areas, plus the file each entry lives in (outline.json). */
export interface CoreOutline {
  id: string; name: string; order: number; description: string; file: string;
  /** `slug` is the chapter's address: /core/java/<slug>. */
  notes: { id: string; title: string; slug: string }[]; qa: string[];
}
export type SdOutlineTopic = Pick<SdTopic, 'id' | 'title' | 'level' | 'minutes' | 'summary'>;
export interface SdOutline { id: string; name: string; file: string; field: string; topics: SdOutlineTopic[]; }
export type AiOutline = Pick<AiModule, 'id' | 'order' | 'title' | 'level' | 'weeks' | 'description' | 'track'>
  & { file: string; lessons: { id: string; title: string }[] };
/** How much of everything there is; quoted on the landing page and in page descriptions. */
export type ContentCounts = Record<'patterns' | 'problems' | 'mustDo' | 'subjects' | 'chapters' | 'questions' | 'designs' | 'traps' | 'rounds' | 'labs'
  | 'lessons' | 'mcqs' | 'coding' | 'theory', number>;
export interface Outline { counts: ContentCounts; core: CoreOutline[]; sd: SdOutline[]; ai: AiOutline[]; }
/** One trackable item in catalog.json. */
export interface CatalogEntry { key: string; section: Section; title: string; link: string; group: string; }

export interface ProgressItem {
  key: string; section: Section; done: boolean; revise: boolean; note?: string | null;
  completedAt?: string | null; updatedAt?: string;
}
export interface QuizAttempt {
  id?: number; quizKey: string; score: number; total: number; answersJson?: string; durationSeconds?: number; takenAt: string;
}
/** `email` is set for accounts that sign in with Google. */
export interface User { id: number; username: string; email?: string; displayName: string; startDate: string; }

export interface Trap {
  id: string; area: string; title: string; level: string; frequency: string; prompt: string;
  options: string[] | null; answer: number | null; commonWrongAnswer: string; whyPeopleGetItWrong: string;
  correct: string; fix: string | null; interviewTip: string; askedAt: string[];
}

export interface InterviewRound {
  id: string; order: number; title: string; icon: string; summary: string; whoRunsIt: string[]; frequency: string;
  weight: string; format: string; whatTheyTest: string[]; rubric: string; howToAce: string; walkthrough: string;
  commonFailures: string[]; practice: { title: string; link: string }[]; sources: Source[];
  /** 'ai' for rounds that only AI engineer loops have. */
  track?: 'ai';
}
export interface RoundsFile { trends: string; rounds: InterviewRound[]; }

export interface FocusItem { key: string; title: string; link: string; kind: string; why?: string; }
export interface FocusGroup { id: string; title: string; description: string; items: FocusItem[]; }
export interface FocusTier { id: string; title: string; description: string; groups: FocusGroup[]; }
export interface FocusFile { intro: string; tiers: FocusTier[]; }

/** A daily-routine habit. "auto" habits count progress you make elsewhere on the site; others are entered by hand. */
export type HabitKind = 'auto' | 'plan' | 'count' | 'check' | 'minutes' | 'journal';
export interface HabitDef {
  id: string; title: string; icon: string; kind: HabitKind; target: number; unit: string; active: boolean;
  /** For auto habits: progress-key prefixes that count (e.g. "dsa:"). */
  prefixes?: string[];
  /** For auto habits: also count items flagged for revision that day (e.g. flashcards you missed). */
  countRevise?: boolean;
  why?: string;
  custom?: boolean;
}
export interface HabitDayLog { values: Record<string, number>; minutes: number; journal: string; }

/** Routine settings + daily logs, as stored in localStorage and in export files. */
export interface HabitData { habits: HabitDef[]; logs: Record<string, HabitDayLog>; }

/** Interview coaching for a DSA problem (learn-dsa.json). */
export interface DsaCoaching {
  cue: string; brute: string; edge: string[]; bug: string; follow?: { q: string; a: string };
}
/** Learning aids for a note chapter (learn-core.json). */
export interface ChapterGuide { takeaways: string[]; check: { q: string; a: string }[]; }
export interface CoreCoaching {
  /** Q&A id -> the short answer to say first. */
  qa: Record<string, string>;
  /** "subjectId:noteId" -> takeaways and self-test questions. */
  notes: Record<string, ChapterGuide>;
  /** The core set, shown first everywhere (the rest is one click away): Q&A ids, "subjectId:noteId", design topic ids. */
  core: string[];
  coreNotes: string[];
  coreSd: string[];
  /** A question asked in two subjects -> the copy to study. */
  dupOf: Record<string, string>;
}

/** Which subject a Q&A id belongs to, from its prefix (java-001 -> java). Used to link duplicate questions. */
const QA_PREFIX_SUBJECT: Record<string, string> = {
  ng: 'angular', js: 'javascript-typescript', oop: 'oop-design-patterns', hr: 'behavioral', dbg: 'production-debugging',
  perf: 'performance', conc: 'concurrency-practical', test: 'testing-code-review', cloud: 'cloud-devops', sec: 'security',
  aie: 'ai-assisted-engineering', lead: 'senior-leadership', aiq: 'ai-engineer-interview',
};
export function subjectOfQa(id: string): string {
  const prefix = id.slice(0, id.lastIndexOf('-'));
  return QA_PREFIX_SUBJECT[prefix] ?? prefix;
}
