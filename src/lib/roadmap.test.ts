import { afterEach, describe, expect, it, vi } from 'vitest'
import { builtinConcepts, orderConcepts } from './concepts'
import { examConfig } from './examConfig'
import { builtinItems } from './builtinItems'
import {
  addDays,
  buildRoadmap,
  completeDay,
  dateKey,
  dayQuiz,
  daysBetween,
  dueReviewIds,
  estimateMinutes,
  groupByWeek,
  isDayDone,
  markConceptRead,
  nextReviewGapDays,
  planDay,
  rateReview,
  reviewedTodayCount,
  roadmapStatus,
  type RoadmapDay,
} from './roadmap'
import { EMPTY_PROGRESS, type ConceptReview, type Progress } from './storage'
import type { Concept, ExamConfig, RoadmapConfig, StudyItem, WrittenQuestion } from './types'

/** 안쪽까지 얼려서, 함수가 원본을 바꾸려 하면 오류가 나게 한다 */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

const TODAY = '2027-01-10'

/** 이론 과목 't', 날마다 과목 'd'인 가짜 설정 */
function configOf(roadmap: Partial<RoadmapConfig> = {}): ExamConfig {
  return freeze({
    ...examConfig,
    written: {
      ...examConfig.written,
      subjects: [
        { id: 'd', name: '날마다', questionCount: 1, units: ['가'] },
        { id: 't', name: '이론', questionCount: 1, units: ['가', '나'] },
      ],
    },
    roadmap: {
      dailySubject: 'd',
      theoryPerDay: 2,
      dailyPerDay: 1,
      recapEvery: 3,
      reviewGapsDays: [1, 3, 7],
      maxReviewsPerDay: 3,
      quizSize: 5,
      recapQuizSize: 6,
      minutesPer: { review: 1, concept: 10, question: 2 },
      ...roadmap,
    },
  })
}

const config = configOf()

/** topics는 id와 같은 이름 하나 */
function concept(id: string, overrides: Partial<Concept> = {}): Concept {
  return {
    id,
    subject: id.startsWith('d') ? 'd' : 't',
    unit: '가',
    title: id,
    summary: '요약',
    steps: [],
    topics: [id],
    ...overrides,
  }
}

function conceptsOf(...ids: string[]): Concept[] {
  return freeze(ids.map((id) => concept(id)))
}

function written(id: string, topic: string, deletedIn2027 = false): WrittenQuestion {
  return {
    id,
    type: 'written',
    sourceType: 'expected',
    examYear: null,
    subject: 't',
    topic,
    deletedIn2027,
    question: '질문',
    choices: ['가', '나', '다', '라'].map((text) => ({ text, why: '이유' })),
    answer: 1,
    explanation: '해설',
  }
}

/** topic마다 count개씩: 't1' → 't1-1', 't1-2' … */
function questionsFor(topic: string, count: number): WrittenQuestion[] {
  return Array.from({ length: count }, (_, index) => written(`${topic}-${index + 1}`, topic))
}

function progress(overrides: Partial<Progress> = {}): Progress {
  return freeze({ ...EMPTY_PROGRESS, ...overrides })
}

function review(overrides: Partial<ConceptReview> = {}): ConceptReview {
  return { stage: 0, dueOn: TODAY, reviewedOn: '', ...overrides }
}

function ids(items: { id: string }[]): string[] {
  return items.map((item) => item.id)
}

function dayAt(days: RoadmapDay[], day: number): RoadmapDay {
  const found = days.find((other) => other.day === day)
  if (!found) throw new Error(`${day}일째가 없습니다`)
  return found
}

describe('buildRoadmap', () => {
  it('기본 데이터로 배우는 날 42일과 정리하는 날 7일을 만든다', () => {
    const days = buildRoadmap(builtinConcepts, examConfig)
    expect(days).toHaveLength(49)
    expect(days.map((day) => day.day)).toEqual(Array.from({ length: 49 }, (_, i) => i + 1))
    expect(days.filter((day) => day.kind === 'learn')).toHaveLength(42)
    expect(days.filter((day) => day.kind === 'recap').map((day) => day.day)).toEqual([
      7, 14, 21, 28, 35, 42, 49,
    ])
    expect(days.at(-1)?.kind).toBe('recap')
  })

  it('기본 데이터의 모든 개념이 배우는 날에 정확히 한 번씩 나온다', () => {
    const learned = buildRoadmap(builtinConcepts, examConfig)
      .filter((day) => day.kind === 'learn')
      .flatMap((day) => day.conceptIds)
    expect(learned).toHaveLength(builtinConcepts.length)
    expect([...learned].sort()).toEqual(ids(builtinConcepts).sort())
  })

  it('두 줄은 저마다 orderConcepts 순서를 지킨다', () => {
    const learned = buildRoadmap(builtinConcepts, examConfig)
      .filter((day) => day.kind === 'learn')
      .flatMap((day) => day.conceptIds)
    const ordered = orderConcepts(builtinConcepts, examConfig)
    for (const isDaily of [true, false]) {
      const line = ids(
        ordered.filter((c) => (c.subject === examConfig.roadmap.dailySubject) === isDaily),
      )
      expect(learned.filter((id) => line.includes(id))).toEqual(line)
    }
  })

  it('정리하는 날에는 그 주에 읽은 개념이 모두 들어간다', () => {
    for (const { days } of groupByWeek(buildRoadmap(builtinConcepts, examConfig))) {
      const learned = days.filter((day) => day.kind === 'learn').flatMap((day) => day.conceptIds)
      expect(days.at(-1)).toMatchObject({ kind: 'recap', conceptIds: learned })
    }
  })

  it('이론을 먼저 놓고, 날마다 줄이 먼저 떨어지면 이론으로 채운다', () => {
    const concepts = conceptsOf('d1', 't1', 't2', 't3', 't4', 't5')
    expect(buildRoadmap(concepts, config)).toEqual([
      { day: 1, week: 1, kind: 'learn', conceptIds: ['t1', 't2', 'd1'] },
      { day: 2, week: 1, kind: 'learn', conceptIds: ['t3', 't4', 't5'] },
      { day: 3, week: 1, kind: 'recap', conceptIds: ['t1', 't2', 'd1', 't3', 't4', 't5'] },
    ])
  })

  it('이론 줄이 먼저 떨어지면 날마다 줄로 채우고, 남은 것이 모자라면 있는 만큼만 넣는다', () => {
    const concepts = conceptsOf('d1', 'd2', 'd3', 'd4', 'd5', 'd6', 't1', 't2', 't3')
    expect(buildRoadmap(concepts, config).map((day) => day.conceptIds)).toEqual([
      ['t1', 't2', 'd1'],
      ['t3', 'd2', 'd3'],
      ['t1', 't2', 'd1', 't3', 'd2', 'd3'],
      ['d4', 'd5', 'd6'],
      ['d4', 'd5', 'd6'],
    ])
  })

  it('마지막 배우는 날 뒤에 정리하는 날을 붙이고 주차를 센다', () => {
    const days = buildRoadmap(conceptsOf('t1', 't2', 't3', 't4', 't5', 't6', 't7'), config)
    expect(days.map(({ day, week, kind }) => [day, week, kind])).toEqual([
      [1, 1, 'learn'],
      [2, 1, 'learn'],
      [3, 1, 'recap'],
      [4, 2, 'learn'],
      [5, 2, 'recap'],
    ])
    expect(days[4]?.conceptIds).toEqual(['t7'])
  })

  it('한 줄만 있어도 하루 개념 수를 채운다', () => {
    for (const line of [
      ['t1', 't2', 't3', 't4'],
      ['d1', 'd2', 'd3', 'd4'],
    ]) {
      expect(buildRoadmap(conceptsOf(...line), config).map((day) => day.conceptIds)).toEqual([
        line.slice(0, 3),
        line.slice(3),
        line,
      ])
    }
  })

  it('개념이 없으면 빈 배열이다', () => {
    expect(buildRoadmap([], config)).toEqual([])
  })

  it('배우는 날이 생길 수 없는 설정이면 끝없이 돌지 않고 빈 배열이다', () => {
    const concepts = conceptsOf('t1')
    expect(buildRoadmap(concepts, configOf({ theoryPerDay: 0, dailyPerDay: 0 }))).toEqual([])
    expect(buildRoadmap(concepts, configOf({ recapEvery: 1 }))).toEqual([])
    expect(buildRoadmap(concepts, configOf({ recapEvery: 0 }))).toEqual([])
  })
})

describe('groupByWeek', () => {
  it('순서를 지키며 주차별로 묶는다', () => {
    const days = buildRoadmap(conceptsOf('t1', 't2', 't3', 't4', 't5', 't6', 't7'), config)
    expect(groupByWeek(days)).toEqual([
      { week: 1, days: days.slice(0, 3) },
      { week: 2, days: days.slice(3) },
    ])
    expect(groupByWeek([])).toEqual([])
  })
})

describe('날짜', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('현지 날짜를 두 자리로 채워 적는다', () => {
    expect(dateKey(new Date(2027, 0, 5, 0, 0))).toBe('2027-01-05')
    expect(dateKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
    expect(dateKey(new Date(2026, 11, 31))).toBe('2026-12-31')
  })

  it('달과 해를 넘기고 거꾸로도 간다', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2027-01-01', 0)).toBe('2027-01-01')
    expect(addDays('2027-01-01', 365)).toBe('2028-01-01')
  })

  it('윤년의 2월 29일을 센다', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2028-02-29', 1)).toBe('2028-03-01')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
  })

  it('두 날짜 사이의 날 수를 센다', () => {
    expect(daysBetween('2027-01-01', '2027-01-01')).toBe(0)
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
    expect(daysBetween('2027-01-02', '2026-12-30')).toBe(-3)
  })

  it('서머타임이 있는 곳에서도 하루씩 빠짐없이 간다', () => {
    vi.stubEnv('TZ', 'America/New_York')
    // 시간대가 정말 바뀌었는지: 겨울과 여름의 UTC 차이가 다르다
    expect(new Date(2027, 0, 1).getTimezoneOffset()).not.toBe(
      new Date(2027, 6, 1).getTimezoneOffset(),
    )
    let key = '2027-01-01'
    for (let i = 0; i < 365; i += 1) {
      expect(key).toBe(dateKey(new Date(2027, 0, 1 + i)))
      const next = addDays(key, 1)
      expect(daysBetween(key, next)).toBe(1)
      key = next
    }
    expect(key).toBe('2028-01-01')
  })
})

describe('isDayDone, completeDay', () => {
  it('끝낸 날짜를 적는다', () => {
    const before = progress({ bookmarks: ['a'], roadmapDoneOn: { 1: '2027-01-09' } })
    const after = completeDay(before, 2, TODAY)
    expect(after).toEqual({ ...before, roadmapDoneOn: { 1: '2027-01-09', 2: TODAY } })
    expect(isDayDone(before, 2)).toBe(false)
    expect(isDayDone(after, 2)).toBe(true)
  })

  it('이미 끝낸 날은 날짜를 덮어쓰지 않고 그대로 돌려준다', () => {
    const before = progress({ roadmapDoneOn: { 1: '2027-01-09' } })
    expect(completeDay(before, 1, TODAY)).toBe(before)
  })
})

describe('roadmapStatus', () => {
  // 배우는 날 1·2·4, 정리하는 날 3·5
  const days = freeze(buildRoadmap(conceptsOf('t1', 't2', 't3', 't4', 't5', 't6', 't7'), config))

  it('처음에는 1일째이고, 오늘부터 세어 끝나는 날을 어림한다', () => {
    expect(roadmapStatus(days, progress(), TODAY)).toEqual({
      current: days[0],
      doneCount: 0,
      total: 5,
      finishedToday: false,
      expectedFinishOn: '2027-01-14',
    })
  })

  it('오늘 하루치를 끝냈으면 내일부터 센다', () => {
    expect(roadmapStatus(days, progress({ roadmapDoneOn: { 1: TODAY } }), TODAY)).toEqual({
      current: days[1],
      doneCount: 1,
      total: 5,
      finishedToday: true,
      expectedFinishOn: '2027-01-14',
    })
  })

  it('쉬었다 오면 끝나는 날이 뒤로 밀린다', () => {
    const status = roadmapStatus(days, progress({ roadmapDoneOn: { 1: '2027-01-05' } }), TODAY)
    expect(status).toMatchObject({ finishedToday: false, expectedFinishOn: '2027-01-13' })
  })

  it('건너뛴 날이 있으면 가장 앞의 것을 지금 할 날로 본다', () => {
    const done = progress({ roadmapDoneOn: { 1: '2027-01-05', 3: '2027-01-06' } })
    expect(roadmapStatus(days, done, TODAY)).toMatchObject({ current: days[1], doneCount: 2 })
  })

  it('로드맵에 없는 날 번호는 세지 않는다', () => {
    expect(roadmapStatus(days, progress({ roadmapDoneOn: { 99: TODAY } }), TODAY)).toMatchObject({
      doneCount: 0,
      finishedToday: false,
    })
  })

  it('모두 끝냈으면 지금 할 날도 끝나는 날도 없다', () => {
    const roadmapDoneOn = Object.fromEntries(days.map(({ day }) => [day, '2027-01-05']))
    expect(roadmapStatus(days, progress({ roadmapDoneOn }), TODAY)).toEqual({
      current: null,
      doneCount: 5,
      total: 5,
      finishedToday: false,
      expectedFinishOn: null,
    })
  })
})

describe('markConceptRead', () => {
  it('읽으면 첫 복습을 예약한다', () => {
    expect(markConceptRead(progress(), 't1', true, config, TODAY)).toEqual(
      progress({
        readConceptIds: ['t1'],
        conceptReviews: { t1: { stage: 0, dueOn: '2027-01-11', reviewedOn: '' } },
      }),
    )
  })

  it('이미 있는 복습 상태는 그대로 두고, 달라질 것이 없으면 같은 참조를 돌려준다', () => {
    const conceptReviews = { t1: review({ stage: 2 }) }
    const before = progress({ readConceptIds: ['t1'], conceptReviews })
    expect(markConceptRead(before, 't1', true, config, TODAY)).toBe(before)
    const unread = progress({ conceptReviews })
    expect(markConceptRead(unread, 't1', true, config, TODAY)).toEqual(before)
  })

  it('예전에 읽은 개념에 다시 읽음 표시를 하면 복습만 예약한다', () => {
    const before = progress({ readConceptIds: ['t1'] })
    const after = markConceptRead(before, 't1', true, config, TODAY)
    expect(after.readConceptIds).toEqual(['t1'])
    expect(after.conceptReviews.t1?.dueOn).toBe('2027-01-11')
  })

  it('표시를 지우면 복습 상태도 지운다', () => {
    const before = progress({
      readConceptIds: ['t1', 't2'],
      conceptReviews: { t1: review(), t2: review() },
    })
    expect(markConceptRead(before, 't1', false, config, TODAY)).toEqual(
      progress({ readConceptIds: ['t2'], conceptReviews: { t2: review() } }),
    )
    expect(markConceptRead(before, 't3', false, config, TODAY)).toBe(before)
  })
})

describe('dueReviewIds, reviewedTodayCount', () => {
  const concepts = conceptsOf('t1', 't2', 't3', 't4', 't5', 'd1')

  it('이른 날짜부터, 같은 날짜면 개념 순서로 돌려준다', () => {
    const before = progress({
      readConceptIds: ['t3', 't2', 't1', 'd1'],
      conceptReviews: {
        t1: review(),
        t2: review({ dueOn: '2027-01-08' }),
        t3: review({ dueOn: '2026-12-31' }),
        d1: review(),
      },
    })
    const wide = configOf({ maxReviewsPerDay: 10 })
    // d는 설정에서 t보다 앞선 과목이다
    expect(dueReviewIds(concepts, before, wide, TODAY)).toEqual(['t3', 't2', 'd1', 't1'])
  })

  it('복습 상태가 없는 예전 개념은 오늘 복습할 것으로 본다', () => {
    const before = progress({
      readConceptIds: ['t1', 't2', 't3'],
      conceptReviews: { t2: review(), t3: review({ dueOn: '2027-01-09' }) },
    })
    expect(dueReviewIds(concepts, before, config, TODAY)).toEqual(['t3', 't1', 't2'])
  })

  it('아직 날짜가 안 된 것, 복습을 마친 것, 읽지 않은 것, 없는 개념은 뺀다', () => {
    const before = progress({
      readConceptIds: ['t1', 't2', 'gone'],
      conceptReviews: { t1: review({ dueOn: '2027-01-11' }), t2: review({ dueOn: '' }), t3: review() },
    })
    expect(dueReviewIds(concepts, before, config, TODAY)).toEqual([])
  })

  it('상한에서 오늘 이미 복습한 수를 뺀다', () => {
    const done = review({ dueOn: '2027-01-13', reviewedOn: TODAY })
    const reviewed = (count: number) =>
      progress({
        readConceptIds: ids(concepts),
        conceptReviews: Object.fromEntries(['t1', 't2', 't3', 't4'].slice(0, count).map((id) => [id, done])),
      })
    expect(reviewedTodayCount(reviewed(2), TODAY)).toBe(2)
    expect(reviewedTodayCount(reviewed(2), '2027-01-11')).toBe(0)
    expect(dueReviewIds(concepts, reviewed(0), config, TODAY)).toEqual(['d1', 't1', 't2'])
    expect(dueReviewIds(concepts, reviewed(2), config, TODAY)).toEqual(['d1'])
    expect(dueReviewIds(concepts, reviewed(3), config, TODAY)).toEqual([])
    expect(dueReviewIds(concepts, reviewed(4), config, TODAY)).toEqual([])
  })
})

describe('rateReview', () => {
  it('기억나면 간격을 늘려 가고, 끝까지 가면 복습을 마친다', () => {
    let current = markConceptRead(progress(), 't1', true, config, '2027-01-01')
    const seen: (ConceptReview | undefined)[] = []
    for (const today of ['2027-01-02', '2027-01-05', '2027-01-12']) {
      current = freeze(rateReview(current, 't1', 'remembered', config, today))
      seen.push(current.conceptReviews.t1)
    }
    expect(seen).toEqual([
      { stage: 1, dueOn: '2027-01-05', reviewedOn: '2027-01-02' },
      { stage: 2, dueOn: '2027-01-12', reviewedOn: '2027-01-05' },
      { stage: 3, dueOn: '', reviewedOn: '2027-01-12' },
    ])
  })

  it('가물가물하면 처음 간격부터 다시 한다', () => {
    const before = progress({ readConceptIds: ['t1'], conceptReviews: { t1: review({ stage: 2 }) } })
    expect(rateReview(before, 't1', 'fuzzy', config, TODAY).conceptReviews.t1).toEqual({
      stage: 0,
      dueOn: '2027-01-11',
      reviewedOn: TODAY,
    })
  })

  it('복습 상태가 없는 예전 개념은 처음 단계에서 시작한다', () => {
    const before = progress({ readConceptIds: ['t1'] })
    expect(rateReview(before, 't1', 'remembered', config, TODAY).conceptReviews.t1).toEqual({
      stage: 1,
      dueOn: '2027-01-13',
      reviewedOn: TODAY,
    })
    expect(rateReview(before, 't1', 'fuzzy', config, TODAY).conceptReviews.t1).toEqual({
      stage: 0,
      dueOn: '2027-01-11',
      reviewedOn: TODAY,
    })
  })

  it('읽지 않은 개념이면 그대로 돌려준다', () => {
    const before = progress({ conceptReviews: { t1: review() } })
    expect(rateReview(before, 't1', 'remembered', config, TODAY)).toBe(before)
  })
})

describe('dayQuiz', () => {
  // 하루에 개념 하나: 1일째 t1, 2일째 t2, 3일째 정리, 4일째 t3, 5일째 t4, 6일째 정리
  const single = configOf({ theoryPerDay: 1, dailyPerDay: 0 })
  const concepts = conceptsOf('t1', 't2', 't3', 't4')
  const days = freeze(buildRoadmap(concepts, single))
  const quiz = (day: number, items: StudyItem[], wrongIds: string[] = []) =>
    ids(dayQuiz(dayAt(days, day), days, concepts, freeze(items), progress({ wrongIds }), single))

  it('앞선 날이 없는 1일째는 그날 문제만으로 채운다', () => {
    expect(quiz(1, [...questionsFor('t1', 7), ...questionsFor('t2', 3)])).toEqual([
      't1-1',
      't1-2',
      't1-3',
      't1-4',
      't1-5',
    ])
    expect(quiz(1, questionsFor('t1', 2))).toEqual(['t1-1', 't1-2'])
  })

  it('그날 문제는 절반(올림)까지만 담고 나머지는 앞선 문제를 날 번호만큼 돌려 채운다', () => {
    // 남은 문제 5개, 시작 위치 (2 × 7) % 5 = 4
    const items = [...questionsFor('t1', 5), ...questionsFor('t2', 5)]
    expect(quiz(2, items)).toEqual(['t2-1', 't2-2', 't2-3', 't1-5', 't1-1'])
  })

  it('앞선 문제 가운데 틀린 문제를 먼저 담는다', () => {
    // 틀린 문제를 뺀 4개에서 시작 위치 14 % 4 = 2
    const items = [...questionsFor('t1', 5), ...questionsFor('t2', 5)]
    expect(quiz(2, items, ['t1-3', 't3-1'])).toEqual(['t2-1', 't2-2', 't2-3', 't1-3', 't1-4'])
  })

  it('앞선 문제가 모자라면 남긴 그날 문제로 채운다', () => {
    const items = [...questionsFor('t1', 1), ...questionsFor('t2', 9)]
    expect(quiz(2, items)).toEqual(['t2-1', 't2-2', 't2-3', 't1-1', 't2-4'])
  })

  it('그날 개념에 이어진 문제가 없으면 앞선 문제만, 그것도 없으면 빈 배열이다', () => {
    expect(quiz(2, questionsFor('t1', 2)).sort()).toEqual(['t1-1', 't1-2'])
    expect(quiz(2, questionsFor('t3', 2))).toEqual([])
    expect(quiz(3, [])).toEqual([])
  })

  it('2027에 빠진 문제와 필기가 아닌 문제는 내지 않는다', () => {
    const card: StudyItem = {
      ...written('card', 't1'),
      type: 'card',
      cardKind: 'theory',
      answer: '정답',
      keywords: [],
      chosungHint: '',
      analogy: '',
    }
    expect(quiz(1, [written('old', 't1', true), card, written('ok', 't1')])).toEqual(['ok'])
  })

  it('정리하는 날은 그 주 문제를 틀린 것부터 담고, 모자라면 앞선 주에서 채운다', () => {
    const items = ['t1', 't2', 't3', 't4'].flatMap((topic) => questionsFor(topic, 2))
    // 이번 주: 틀린 t4-1, 남은 3개는 42 % 3 = 0부터. 앞선 주: 틀린 t2-2, 남은 3개는 0부터
    expect(quiz(6, items, ['t2-2', 't4-1'])).toEqual([
      't4-1',
      't3-1',
      't3-2',
      't4-2',
      't2-2',
      't1-1',
    ])
    // 3일째: 이번 주 8개에서 시작 위치 21 % 8 = 5
    const many = [...questionsFor('t1', 4), ...questionsFor('t2', 4)]
    expect(quiz(3, many)).toEqual(['t2-2', 't2-3', 't2-4', 't1-1', 't1-2', 't1-3'])
  })

  it('여러 개념에 이어진 문제도 한 번만 낸다', () => {
    const shared = freeze([
      concept('t1', { topics: ['함께'] }),
      concept('t2', { topics: ['함께', 't2'] }),
    ])
    const sharedDays = buildRoadmap(shared, single)
    const items = [...questionsFor('함께', 3), ...questionsFor('t2', 3)]
    for (const day of sharedDays) {
      const picked = ids(dayQuiz(day, sharedDays, shared, items, progress(), single))
      expect(new Set(picked).size).toBe(picked.length)
    }
  })

  it('기본 데이터의 모든 날에서 상한을 넘지 않고, 겹치지 않고, 늘 같은 결과를 낸다', () => {
    const all = buildRoadmap(builtinConcepts, examConfig)
    const record = progress({
      wrongIds: ids(builtinItems.filter((item) => item.type === 'written')).slice(0, 20),
    })
    for (const day of all) {
      const pick = () => dayQuiz(day, all, builtinConcepts, builtinItems, record, examConfig)
      const picked = pick()
      const { quizSize, recapQuizSize } = examConfig.roadmap
      expect(picked.length).toBeLessThanOrEqual(day.kind === 'recap' ? recapQuizSize : quizSize)
      expect(new Set(ids(picked)).size).toBe(picked.length)
      expect(picked.some((question) => question.deletedIn2027)).toBe(false)
      expect(pick()).toEqual(picked)
    }
  })
})

describe('planDay, estimateMinutes', () => {
  const concepts = conceptsOf('t1', 't2', 'd1', 't3')
  const days = freeze(buildRoadmap(concepts, config))
  const items = freeze(questionsFor('t1', 2))
  const plan = (day: number, record: Progress) =>
    planDay(dayAt(days, day), days, concepts, items, record, config, TODAY)

  it('배우는 날의 할 일을 모으고 시간을 어림한다', () => {
    const record = progress({
      readConceptIds: ['t1', 't3'],
      conceptReviews: { t1: review({ dueOn: '2027-01-13', reviewedOn: TODAY }) },
    })
    const result = plan(1, record)
    expect(result).toEqual({
      day: days[0],
      reviewIds: ['t3'],
      reviewedToday: 1,
      newIds: ['t1', 't2', 'd1'],
      unreadIds: ['t2', 'd1'],
      quiz: items,
      canComplete: false,
    })
    expect(estimateMinutes(result, config)).toEqual({ review: 1, learn: 30, quiz: 4, total: 35 })
  })

  it('새 개념을 모두 읽으면 복습이 남아도 끝낼 수 있다', () => {
    const result = plan(1, progress({ readConceptIds: ['t1', 't2', 'd1'] }))
    expect(result.reviewIds).toHaveLength(3)
    expect(result.canComplete).toBe(true)
  })

  it('정리하는 날에는 새 개념이 없고 바로 끝낼 수 있다', () => {
    const result = plan(3, progress())
    expect(result).toMatchObject({ newIds: [], unreadIds: [], canComplete: true })
    expect(estimateMinutes(result, config)).toEqual({ review: 0, learn: 0, quiz: 4, total: 4 })
  })
})

describe('nextReviewGapDays', () => {
  it('rateReview가 정할 다음 복습까지의 날 수와 같다', () => {
    let current = markConceptRead(progress(), 't1', true, config, '2027-01-01')
    for (const today of ['2027-01-02', '2027-01-05', '2027-01-12']) {
      for (const rating of ['remembered', 'fuzzy'] as const) {
        const gap = nextReviewGapDays(current, 't1', rating, config)
        const dueOn = rateReview(current, 't1', rating, config, today).conceptReviews.t1.dueOn
        expect(gap === null ? '' : addDays(today, gap)).toBe(dueOn)
      }
      current = rateReview(current, 't1', 'remembered', config, today)
    }
  })

  it('가물가물하면 늘 첫 간격이고, 마지막 간격까지 기억나면 null', () => {
    const gaps = config.roadmap.reviewGapsDays
    const last = progress({ readConceptIds: ['t1'], conceptReviews: { t1: review({ stage: gaps.length - 1 }) } })
    expect(nextReviewGapDays(last, 't1', 'fuzzy', config)).toBe(gaps[0])
    expect(nextReviewGapDays(last, 't1', 'remembered', config)).toBeNull()
  })
})
