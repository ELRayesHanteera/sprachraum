import { z } from 'zod'

export const fields = [
  'talk',
  'review',
  'learn',
  'grammar',
  'listen',
  'speak',
  'repair',
  'read',
  'exam',
] as const
export type Field = (typeof fields)[number]
export type Lang = (english: string, german: string) => string
export type Entry = {
  word: string
  rank: number
  pos: string
  article: string
  forms: string[]
  gloss: string
  examples: string[][]
}
export type Lexicon = Map<string, Entry>
const skills = [
  'recall',
  'article',
  'pattern',
  'speaking',
  'writing',
  'listening',
  'grammar',
  'repair',
] as const
export type Skill = (typeof skills)[number]
export const skill = z.enum(skills)
export const mark = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
export type Mark = z.infer<typeof mark>
const natural = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)
const time = natural.max(8640000000000000)
const clip = z.string().trim().max(500)
const key = z
  .string()
  .min(1)
  .max(250)
  .refine((s) => !['prototype', 'constructor', '__proto__'].includes(s))
const item = z.object({ word: key, skill })
export type Item = z.infer<typeof item>
const unit = z
  .object({
    id: key,
    field: z.enum(fields),
    points: natural.min(1).max(100),
    index: natural,
    step: natural,
    items: z.array(item).max(50),
    done: z.boolean(),
    mode: z.enum(['spoken', 'written']),
    notes: z.string().max(15000),
    attempt: z
      .object({ guess: z.string().max(500), shown: z.boolean(), article: mark.optional() })
      .strict()
      .optional(),
    checks: z.array(natural).max(60),
    results: z.array(clip).max(20),
  })
  .strict()
export type Task = z.infer<typeof unit>
const card = z
  .object({
    due: time,
    stability: z.number().nonnegative(),
    difficulty: z.number().nonnegative(),
    scheduled_days: natural,
    reps: natural,
    lapses: natural,
    learning_steps: natural,
    state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
    last_review: time,
  })
  .strict()
export type Memory = z.infer<typeof card>
const observation = item.extend({
  rating: mark,
  at: time,
  source: z.enum(['self', 'report']),
  session: natural,
  evidence: clip,
  mode: z.enum(['spoken', 'written', 'other']),
  task: key,
})
export type Observation = z.infer<typeof observation>
const error = z.object({
  id: key,
  observed: clip,
  correction: clip,
  why: clip,
  session: natural,
  archived: z.boolean(),
})
const personal = z.object({ word: key, gloss: clip, example: clip })
const ledger = z.object({
  session: natural,
  points: natural,
  finished: time,
  work: z.array(z.enum(fields)),
  notes: clip,
})
const exam = z.object({
  session: natural,
  at: time,
  ratings: z.array(mark).length(5),
  notes: z.string().max(3000),
})
const totals = z.record(z.enum(fields), natural)
export const stateSchema = z
  .object({
    version: z.literal(1),
    revision: natural,
    session: natural.min(1),
    id: key,
    tasks: z.array(unit).max(20),
    resume: key.optional(),
    cursors: totals,
    pending: totals,
    memory: z.record(key, card),
    observations: z.array(observation),
    errors: z.array(error),
    personal: z.array(personal),
    history: z.array(ledger),
    assessments: z.array(exam),
    conversations: z
      .array(
        z.object({
          session: natural,
          index: natural,
          turns: natural,
          mode: z.enum(['spoken', 'written']),
          summary: clip,
        }),
      )
      .default([]),
    reports: z.array(key),
    settings: z.object({
      language: z.enum(['auto', 'en', 'mixed', 'de']),
      night: z.boolean(),
      showHelp: z.boolean(),
    }),
  })
  .strict()
  .superRefine((s, ctx) => {
    const bad = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (
      s.tasks.reduce((sum, t) => sum + t.points, 0) > 100 ||
      new Set(s.tasks.map((t) => t.id)).size !== s.tasks.length
    )
      bad('Invalid workload')
    if (Object.values(s.memory).some((c) => c.due < c.last_review || c.difficulty > 10))
      bad('Invalid review')
    for (const t of s.tasks) {
      if (
        (t.step > t.items.length || (!t.done && t.step === t.items.length)) &&
        ['learn', 'review', 'repair'].includes(t.field)
      )
        bad('Invalid checkpoint')
      if (
        t.field === 'grammar' &&
        (!t.items[0] || t.items[0].skill !== 'grammar' || t.items[0].word !== String(t.index))
      )
        bad('Invalid grammar checkpoint')
      if (
        t.field === 'exam' &&
        (t.checks.some((x) => x > 3) ||
          new Set(t.checks).size !== t.checks.length ||
          t.results.some((n) => n !== '' && !/^[1-4]$/.test(n)))
      )
        bad('Invalid assessment')
      if (t.field === 'repair' && t.items.some((i) => !s.errors.some((e) => e.id === i.word)))
        bad('Missing correction')
      if (['learn', 'review', 'repair'].includes(t.field) && !t.items.length) bad('Missing study items')
    }
  })
export type Study = z.infer<typeof stateSchema>
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
export const counts = () => Object.fromEntries(fields.map((f) => [f, 0])) as Record<Field, number>
export function initial(): Study {
  return {
    version: 1,
    revision: 0,
    session: 1,
    id: uid(),
    tasks: [],
    cursors: counts(),
    pending: counts(),
    memory: {},
    observations: [],
    errors: [],
    personal: [],
    history: [],
    assessments: [],
    reports: [],
    conversations: [],
    settings: { language: 'auto', night: false, showHelp: true },
  }
}
export function language(s: Study) {
  const lang = s.settings.language
  const effective = lang === 'auto' ? (s.session < 6 ? 'en' : s.session < 25 ? 'mixed' : 'de') : lang
  const t: Lang = (en, de) => (effective === 'de' ? de : en)
  const nav: Lang = (en, de) => (effective === 'en' ? en : de)
  return { effective, t, nav }
}
export function localEntries(s: Study): Entry[] {
  return s.personal.map((p) => ({
    word: p.word,
    gloss: p.gloss,
    article: '',
    forms: [],
    pos: 'personal',
    rank: 0,
    examples: p.example ? [[p.example]] : [],
  }))
}
export const itemKey = (i: Item) => i.skill + '|' + i.word
export const decodeKey = (k: string): Item => ({
  skill: k.split('|')[0] as Skill,
  word: k.slice(k.indexOf('|') + 1),
})
export const total = (s: Study) => s.tasks.reduce((sum, t) => sum + t.points, 0)
export const earned = (s: Study) => s.tasks.reduce((sum, t) => sum + (t.done ? t.points : 0), 0)
export const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ß', 'ss')
    .trim()
export const skillName = (k: string, t: Lang) =>
  (
    ({
      recall: t('Word retrieval', 'Wortabruf'),
      article: t('Article & case', 'Artikel und Kasus'),
      pattern: t('Construction', 'Wendung'),
      speaking: t('Spoken use', 'Mündliche Anwendung'),
      writing: t('Written use', 'Schriftliche Anwendung'),
      listening: t('Listening', 'Hören'),
      grammar: t('Grammar', 'Grammatik'),
      repair: t('Correction', 'Korrektur'),
    }) as Record<string, string>
  )[k] ?? k
export const eligible = (s: Study) =>
  s.tasks.some((t) => t.done || t.step || t.checks.length || t.notes.trim())
export type Edit = (mutate: (draft: Study) => void) => void
