import { describe, expect, it } from 'vitest'
import { examConfig } from './examConfig'
import { scoreWritten, timeLimitSeconds, type AnswerSheet } from './scoring'
import type { WrittenQuestion } from './types'

/** 정답이 1번인 문제를 과목별로 n개 만든다 */
function questions(subject: string, count: number): WrittenQuestion[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${subject}-${i + 1}`,
    type: 'written' as const,
    sourceType: 'expected' as const,
    examYear: null,
    subject,
    topic: '주제',
    deletedIn2027: false,
    question: '질문',
    choices: [{ text: '가' }, { text: '나' }, { text: '다' }, { text: '라' }],
    answer: 1,
    explanation: '해설',
  }))
}

/** 앞에서부터 correct개는 맞히고 나머지는 틀린 답안지 */
function sheet(list: WrittenQuestion[], correct: number): AnswerSheet {
  return Object.fromEntries(list.map((q, i) => [q.id, i < correct ? 1 : 2]))
}

describe('scoreWritten', () => {
  it('과목당 20문항에서 8개를 맞히면 과락이 아니다 (40%)', () => {
    const db = questions('db', 20)
    const report = scoreWritten(db, sheet(db, 8), examConfig)
    expect(report.subjects[0]).toMatchObject({ correct: 8, total: 20, percent: 40, status: 'ok' })
  })

  it('과목당 20문항에서 7개를 맞히면 과락이다 (35%)', () => {
    const db = questions('db', 20)
    const report = scoreWritten(db, sheet(db, 7), examConfig)
    expect(report.subjects[0]).toMatchObject({ percent: 35, status: 'fail' })
    expect(report.hasFail).toBe(true)
    expect(report.passed).toBe(false)
  })

  it('평균이 60% 이상이어도 과락 과목이 있으면 불합격이다', () => {
    const sw = questions('sw-dev', 20)
    const db = questions('db', 20)
    const answers = { ...sheet(sw, 20), ...sheet(db, 7) }
    const report = scoreWritten([...sw, ...db], answers, examConfig)
    expect(report.percent).toBe(67.5)
    expect(report.meetsAverage).toBe(true)
    expect(report.passed).toBe(false)
  })

  it('과락이 없어도 평균이 60% 미만이면 불합격이다', () => {
    const sw = questions('sw-dev', 20)
    const db = questions('db', 20)
    const answers = { ...sheet(sw, 10), ...sheet(db, 10) }
    const report = scoreWritten([...sw, ...db], answers, examConfig)
    expect(report.hasFail).toBe(false)
    expect(report.meetsAverage).toBe(false)
    expect(report.passed).toBe(false)
  })

  it('80문항에서 과락 없이 48개를 맞히면 합격이다', () => {
    const all = examConfig.written.subjects.flatMap((s) => questions(s.id, 20))
    const answers = Object.assign({}, ...examConfig.written.subjects.map((s) => sheet(questions(s.id, 20), 12)))
    const report = scoreWritten(all, answers, examConfig)
    expect(report).toMatchObject({ total: 80, correct: 48, percent: 60, passed: true })
  })

  it('문제 수가 적은 과목은 판정을 보류한다', () => {
    const db = questions('db', 3)
    const report = scoreWritten(db, sheet(db, 0), examConfig)
    expect(report.subjects[0].status).toBe('insufficient')
    expect(report.hasFail).toBe(false)
  })

  it('안 푼 문제는 틀린 것으로 센다', () => {
    const db = questions('db', 10)
    const report = scoreWritten(db, { 'db-1': 1 }, examConfig)
    expect(report.subjects[0]).toMatchObject({ correct: 1, total: 10 })
  })

  it('과목은 설정 순서대로 나오고 문제가 없는 과목은 빠진다', () => {
    const list = [...questions('info-sys', 5), ...questions('sw-dev', 5)]
    const report = scoreWritten(list, {}, examConfig)
    expect(report.subjects.map((s) => s.subjectId)).toEqual(['sw-dev', 'info-sys'])
  })

  it('문제가 하나도 없으면 합격이 아니다', () => {
    const report = scoreWritten([], {}, examConfig)
    expect(report).toMatchObject({ total: 0, percent: 0, passed: false })
  })
})

describe('timeLimitSeconds', () => {
  it('80문항이면 2시간이다', () => {
    expect(timeLimitSeconds(80, examConfig)).toBe(120 * 60)
  })

  it('문제 수에 맞춰 줄어든다 (문항당 1분 30초)', () => {
    expect(timeLimitSeconds(10, examConfig)).toBe(15 * 60)
  })
})
