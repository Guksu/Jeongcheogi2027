import type { ExamConfig, WrittenQuestion } from './types'

/** 문제 id → 고른 선지 번호(1~4). 안 푼 문제는 들어 있지 않다 */
export type AnswerSheet = Record<string, number>

/**
 * 과목 판정
 * - ok: 과락 기준 이상
 * - fail: 과락 (정답률이 기준 미만)
 * - insufficient: 문제 수가 적어 판정을 보류
 */
export type SubjectStatus = 'ok' | 'fail' | 'insufficient'

export interface SubjectScore {
  subjectId: string
  name: string
  total: number
  correct: number
  /** 정답률 (0~100, 소수 첫째 자리까지). 문제가 없으면 0 */
  percent: number
  status: SubjectStatus
}

export interface ScoreReport {
  subjects: SubjectScore[]
  total: number
  correct: number
  percent: number
  /** 과락인 과목이 하나라도 있는지 */
  hasFail: boolean
  /** 전체 정답률이 합격 기준 이상인지 */
  meetsAverage: boolean
  /** 과락이 없고 전체 정답률도 기준 이상인지 */
  passed: boolean
}

function toPercent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 1000) / 10
}

/**
 * 과목별 점수와 과락 여부를 계산한다. 안 푼 문제는 틀린 것으로 센다.
 * 과목 순서는 시험 설정의 과목 순서를 따르고, 문제가 없는 과목은 결과에서 뺀다.
 */
export function scoreWritten(
  questions: WrittenQuestion[],
  answers: AnswerSheet,
  config: ExamConfig,
): ScoreReport {
  const { subjects, subjectFailBelowPercent, passAveragePercent, minQuestionsForVerdict } =
    config.written

  const subjectScores: SubjectScore[] = []
  for (const subject of subjects) {
    const mine = questions.filter((q) => q.subject === subject.id)
    if (mine.length === 0) continue

    const correct = mine.filter((q) => answers[q.id] === q.answer).length
    const percent = toPercent(correct, mine.length)
    let status: SubjectStatus = 'ok'
    if (mine.length < minQuestionsForVerdict) status = 'insufficient'
    else if (percent < subjectFailBelowPercent) status = 'fail'

    subjectScores.push({
      subjectId: subject.id,
      name: subject.name,
      total: mine.length,
      correct,
      percent,
      status,
    })
  }

  const total = subjectScores.reduce((sum, s) => sum + s.total, 0)
  const correct = subjectScores.reduce((sum, s) => sum + s.correct, 0)
  const percent = toPercent(correct, total)
  const hasFail = subjectScores.some((s) => s.status === 'fail')
  const meetsAverage = total > 0 && percent >= passAveragePercent

  return {
    subjects: subjectScores,
    total,
    correct,
    percent,
    hasFail,
    meetsAverage,
    passed: !hasFail && meetsAverage,
  }
}

/** 모의고사 제한 시간(초). 실제 시험의 문항당 시간을 문제 수에 맞춰 줄인다 */
export function timeLimitSeconds(questionCount: number, config: ExamConfig): number {
  const fullCount = config.written.subjects.reduce((sum, s) => sum + s.questionCount, 0)
  if (fullCount === 0) return 0
  const secondsPerQuestion = (config.written.durationMinutes * 60) / fullCount
  return Math.round(questionCount * secondsPerQuestion)
}
