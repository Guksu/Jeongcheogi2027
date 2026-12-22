import { findConcept, orderConcepts, relatedItems, setConceptRead } from './concepts'
import type { ConceptReview, Progress } from './storage'
import type { Concept, ExamConfig, StudyItem, WrittenQuestion } from './types'

/**
 * 하루 공부 로드맵의 규칙.
 * 화면과 분리된 순수 함수만 둔다. 모든 함수는 받은 값을 바꾸지 않고 새 값을 돌려준다.
 * 숫자(하루 개념 수, 복습 간격 등)는 config.roadmap에서만 읽는다. 과목 id를 코드에 적지 않는다.
 * 날짜는 모두 현지 날짜를 'YYYY-MM-DD'로 적은 글자다(dateKey). 오늘 날짜가 필요한 함수는 today를 인자로 받는다.
 */

/** learn: 새 개념을 읽는 날 / recap: 새 개념 없이 그 주에 읽은 것을 섞어 푸는 날 */
export type RoadmapDayKind = 'learn' | 'recap'

/** 로드맵의 하루 */
export interface RoadmapDay {
  /** 며칠째인지 (1부터) */
  day: number
  /** 몇 주차인지 (1부터). recapEvery일이 한 주다 */
  week: number
  kind: RoadmapDayKind
  /**
   * learn: 그날 새로 읽을 개념 id (읽는 순서대로)
   * recap: 앞선 정리하는 날 뒤로 읽은 개념 id 전부 (읽은 순서대로)
   */
  conceptIds: string[]
}

export interface RoadmapWeek {
  week: number
  days: RoadmapDay[]
}

/**
 * 로드맵 전체를 만든다. 같은 입력이면 늘 같은 결과다.
 * - 개념을 두 줄로 나눈다. '날마다 줄'은 과목이 config.roadmap.dailySubject인 개념,
 *   '이론 줄'은 그 밖의 개념이다. 두 줄 모두 orderConcepts(src/lib/concepts.ts)의 순서를 따른다.
 * - 날 번호가 recapEvery의 배수이면 recap, 아니면 learn이다.
 * - learn인 날은 이론 줄에서 theoryPerDay개, 날마다 줄에서 dailyPerDay개를 차례로 꺼낸다(이론 먼저).
 *   한 줄이 모자라면 모자란 만큼 다른 줄에서 더 꺼내 하루 개념 수(theoryPerDay + dailyPerDay)를 채운다.
 *   두 줄이 모두 비면 더 만들지 않는다.
 * - 마지막 learn 뒤에 아직 정리하지 않은 개념이 있으면 recap을 하나 더 붙여 끝낸다
 *   (마지막 날은 늘 recap이다). 개념이 하나도 없으면 빈 배열.
 *   배우는 날이 생길 수 없는 설정(하루 개념 수가 0, recapEvery가 2보다 작음)이어도 빈 배열.
 * - week는 Math.ceil(day / recapEvery).
 * 기본 데이터(이론 88개, 날마다 38개)와 기본 설정이면 49일(learn 42 + recap 7)이 된다.
 */
export function buildRoadmap(concepts: Concept[], config: ExamConfig): RoadmapDay[] {
  const { dailySubject, theoryPerDay, dailyPerDay, recapEvery } = config.roadmap
  const perDay = theoryPerDay + dailyPerDay
  if (perDay < 1 || recapEvery < 2) return []

  const ordered = orderConcepts(concepts, config)
  let daily = ordered.filter((concept) => concept.subject === dailySubject)
  let theory = ordered.filter((concept) => concept.subject !== dailySubject)
  const days: RoadmapDay[] = []
  /** 읽었지만 아직 정리하지 않은 개념 */
  let pending: string[] = []

  while (theory.length + daily.length + pending.length > 0) {
    const day = days.length + 1
    const week = Math.ceil(day / recapEvery)
    if (day % recapEvery === 0 || theory.length + daily.length === 0) {
      days.push({ day, week, kind: 'recap', conceptIds: pending })
      pending = []
      continue
    }
    const missingDaily = Math.max(0, dailyPerDay - daily.length)
    const theoryCount = Math.min(theory.length, theoryPerDay + missingDaily)
    const dailyCount = perDay - theoryCount
    const conceptIds = [...theory.slice(0, theoryCount), ...daily.slice(0, dailyCount)].map(
      (concept) => concept.id,
    )
    theory = theory.slice(theoryCount)
    daily = daily.slice(dailyCount)
    days.push({ day, week, kind: 'learn', conceptIds })
    pending = [...pending, ...conceptIds]
  }
  return days
}

/** 날을 주차별로 묶는다. 순서를 유지한다 */
export function groupByWeek(days: RoadmapDay[]): RoadmapWeek[] {
  const weeks = [...new Set(days.map((day) => day.week))]
  return weeks.map((week) => ({ week, days: days.filter((day) => day.week === week) }))
}

const DAY_MS = 24 * 60 * 60 * 1000

function formatKey(year: number, monthIndex: number, date: number): string {
  const pad = (value: number, length: number) => String(value).padStart(length, '0')
  return `${pad(year, 4)}-${pad(monthIndex + 1, 2)}-${pad(date, 2)}`
}

/** 날짜 글자를 UTC 자정으로 본 시각. UTC에는 서머타임이 없어 하루가 늘 24시간이다 */
function utcTime(key: string): number {
  const [year = 0, month = 1, date = 1] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, date)
}

/** Date를 현지 날짜 'YYYY-MM-DD'로 적는다 */
export function dateKey(now: Date): string {
  return formatKey(now.getFullYear(), now.getMonth(), now.getDate())
}

/** 날짜에 days일을 더한 날짜(음수면 뺀다). 달과 해가 넘어가도 맞아야 한다 */
export function addDays(key: string, days: number): string {
  const moved = new Date(utcTime(key) + days * DAY_MS)
  return formatKey(moved.getUTCFullYear(), moved.getUTCMonth(), moved.getUTCDate())
}

/** from에서 to까지 며칠인지 (to가 뒤면 양수, 같은 날이면 0) */
export function daysBetween(fromKey: string, toKey: string): number {
  return (utcTime(toKey) - utcTime(fromKey)) / DAY_MS
}

/** 그날 분량을 끝냈는가 (progress.roadmapDoneOn에 그 날 번호가 있는가) */
export function isDayDone(progress: Progress, day: number): boolean {
  return progress.roadmapDoneOn[String(day)] !== undefined
}

export interface RoadmapStatus {
  /** 지금 할 날: 끝내지 않은 날 가운데 가장 앞의 것. 모두 끝냈으면 null */
  current: RoadmapDay | null
  /** 끝낸 날 수 (days에 있는 날만 센다) */
  doneCount: number
  total: number
  /** 오늘 날짜에 끝낸 날이 하나라도 있는가 ("오늘 공부 끝" 화면을 보여 줄지 정한다) */
  finishedToday: boolean
  /**
   * 하루에 하루치씩 하면 로드맵이 끝나는 날짜. 남은 날이 없으면 null.
   * 오늘 이미 하루치를 끝냈으면 내일부터, 아니면 오늘부터 센다.
   */
  expectedFinishOn: string | null
}

export function roadmapStatus(days: RoadmapDay[], progress: Progress, today: string): RoadmapStatus {
  const left = days.filter(({ day }) => !isDayDone(progress, day))
  const finishedToday = days.some(({ day }) => progress.roadmapDoneOn[String(day)] === today)
  const startOn = finishedToday ? addDays(today, 1) : today
  return {
    current: left[0] ?? null,
    doneCount: days.length - left.length,
    total: days.length,
    finishedToday,
    expectedFinishOn: left.length === 0 ? null : addDays(startOn, left.length - 1),
  }
}

/**
 * 그날 분량을 끝냈다고 적는다(roadmapDoneOn[날 번호] = today).
 * 이미 적혀 있으면 받은 progress를 같은 참조로 돌려준다(날짜를 덮어쓰지 않는다).
 */
export function completeDay(progress: Progress, day: number, today: string): Progress {
  if (isDayDone(progress, day)) return progress
  return { ...progress, roadmapDoneOn: { ...progress.roadmapDoneOn, [String(day)]: today } }
}

/** today에 stage가 된 개념을 다음에 복습할 날짜. 남은 간격이 없으면 '' */
function dueAfter(stage: number, config: ExamConfig, today: string): string {
  const gap = config.roadmap.reviewGapsDays[stage]
  return gap === undefined ? '' : addDays(today, gap)
}

function firstReview(config: ExamConfig, today: string): ConceptReview {
  return { stage: 0, dueOn: dueAfter(0, config, today), reviewedOn: '' }
}

function withReview(progress: Progress, conceptId: string, review: ConceptReview): Progress {
  return { ...progress, conceptReviews: { ...progress.conceptReviews, [conceptId]: review } }
}

/**
 * 개념을 읽었다고 표시하거나 표시를 지운다. setConceptRead(src/lib/concepts.ts)에 복습 예약을 더한 것이다.
 * - read가 true: readConceptIds에 넣고, conceptReviews에 그 개념이 없으면
 *   { stage: 0, dueOn: today + reviewGapsDays[0], reviewedOn: '' }를 넣는다. 이미 있으면 복습 상태는 그대로 둔다.
 * - read가 false: readConceptIds에서 빼고 conceptReviews에서도 지운다.
 * - 달라질 것이 없으면 받은 progress를 같은 참조로 돌려준다.
 */
export function markConceptRead(
  progress: Progress,
  conceptId: string,
  read: boolean,
  config: ExamConfig,
  today: string,
): Progress {
  const next = setConceptRead(progress, conceptId, read)
  const hasReview = Object.hasOwn(progress.conceptReviews, conceptId)
  if (read === hasReview) return next
  if (read) return withReview(next, conceptId, firstReview(config, today))
  const conceptReviews = { ...progress.conceptReviews }
  delete conceptReviews[conceptId]
  return { ...next, conceptReviews }
}

/**
 * 오늘 복습할 개념 id.
 * - 대상: readConceptIds에 있고 concepts에도 있는 개념 가운데
 *   (a) conceptReviews의 dueOn이 빈 문자열이 아니고 today 이전이거나 today인 것,
 *   (b) conceptReviews에 없는 것(로드맵이 생기기 전에 읽은 개념. 오늘이 due인 것으로 본다).
 * - 순서: dueOn이 이른 것부터((b)는 today로 본다), 같으면 orderConcepts 순서.
 *   과목이나 주요항목이 설정에 없어 orderConcepts에서 빠지는 개념은 목록에도 없으므로 뺀다.
 * - maxReviewsPerDay에서 오늘 이미 복습한 수(reviewedTodayCount)를 뺀 만큼만 돌려준다(0보다 작아지지 않는다).
 */
export function dueReviewIds(
  concepts: Concept[],
  progress: Progress,
  config: ExamConfig,
  today: string,
): string[] {
  const room = Math.max(0, config.roadmap.maxReviewsPerDay - reviewedTodayCount(progress, today))
  const readIds = new Set(progress.readConceptIds)
  return (
    orderConcepts(concepts, config)
      .filter((concept) => readIds.has(concept.id))
      .map(({ id }) => ({ id, dueOn: progress.conceptReviews[id]?.dueOn ?? today }))
      .filter(({ dueOn }) => dueOn !== '' && dueOn <= today)
      // 정렬은 같은 날짜끼리의 순서(orderConcepts 순서)를 지킨다
      .sort((a, b) => daysBetween(b.dueOn, a.dueOn))
      .slice(0, room)
      .map(({ id }) => id)
  )
}

/** 오늘 복습한 개념 수 (reviewedOn이 today인 것) */
export function reviewedTodayCount(progress: Progress, today: string): number {
  return Object.values(progress.conceptReviews).filter((review) => review.reviewedOn === today).length
}

/** remembered: 기억나요 / fuzzy: 가물가물해요 */
export type ReviewRating = 'remembered' | 'fuzzy'

/**
 * 복습한 결과를 적는다. reviewedOn은 늘 today가 된다.
 * - remembered: stage를 1 올린다. 올린 stage가 reviewGapsDays의 길이보다 작으면 dueOn = today + reviewGapsDays[올린 stage],
 *   같거나 크면 복습을 모두 마친 것이라 dueOn = ''.
 * - fuzzy: stage를 0으로 돌리고 dueOn = today + reviewGapsDays[0].
 * - conceptReviews에 없는 개념(예전에 읽은 개념)은 stage 0에서 시작한 것으로 보고 위 규칙을 적용한다.
 * - readConceptIds에 없는 개념이면 받은 progress를 그대로 돌려준다.
 */
export function rateReview(
  progress: Progress,
  conceptId: string,
  rating: ReviewRating,
  config: ExamConfig,
  today: string,
): Progress {
  if (!progress.readConceptIds.includes(conceptId)) return progress
  const before = progress.conceptReviews[conceptId]?.stage ?? 0
  const stage = rating === 'remembered' ? before + 1 : 0
  return withReview(progress, conceptId, {
    stage,
    dueOn: dueAfter(stage, config, today),
    reviewedOn: today,
  })
}

/** 날이 바뀔 때마다 섞는 문제의 시작 위치를 옮기는 칸 수 */
const ROTATE_STEP = 7

/** 같은 id는 처음 것만 남긴다 */
function uniqueItems(questions: WrittenQuestion[]): WrittenQuestion[] {
  const seen = new Set<string>()
  return questions.filter(({ id }) => !seen.has(id) && seen.add(id))
}

/** 개념들에 이어진 필기 문제. 개념 순서 → items 순서, 겹치지 않게 */
function writtenFor(
  conceptIds: string[],
  concepts: Concept[],
  items: StudyItem[],
): WrittenQuestion[] {
  return uniqueItems(
    [...new Set(conceptIds)].flatMap((id) => {
      const concept = findConcept(concepts, id)
      return concept ? relatedItems(concept, items).written : []
    }),
  )
}

/** picked 뒤에 pool의 문제를 size개까지 채운다. 틀린 문제를 먼저, 나머지는 날 번호만큼 돌려서 담는다 */
function fillMixed(
  picked: WrittenQuestion[],
  pool: WrittenQuestion[],
  size: number,
  day: number,
  wrongIds: Set<string>,
): WrittenQuestion[] {
  const pickedIds = new Set(picked.map(({ id }) => id))
  const left = pool.filter(({ id }) => !pickedIds.has(id))
  const wrong = left.filter(({ id }) => wrongIds.has(id))
  const rest = left.filter(({ id }) => !wrongIds.has(id))
  const start = rest.length === 0 ? 0 : (day * ROTATE_STEP) % rest.length
  return [...picked, ...wrong, ...rest.slice(start), ...rest.slice(0, start)].slice(0, size)
}

/**
 * 그날의 문제(오늘의 문제)를 고른다. 필기 문제만, deletedIn2027인 것은 빼고, 겹치지 않게 고른다.
 * 개념과 문제는 relatedItems(src/lib/concepts.ts)의 규칙으로 잇는다(문제의 topic이 개념의 topics에 있으면 이어진 것).
 * 같은 입력이면 늘 같은 결과다(무작위를 쓰지 않는다).
 * - learn인 날(모두 quizSize개까지)
 *   1) 그날 개념에 이어진 문제를 개념 순서 → items 순서로 담는다. 많아도 quizSize의 절반(올림)까지만.
 *   2) 나머지 자리는 '앞선 날들의 개념'에 이어진 문제로 채운다. progress.wrongIds에 있는 문제를 먼저,
 *      그다음 남은 문제를 day 번호만큼 돌려서(시작 위치 = (day × 7) % 남은 문제 수) 차례로 담는다.
 *   3) 그래도 모자라면 1)에서 남긴 그날 문제로 채운다. 그래도 모자라면 있는 만큼만.
 * - recap인 날(모두 recapQuizSize개까지)
 *   1) 그 주 개념(day.conceptIds)에 이어진 문제 가운데 wrongIds에 있는 것을 먼저,
 *      그다음 남은 것을 learn인 날과 같은 방식으로 day 번호만큼 돌려서 담는다.
 *   2) 모자라면 앞선 주의 개념에 이어진 문제로 같은 방식으로 채운다.
 */
export function dayQuiz(
  day: RoadmapDay,
  days: RoadmapDay[],
  concepts: Concept[],
  items: StudyItem[],
  progress: Progress,
  config: ExamConfig,
): WrittenQuestion[] {
  const { quizSize, recapQuizSize } = config.roadmap
  const own = writtenFor(day.conceptIds, concepts, items)
  const earlierIds = days.filter((other) => other.day < day.day).flatMap((other) => other.conceptIds)
  const earlier = writtenFor(earlierIds, concepts, items)
  const wrongIds = new Set(progress.wrongIds)

  if (day.kind === 'recap') {
    const picked = fillMixed([], own, recapQuizSize, day.day, wrongIds)
    return fillMixed(picked, earlier, recapQuizSize, day.day, wrongIds)
  }
  const fromToday = own.slice(0, Math.ceil(quizSize / 2))
  const mixed = fillMixed(fromToday, earlier, quizSize, day.day, wrongIds)
  return uniqueItems([...mixed, ...own]).slice(0, quizSize)
}

/** 하루치 할 일 */
export interface DayPlan {
  day: RoadmapDay
  /** 오늘 복습할 개념 id (dueReviewIds) */
  reviewIds: string[]
  /** 오늘 이미 복습한 수 (reviewedTodayCount) */
  reviewedToday: number
  /** 오늘 새로 읽을 개념 id. recap인 날은 빈 배열 */
  newIds: string[]
  /** newIds 가운데 아직 읽지 않은 것 */
  unreadIds: string[]
  /** 오늘의 문제 (dayQuiz) */
  quiz: WrittenQuestion[]
  /** 그날을 끝낼 수 있는가: unreadIds가 비었는가 (복습은 건너뛸 수 있다) */
  canComplete: boolean
}

export function planDay(
  day: RoadmapDay,
  days: RoadmapDay[],
  concepts: Concept[],
  items: StudyItem[],
  progress: Progress,
  config: ExamConfig,
  today: string,
): DayPlan {
  const readIds = new Set(progress.readConceptIds)
  const newIds = day.kind === 'learn' ? day.conceptIds : []
  const unreadIds = newIds.filter((id) => !readIds.has(id))
  return {
    day,
    reviewIds: dueReviewIds(concepts, progress, config, today),
    reviewedToday: reviewedTodayCount(progress, today),
    newIds,
    unreadIds,
    quiz: dayQuiz(day, days, concepts, items, progress, config),
    canComplete: unreadIds.length === 0,
  }
}

/**
 * 지금 이 개념을 rating으로 표시하면 며칠 뒤에 다시 나오는지. 복습을 마치게 되면(더 나오지 않으면) null.
 * rateReview와 같은 규칙이다: 기억나면 다음 간격, 가물가물하면 첫 간격.
 */
export function nextReviewGapDays(
  progress: Progress,
  conceptId: string,
  rating: ReviewRating,
  config: ExamConfig,
): number | null {
  const before = progress.conceptReviews[conceptId]?.stage ?? 0
  const stage = rating === 'remembered' ? before + 1 : 0
  return config.roadmap.reviewGapsDays[stage] ?? null
}

/** 걸리는 시간 어림(분). 복습은 reviewIds 수, 새 개념은 newIds 수, 문제는 quiz 수에 minutesPer를 곱한다 */
export function estimateMinutes(
  plan: DayPlan,
  config: ExamConfig,
): { review: number; learn: number; quiz: number; total: number } {
  const { minutesPer } = config.roadmap
  const review = plan.reviewIds.length * minutesPer.review
  const learn = plan.newIds.length * minutesPer.concept
  const quiz = plan.quiz.length * minutesPer.question
  return { review, learn, quiz, total: review + learn + quiz }
}
