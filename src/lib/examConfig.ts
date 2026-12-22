import rawConfig from '../data/exam_config.json'
import type { ExamConfig, ExamYear } from './types'

export const examConfig: ExamConfig = rawConfig

/** 과목 id → 과목명. 모르는 id는 그대로 돌려준다 */
export function subjectName(subjectId: string, config: ExamConfig = examConfig): string {
  return config.written.subjects.find((s) => s.id === subjectId)?.name ?? subjectId
}

/** { year: 2024, round: 1 } → "2024년 1회" */
export function formatExamYear(examYear: ExamYear | null): string {
  return examYear ? `${examYear.year}년 ${examYear.round}회` : ''
}
