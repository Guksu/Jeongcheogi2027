import rawConcepts from '../data/concepts.json'
import { itemsOfType } from './questionBank'
import type { Progress } from './storage'
import type {
  CodeProblem,
  Concept,
  ExamConfig,
  Flashcard,
  StudyItem,
  SubjectConfig,
  WrittenQuestion,
} from './types'

/** 앱에 들어 있는 개념 글 */
export const builtinConcepts: Concept[] = rawConcepts

/** 주요항목 하나와 거기에 든 개념 */
export interface ConceptUnitGroup {
  unit: string
  concepts: Concept[]
}

/** 과목 하나와 거기에 든 주요항목 */
export interface ConceptSubjectGroup {
  subject: SubjectConfig
  units: ConceptUnitGroup[]
  /** 이 과목의 개념 수 */
  total: number
  /** 그 가운데 읽었다고 표시한 개념 수 */
  read: number
}

/** 이 과목의 이 주요항목에 든 개념. 받은 순서대로 */
function conceptsIn(concepts: Concept[], subjectId: string, unit: string): Concept[] {
  return concepts.filter((concept) => concept.subject === subjectId && concept.unit === unit)
}

/**
 * 개념을 화면에 보여 줄 순서로 줄 세운다.
 * 과목은 config.written.subjects 순서, 주요항목은 그 과목의 units 순서, 같은 주요항목 안에서는 받은 배열의 순서.
 * 과목이나 주요항목이 설정에 없는 개념은 뺀다.
 */
export function orderConcepts(concepts: Concept[], config: ExamConfig): Concept[] {
  return config.written.subjects.flatMap((subject) =>
    subject.units.flatMap((unit) => conceptsIn(concepts, subject.id, unit)),
  )
}

/**
 * 과목 → 주요항목 → 개념으로 묶는다. 순서는 orderConcepts와 같다.
 * - subjectId가 'all'이면 모든 과목, 아니면 그 과목만 돌려준다(없는 과목 id면 빈 배열).
 * - 개념이 하나도 없는 주요항목은 뺀다. 개념이 하나도 없는 과목도 뺀다.
 * - read는 그 과목의 개념 가운데 readIds에 id가 든 것의 수다.
 */
export function groupConcepts(
  concepts: Concept[],
  config: ExamConfig,
  readIds: string[],
  subjectId: string,
): ConceptSubjectGroup[] {
  const readSet = new Set(readIds)
  return config.written.subjects
    .filter((subject) => subjectId === 'all' || subject.id === subjectId)
    .map((subject) => {
      const units = subject.units
        .map((unit) => ({ unit, concepts: conceptsIn(concepts, subject.id, unit) }))
        .filter((group) => group.concepts.length > 0)
      const inSubject = units.flatMap((group) => group.concepts)
      const read = inSubject.filter((concept) => readSet.has(concept.id)).length
      return { subject, units, total: inSubject.length, read }
    })
    .filter((group) => group.total > 0)
}

/** id로 개념을 찾는다. 없으면 null */
export function findConcept(concepts: Concept[], id: string): Concept | null {
  return concepts.find((concept) => concept.id === id) ?? null
}

/**
 * orderConcepts 순서에서 바로 앞과 바로 뒤의 개념. 과목 경계를 넘어 이어진다.
 * 맨 처음이면 prev가 null, 맨 끝이면 next가 null. id가 없으면 둘 다 null.
 * 과목이나 주요항목이 설정에 없어 순서에서 빠진 개념도 둘 다 null이다.
 */
export function neighborConcepts(
  concepts: Concept[],
  config: ExamConfig,
  id: string,
): { prev: Concept | null; next: Concept | null } {
  const ordered = orderConcepts(concepts, config)
  const at = ordered.findIndex((concept) => concept.id === id)
  if (at === -1) return { prev: null, next: null }
  return { prev: ordered[at - 1] ?? null, next: ordered[at + 1] ?? null }
}

/** 개념과 이어진 문제 */
export interface RelatedItems {
  written: WrittenQuestion[]
  cards: Flashcard[]
  code: CodeProblem[]
}

/**
 * 개념과 이어진 문제를 종류별로 고른다. 문제의 topic이 concept.topics에 들어 있으면 이어진 것이다(글자가 정확히 같을 때만).
 * - items의 순서를 유지한다.
 * - 필기 문제 가운데 deletedIn2027이 true인 것은 뺀다(2027 필기 범위 밖이라 확인 문제로 내지 않는다).
 *   카드와 코드 문제는 deletedIn2027을 보지 않는다.
 */
export function relatedItems(concept: Concept, items: StudyItem[]): RelatedItems {
  const topics = new Set(concept.topics)
  const related = items.filter((item) => topics.has(item.topic))
  return {
    written: itemsOfType(related, 'written').filter((question) => !question.deletedIn2027),
    cards: itemsOfType(related, 'card'),
    code: itemsOfType(related, 'code'),
  }
}

/** 목록 맨 뒤에 id를 넣거나(on) 뺀다. 달라질 것이 없으면 받은 목록을 그대로 돌려준다 */
function withId(list: string[], id: string, on: boolean): string[] {
  if (list.includes(id) === on) return list
  return on ? [...list, id] : list.filter((v) => v !== id)
}

/**
 * 개념을 읽었다고 표시하거나 표시를 지운다.
 * - read가 true면 readConceptIds 맨 뒤에 넣고(이미 있으면 그대로), false면 뺀다.
 * - 달라질 것이 없으면 받은 progress를 같은 참조로 돌려준다. 다른 기록은 건드리지 않는다.
 */
export function setConceptRead(progress: Progress, conceptId: string, read: boolean): Progress {
  const readConceptIds = withId(progress.readConceptIds, conceptId, read)
  return readConceptIds === progress.readConceptIds ? progress : { ...progress, readConceptIds }
}

/**
 * 개념 글 아래의 확인 문제에 답한 결과를 학습 기록에 반영한다. 필기 연습과 같은 규칙이다.
 * - 틀렸으면 문제 id를 wrongIds 맨 뒤에 넣는다(이미 있으면 그대로).
 * - 맞혔으면 wrongIds에서 뺀다.
 * - choice가 1~4의 정수가 아니면 아무것도 하지 않는다.
 * - 달라질 것이 없으면 받은 progress를 같은 참조로 돌려준다. 다른 기록은 건드리지 않는다.
 */
export function applyCheckAnswer(
  progress: Progress,
  question: WrittenQuestion,
  choice: number,
): Progress {
  if (!Number.isInteger(choice) || choice < 1 || choice > 4) return progress
  const wrongIds = withId(progress.wrongIds, question.id, choice !== question.answer)
  return wrongIds === progress.wrongIds ? progress : { ...progress, wrongIds }
}

type Obj = Record<string, unknown>
type Report = (field: string, message: string) => void

const NEEDS_TEXT = '빈 값이 아닌 문자열이어야 합니다.'

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

/** 과목과 주요항목 점검 */
function checkPlace(concept: Obj, config: ExamConfig, report: Report): void {
  const subjects = config.written.subjects
  const subject = subjects.find((s) => s.id === concept.subject)
  if (!subject) {
    const allowed = subjects.map((s) => `"${s.id}"(${s.name})`).join(', ')
    report('subject', `과목 id가 아닙니다. 쓸 수 있는 값: ${allowed}`)
    if (!isText(concept.unit)) report('unit', NEEDS_TEXT)
  } else if (!subject.units.some((unit) => unit === concept.unit)) {
    const allowed = subject.units.map((unit) => `"${unit}"`).join(', ')
    report('unit', `${subject.name}의 주요항목이 아닙니다. 쓸 수 있는 값: ${allowed}`)
  }
}

function checkTerms(terms: unknown, report: Report): void {
  if (!Array.isArray(terms)) {
    report('terms', '배열이어야 합니다(없으면 []).')
    return
  }
  terms.forEach((term: unknown, i) => {
    if (!isObject(term)) {
      report(`terms[${i}]`, '{ term, meaning } 형태여야 합니다.')
      return
    }
    for (const field of ['term', 'meaning']) {
      if (!isText(term[field])) report(`terms[${i}].${field}`, NEEDS_TEXT)
    }
  })
}

function checkTopics(topics: unknown, itemTopics: Set<string>, report: Report): void {
  if (!Array.isArray(topics)) {
    report('topics', '문자열 배열이어야 합니다(없으면 []).')
    return
  }
  const seen = new Set<string>()
  topics.forEach((topic: unknown, i) => {
    const field = `topics[${i}]`
    if (typeof topic !== 'string') {
      report(field, '문자열이어야 합니다.')
    } else if (seen.has(topic)) {
      report(field, `같은 topic "${topic}" 항목이 한 개념 안에 두 번 나옵니다.`)
    } else {
      seen.add(topic)
      if (!itemTopics.has(topic)) report(field, `topic이 "${topic}"인 문제가 없습니다.`)
    }
  })
}

/**
 * 개념 데이터가 올바른지 점검해, 문제를 사람이 읽을 문장으로 돌려준다(빈 배열이면 정상).
 * 문장 앞에는 개념 id(읽을 수 없으면 몇 번째인지)를 붙인다.
 * - 전체가 배열이어야 하고, 항목은 객체여야 한다.
 * - id: 빈 값이 아닌 문자열, 전체에서 겹치지 않는다.
 * - subject: config의 과목 id. unit: 그 과목의 units 가운데 하나.
 *   과목이 틀리면 어느 units와 견줄지 알 수 없으므로, unit은 빈 값인지만 본다.
 * - title, summary, example, examTip: 빈 값이 아닌 문자열.
 * - body: 빈 값이 아닌 문자열이 1개 이상 든 배열.
 * - terms: 배열(비어도 된다). 각 칸은 term과 meaning이 빈 값이 아닌 문자열.
 * - topics: 문자열 배열(비어도 된다). 한 개념 안에서 겹치지 않는다.
 *   각 topic은 items 가운데 어떤 문제의 topic과 글자가 같아야 한다(끊어진 연결을 막는다).
 *   종류와 deletedIn2027은 가리지 않는다.
 */
export function checkConcepts(concepts: unknown, config: ExamConfig, items: StudyItem[]): string[] {
  if (!Array.isArray(concepts)) return ['전체: 개념 배열([ ... ])이어야 합니다.']

  const problems: string[] = []
  const seenIds = new Set<string>()
  const itemTopics = new Set(items.map((item) => item.topic))

  concepts.forEach((raw: unknown, index) => {
    const nth = `${index + 1}번째 개념`
    if (!isObject(raw)) {
      problems.push(`${nth}: { ... } 형태의 객체여야 합니다.`)
      return
    }
    const id = raw.id
    const label = isText(id) ? id : nth
    const report: Report = (field, message) => problems.push(`${label}: ${field} - ${message}`)

    if (!isText(id)) {
      report('id', NEEDS_TEXT)
    } else if (seenIds.has(id)) {
      report('id', `같은 id가 앞에 이미 있습니다(${nth}).`)
    } else {
      seenIds.add(id)
    }

    checkPlace(raw, config, report)
    for (const field of ['title', 'summary', 'example', 'examTip']) {
      if (!isText(raw[field])) report(field, NEEDS_TEXT)
    }
    if (!Array.isArray(raw.body) || raw.body.length === 0 || !raw.body.every(isText)) {
      report('body', '빈 값이 아닌 문자열이 1개 이상 든 배열이어야 합니다.')
    }
    checkTerms(raw.terms, report)
    checkTopics(raw.topics, itemTopics, report)
  })
  return problems
}

/**
 * items의 topic 가운데 어떤 개념에도 이어지지 않은 것을 돌려준다(겹치지 않게, items에 처음 나온 순서대로).
 * deletedIn2027이 true인 필기 문제의 topic은 세지 않는다.
 * 같은 topic을 쓰는 다른 문제(카드 등)가 있으면 그 문제로 센다.
 */
export function uncoveredTopics(concepts: Concept[], items: StudyItem[]): string[] {
  const covered = new Set(concepts.flatMap((concept) => concept.topics))
  const counted = items.filter((item) => !(item.type === 'written' && item.deletedIn2027))
  return [...new Set(counted.map((item) => item.topic))].filter((topic) => !covered.has(topic))
}
