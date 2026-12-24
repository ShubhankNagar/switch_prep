import { Section } from './models';

/**
 * Progress keys used across the app. Changing these orphans saved progress, so keep them stable.
 * content-gen/build_catalog.py and build_focus.py write the same formats into catalog.json and focus.json.
 */
export const keys = {
  plan: (day: number, taskId: string) => `plan:d${day}:${taskId}`,
  trap: (id: string) => `trap:${id}`,
  round: (id: string) => `round:${id}`,
  dsa: (id: string) => `dsa:${id}`,
  sd: (id: string) => `sd:${id}`,
  note: (subject: string, id: string) => `note:${subject}:${id}`,
  qa: (id: string) => `qa:${id}`,
  final: (id: string) => `fr:${id}`,
  finalQuiz: (day: number) => `final:d${day}`,
  aiLesson: (id: string) => `ai:${id}`,
  aiProject: (moduleId: string) => `ai:${moduleId}:project`,
  aiQuiz: (lessonId: string) => `ai-quiz:${lessonId}`,
  lab: (id: string) => `lab:${id}`,
};

const SECTION_BY_PREFIX: [string, Section][] = [
  ['dsa:', 'dsa'], ['sd:', 'sd'], ['note:', 'core'], ['qa:', 'core'], ['fr:', 'final'], ['aiplan:', 'aiplan'], ['ai:', 'ai'],
  ['lab:', 'labs'], ['trap:', 'traps'], ['round:', 'rounds'], ['plan:', 'plan'],
];
/** The section an item is saved under, from its key. */
export const sectionOfKey = (key: string): Section => SECTION_BY_PREFIX.find(([p]) => key.startsWith(p))?.[1] ?? 'core';

const AI_TRACK_ITEM = /^(lab:|aiplan:|ai:s\d-|qa:aiq-|note:ai-engineer-interview:|trap:trap-ai-engineering-|round:ai-)/;
/** Items that exist for the AI engineer track. They don't count against someone on the Java track. */
export const isAiTrackItem = (key: string) => AI_TRACK_ITEM.test(key);
