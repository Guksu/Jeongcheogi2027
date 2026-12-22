import { describe, expect, it } from 'vitest'
import { examConfig } from './examConfig'
import { DEFAULT_FILTER } from './questionBank'
import {
  answerQuestion,
  applyResultToProgress,
  elapsedSeconds,
  finishSession,
  formatClock,
  goTo,
  isRevealed,
  isTimeUp,
  remainingSeconds,
  scoredQuestions,
  selectQuestions,
  startSession,
  unansweredCount,
  wrongQuestions,
  type QuizMode,
  type QuizSession,
} from './quizSession'
import { timeLimitSeconds } from './scoring'
import { EMPTY_PROGRESS, type Progress } from './storage'
import type { WrittenQuestion } from './types'

/** 시작 시각. 값 자체에는 뜻이 없다 */
const START = 1_000_000

/** 정답이 1번인 문제 */
function question(id: string, overrides: Partial<WrittenQuestion> = {}): WrittenQuestion {
  return {
    id,
    type: 'written',
    sourceType: 'expected',
    examYear: null,
    subject: 'db',
    topic: '주제',
    deletedIn2027: false,
    question: '질문',
    choices: [{ text: '가' }, { text: '나' }, { text: '다' }, { text: '라' }],
    answer: 1,
    explanation: '해설',
    ...overrides,
  }
}

/** 문제 a, b, c로 시작한 세션 */
function start(mode: QuizMode, questions = [question('a'), question('b'), question('c')]) {
  return startSession(questions, mode, examConfig, START)
}

/** 여러 문제에 차례로 답한다 */
function answerAll(session: QuizSession, answers: Record<string, number>): QuizSession {
  return Object.entries(answers).reduce((s, [id, choice]) => answerQuestion(s, id, choice), session)
}

/** 시작하고 sec초가 지난 시각 */
function after(sec: number): number {
  return START + sec * 1000
}

function progress(overrides: Partial<Progress> = {}): Progress {
  return { ...EMPTY_PROGRESS, ...overrides }
}

function ids(questions: WrittenQuestion[]): string[] {
  return questions.map((q) => q.id)
}

/** 안쪽까지 얼려서, 함수가 원본을 바꾸려 하면 오류가 나게 한다 */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

describe('selectQuestions', () => {
  const all = [
    question('a'),
    question('past', { sourceType: 'past', examYear: { year: 2024, round: 1 } }),
    question('sw', { subject: 'sw-dev' }),
    question('deleted', { deletedIn2027: true }),
    question('b'),
  ]

  it('전체 범위는 필터에 맞는 문제를 순서대로 고른다', () => {
    expect(ids(selectQuestions(all, DEFAULT_FILTER, 'all', EMPTY_PROGRESS))).toEqual([
      'a',
      'past',
      'sw',
      'b',
    ])
  })

  it('출처·과목·제외 숨기기 필터를 모두 적용한다', () => {
    const pick = (filter: Partial<typeof DEFAULT_FILTER>) =>
      ids(selectQuestions(all, { ...DEFAULT_FILTER, ...filter }, 'all', EMPTY_PROGRESS))
    expect(pick({ sourceType: 'past' })).toEqual(['past'])
    expect(pick({ subject: 'sw-dev' })).toEqual(['sw'])
    expect(pick({ hideDeleted: false })).toHaveLength(5)
  })

  it('틀린 문제만: 기록 순서가 아니라 원래 문제 순서를 따른다', () => {
    const p = progress({ wrongIds: ['b', 'a'], bookmarks: ['sw'] })
    expect(ids(selectQuestions(all, DEFAULT_FILTER, 'wrong', p))).toEqual(['a', 'b'])
  })

  it('북마크한 문제만 고른다', () => {
    const p = progress({ wrongIds: ['a'], bookmarks: ['b', 'sw'] })
    expect(ids(selectQuestions(all, DEFAULT_FILTER, 'bookmarked', p))).toEqual(['sw', 'b'])
  })

  it('틀린 문제여도 필터에 맞지 않으면 뺀다', () => {
    const p = progress({ wrongIds: ['deleted', 'a', '없는-id'] })
    expect(ids(selectQuestions(all, DEFAULT_FILTER, 'wrong', p))).toEqual(['a'])
  })

  it('맞는 문제가 없으면 빈 배열이다', () => {
    expect(selectQuestions(all, DEFAULT_FILTER, 'wrong', EMPTY_PROGRESS)).toEqual([])
    expect(selectQuestions([], DEFAULT_FILTER, 'all', EMPTY_PROGRESS)).toEqual([])
  })
})

describe('startSession', () => {
  it('연습은 답이 비어 있고 제한 시간이 없다', () => {
    const questions = [question('a'), question('b')]
    expect(startSession(questions, 'practice', examConfig, START)).toEqual({
      mode: 'practice',
      questions,
      answers: {},
      currentIndex: 0,
      startedAt: START,
      timeLimitSec: null,
      finishedAt: null,
    })
  })

  it('모의고사는 문제 수에 맞는 제한 시간이 있다', () => {
    expect(start('mock').timeLimitSec).toBe(timeLimitSeconds(3, examConfig))
  })

  it('문제가 없는 모의고사는 제한 시간이 0초다', () => {
    expect(start('mock', []).timeLimitSec).toBe(0)
  })
})

describe('answerQuestion', () => {
  it('고른 답을 적는다 (1번과 4번 모두 고를 수 있다)', () => {
    expect(answerAll(start('practice'), { a: 1, b: 4 }).answers).toEqual({ a: 1, b: 4 })
  })

  it('끝난 세션에서는 무시한다', () => {
    for (const mode of ['practice', 'mock'] as const) {
      const done = finishSession(start(mode), after(10))
      expect(answerQuestion(done, 'a', 1)).toBe(done)
    }
  })

  it('세션에 없는 문제는 무시한다', () => {
    const session = start('practice')
    expect(answerQuestion(session, '없는-id', 1)).toBe(session)
  })

  it('1~4가 아닌 번호는 무시한다', () => {
    const session = start('mock')
    for (const choice of [0, 5, -1, 1.5, NaN]) {
      expect(answerQuestion(session, 'a', choice)).toBe(session)
    }
  })

  it('연습에서는 이미 답한 문제를 바꿀 수 없다', () => {
    const session = answerQuestion(start('practice'), 'a', 2)
    expect(answerQuestion(session, 'a', 1)).toBe(session)
  })

  it('모의고사에서는 끝내기 전까지 바꿀 수 있다', () => {
    const session = answerQuestion(start('mock'), 'a', 2)
    expect(answerQuestion(session, 'a', 1).answers).toEqual({ a: 1 })
  })

  it('모의고사에서 같은 답을 다시 고르면 받은 세션을 그대로 돌려준다', () => {
    const session = answerQuestion(start('mock'), 'a', 2)
    expect(answerQuestion(session, 'a', 2)).toBe(session)
  })

  it("문제 id가 'constructor'여도 안 푼 문제로 본다", () => {
    const session = start('practice', [question('constructor')])
    expect(unansweredCount(session)).toBe(1)
    expect(answerQuestion(session, 'constructor', 1).answers).toEqual({ constructor: 1 })
  })
})

describe('goTo', () => {
  it('보고 있는 문제를 옮긴다', () => {
    expect(goTo(start('practice'), 1).currentIndex).toBe(1)
  })

  it('범위를 벗어나면 처음이나 마지막 문제로 맞춘다', () => {
    const middle = goTo(start('practice'), 1)
    expect(goTo(middle, -1).currentIndex).toBe(0)
    expect(goTo(middle, 3).currentIndex).toBe(2)
  })

  it('문제가 없으면 0이다', () => {
    expect(goTo(start('practice', []), 5).currentIndex).toBe(0)
  })

  it('자리가 그대로면 받은 세션을 그대로 돌려준다', () => {
    const session = start('practice')
    expect(goTo(session, 0)).toBe(session)
    expect(goTo(session, -1)).toBe(session)
  })

  it('끝난 뒤에도 문제를 옮겨 볼 수 있다', () => {
    expect(goTo(finishSession(start('mock'), after(10)), 2).currentIndex).toBe(2)
  })
})

describe('finishSession', () => {
  it('끝낸 시각을 적는다', () => {
    expect(finishSession(start('practice'), after(10)).finishedAt).toBe(after(10))
    expect(finishSession(start('mock'), after(10)).finishedAt).toBe(after(10))
  })

  it('이미 끝났으면 그대로 돌려준다', () => {
    const done = finishSession(start('practice'), after(10))
    expect(finishSession(done, after(20))).toBe(done)
  })

  it('제한 시간을 넘겨 끝내면 제한 시간이 끝난 시각으로 적는다', () => {
    const session = start('mock')
    const limit = timeLimitSeconds(3, examConfig)
    expect(finishSession(session, after(limit + 60)).finishedAt).toBe(after(limit))
  })

  it('연습은 오래 걸려도 끝낸 시각을 그대로 적는다', () => {
    expect(finishSession(start('practice'), after(100_000)).finishedAt).toBe(after(100_000))
  })
})

describe('elapsedSeconds', () => {
  it('지난 시간을 초로 내림한다', () => {
    const session = start('practice')
    expect(elapsedSeconds(session, START)).toBe(0)
    expect(elapsedSeconds(session, START + 1999)).toBe(1)
  })

  it('시계가 시작 시각보다 앞서도 0이다', () => {
    expect(elapsedSeconds(start('practice'), START - 5000)).toBe(0)
  })

  it('끝난 세션은 끝낸 시각까지만 센다', () => {
    const done = finishSession(start('practice'), after(10))
    expect(elapsedSeconds(done, after(100))).toBe(10)
  })
})

describe('remainingSeconds', () => {
  const limit = timeLimitSeconds(3, examConfig)

  it('연습은 null이다', () => {
    expect(remainingSeconds(start('practice'), after(10))).toBeNull()
  })

  it('제한 시간에서 지난 시간을 뺀다', () => {
    expect(remainingSeconds(start('mock'), START)).toBe(limit)
    expect(remainingSeconds(start('mock'), after(10))).toBe(limit - 10)
  })

  it('제한 시간을 넘겨도 0이다', () => {
    expect(remainingSeconds(start('mock'), after(limit + 10))).toBe(0)
  })

  it('끝난 세션은 끝낸 때의 남은 시간에서 멈춘다', () => {
    const done = finishSession(start('mock'), after(10))
    expect(remainingSeconds(done, after(limit))).toBe(limit - 10)
  })
})

describe('isTimeUp', () => {
  const limit = timeLimitSeconds(3, examConfig)

  it('남은 시간이 0이 되는 순간부터 true다', () => {
    const session = start('mock')
    expect(isTimeUp(session, after(limit) - 1)).toBe(false)
    expect(isTimeUp(session, after(limit))).toBe(true)
    expect(isTimeUp(session, after(limit + 10))).toBe(true)
  })

  it('이미 끝냈으면 false다', () => {
    const done = finishSession(start('mock'), after(limit))
    expect(isTimeUp(done, after(limit + 10))).toBe(false)
  })

  it('연습은 항상 false다', () => {
    expect(isTimeUp(start('practice'), after(100_000))).toBe(false)
  })
})

describe('isRevealed', () => {
  it('연습은 답한 문제만 보여 준다', () => {
    const session = answerQuestion(start('practice'), 'a', 2)
    expect(isRevealed(session, 'a')).toBe(true)
    expect(isRevealed(session, 'b')).toBe(false)
  })

  it('모의고사는 푸는 중에 답한 문제도 보여 주지 않는다', () => {
    const session = answerQuestion(start('mock'), 'a', 1)
    expect(isRevealed(session, 'a')).toBe(false)
    expect(isRevealed(session, 'b')).toBe(false)
  })

  it('끝난 세션은 안 푼 문제도 보여 준다', () => {
    expect(isRevealed(finishSession(start('practice'), after(10)), 'b')).toBe(true)
    expect(isRevealed(finishSession(start('mock'), after(10)), 'b')).toBe(true)
  })
})

describe('unansweredCount', () => {
  it('답하지 않은 문제를 센다', () => {
    expect(unansweredCount(start('mock'))).toBe(3)
    expect(unansweredCount(answerAll(start('mock'), { a: 1, b: 2 }))).toBe(1)
  })

  it('문제가 없으면 0이다', () => {
    expect(unansweredCount(start('mock', []))).toBe(0)
  })
})

describe('scoredQuestions와 wrongQuestions', () => {
  it('모의고사는 전체를 채점하고 안 푼 문제도 틀린 것으로 센다', () => {
    const session = answerAll(start('mock'), { b: 1, a: 2 })
    expect(ids(scoredQuestions(session))).toEqual(['a', 'b', 'c'])
    expect(ids(wrongQuestions(session))).toEqual(['a', 'c'])
  })

  it('연습은 답한 문제만 출제 순서대로 채점한다', () => {
    const session = answerAll(start('practice'), { c: 2, b: 1, a: 3 })
    expect(ids(scoredQuestions(session))).toEqual(['a', 'b', 'c'])
    expect(ids(wrongQuestions(session))).toEqual(['a', 'c'])
  })

  it('연습을 중간에 끝내면 안 푼 문제는 채점에서 빠진다', () => {
    const session = finishSession(answerAll(start('practice'), { b: 2 }), after(10))
    expect(ids(scoredQuestions(session))).toEqual(['b'])
    expect(ids(wrongQuestions(session))).toEqual(['b'])
  })

  it('문제가 없으면 둘 다 비어 있다', () => {
    expect(scoredQuestions(start('mock', []))).toEqual([])
    expect(wrongQuestions(start('mock', []))).toEqual([])
  })
})

describe('applyResultToProgress', () => {
  it('틀린 문제는 기존 순서 뒤에 겹치지 않게 넣고, 맞힌 문제는 뺀다', () => {
    const session = finishSession(answerAll(start('mock'), { a: 2, b: 1, c: 3 }), after(10))
    const before = progress({ wrongIds: ['c', 'b', '다른-문제'] })
    expect(applyResultToProgress(before, session).wrongIds).toEqual(['c', '다른-문제', 'a'])
  })

  it('모의고사에서 안 푼 문제는 틀린 문제로 넣는다', () => {
    const session = finishSession(answerAll(start('mock'), { a: 1, b: 1 }), after(10))
    expect(applyResultToProgress(EMPTY_PROGRESS, session).wrongIds).toEqual(['c'])
  })

  it('연습에서 안 푼 문제는 기록을 건드리지 않는다', () => {
    const session = finishSession(answerAll(start('practice'), { a: 1 }), after(10))
    const before = progress({ wrongIds: ['a', 'b'] })
    expect(applyResultToProgress(before, session).wrongIds).toEqual(['b'])
  })

  it('북마크와 헷갈린 카드는 그대로 둔다', () => {
    const session = finishSession(answerAll(start('mock'), { a: 1 }), after(10))
    const before = progress({ bookmarks: ['a', 'b'], confusedCardIds: ['card-1'] })
    expect(applyResultToProgress(before, session)).toMatchObject({
      bookmarks: ['a', 'b'],
      confusedCardIds: ['card-1'],
    })
  })
})

describe('원본 불변', () => {
  it('어떤 함수도 받은 문제·세션·기록을 바꾸지 않는다', () => {
    const questions = freeze([question('a'), question('b')])
    const before = freeze(progress({ wrongIds: ['b'], bookmarks: ['a'] }))
    selectQuestions(questions, DEFAULT_FILTER, 'wrong', before)

    const started = freeze(startSession(questions, 'mock', examConfig, START))
    const answered = freeze(answerQuestion(started, 'a', 2))
    const changed = freeze(answerQuestion(answered, 'a', 3))
    const moved = freeze(goTo(changed, 1))
    const done = freeze(finishSession(moved, after(10)))
    applyResultToProgress(before, done)

    expect(started).toMatchObject({ answers: {}, currentIndex: 0, finishedAt: null })
    expect(started.answers).toEqual({})
    expect(answered.answers).toEqual({ a: 2 })
    expect(moved.finishedAt).toBeNull()
    expect(before.wrongIds).toEqual(['b'])
  })
})

describe('formatClock', () => {
  it('1시간 미만은 MM:SS다', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(309)).toBe('05:09')
    expect(formatClock(59 * 60 + 59)).toBe('59:59')
  })

  it('1시간부터는 H:MM:SS다', () => {
    expect(formatClock(3600)).toBe('1:00:00')
    expect(formatClock(3909)).toBe('1:05:09')
    expect(formatClock(7200)).toBe('2:00:00')
  })

  it('소수는 내림하고 음수는 0으로 본다', () => {
    expect(formatClock(59.9)).toBe('00:59')
    expect(formatClock(-1)).toBe('00:00')
  })
})
