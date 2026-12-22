import rawSchedule from '../data/exam_schedule.json'
import { daysBetween } from './roadmap'

/**
 * 한 해의 정보처리기사 시험 일정과, 그 일정을 오늘·로드맵과 견주는 규칙.
 * 날짜는 모두 'YYYY-MM-DD'(현지 날짜)다. 기간은 [첫날, 마지막 날].
 */

export type DateRange = [from: string, to: string]

/** 한 회차의 일정 */
export interface ExamRound {
  round: number
  writtenApply: DateRange
  writtenExam: DateRange
  writtenResult: string
  /** 응시자격 서류 제출. 필기 시험 첫날에 시작해 필기 발표 뒤까지 이어진다 */
  documentSubmit: DateRange
  practicalApply: DateRange
  /** 필답형 실기 시험일 하루 (공고의 실기 시험 기간이 아니다) */
  practicalExam: string
  /** 최종 합격자 발표 (중앙채점 종목의 2차 발표일) */
  finalResult: string
}

export interface ExamSchedule {
  year: number
  /** 큐넷 공고 원문과 대조했는지 */
  verified: boolean
  /** 공고 번호. "제2026-195호" */
  noticeNo: string
  source: string
  note: string
  sourceUrl: string
  rounds: ExamRound[]
}

export const examSchedule = rawSchedule as unknown as ExamSchedule

/** 일정 한 줄. 하루짜리(실기 시험, 발표)는 from과 to가 같다 */
export interface ExamEvent {
  round: number
  key:
    | 'writtenApply'
    | 'writtenExam'
    | 'writtenResult'
    | 'documentSubmit'
    | 'practicalApply'
    | 'practicalExam'
    | 'finalResult'
  label: string
  from: string
  to: string
}

const EVENT_LABEL: Record<ExamEvent['key'], string> = {
  writtenApply: '필기 원서접수',
  writtenExam: '필기 시험',
  writtenResult: '필기 합격 예정자 발표',
  documentSubmit: '응시자격 서류 제출',
  practicalApply: '실기 원서접수',
  practicalExam: '실기 시험',
  finalResult: '최종 합격자 발표',
}

const EVENT_ORDER: ExamEvent['key'][] = [
  'writtenApply',
  'writtenExam',
  'writtenResult',
  'documentSubmit',
  'practicalApply',
  'practicalExam',
  'finalResult',
]

/** 한 회차의 일정을 끝나는 날 순서대로. 서류 제출은 필기 발표와 실기 원서접수 사이에 온다 */
export function roundEvents(round: ExamRound): ExamEvent[] {
  return EVENT_ORDER.map((key) => {
    const value = round[key]
    const [from, to] = typeof value === 'string' ? [value, value] : value
    return { round: round.round, key, label: EVENT_LABEL[key], from, to }
  })
}

/** 모든 회차의 일정을 시작일 순서대로 */
export function allEvents(schedule: ExamSchedule): ExamEvent[] {
  return schedule.rounds
    .flatMap(roundEvents)
    .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
}

/** 지나갔는가(past) / 지금 그 기간인가(now) / 아직인가(upcoming) */
export function eventState(event: ExamEvent, today: string): 'past' | 'now' | 'upcoming' {
  if (today > event.to) return 'past'
  return today >= event.from ? 'now' : 'upcoming'
}

/**
 * 아직 끝나지 않은 일정 가운데 가장 가까운 것. 모두 지났으면 null.
 * 서류 제출은 뺀다. 필기 시험 첫날부터 필기 발표 뒤까지 이어져, 넣으면 그 사이의 필기 발표를 가린다.
 */
export function nextEvent(schedule: ExamSchedule, today: string): ExamEvent | null {
  return (
    allEvents(schedule).find(
      (event) => event.key !== 'documentSubmit' && eventState(event, today) !== 'past',
    ) ?? null
  )
}

/** 그 일정의 시작까지 남은 날 수. 이미 시작했으면 0 */
export function daysUntil(event: ExamEvent, today: string): number {
  return Math.max(0, daysBetween(today, event.from))
}

export interface RoundFit {
  round: number
  /** 필기 시험 첫날 */
  examFrom: string
  /**
   * 로드맵이 끝나는 날부터 필기 시험 첫날까지의 날 수.
   * 양수면 시험 전에 그만큼 여유가 있고, 0이나 음수면 시험이 시작될 때까지 로드맵이 끝나지 않는다.
   */
  spareDays: number
}

/**
 * 지금 속도로 로드맵이 끝나는 날(finishOn)을 회차별 필기 시험 첫날과 견준다.
 * 필기 시험이 이미 시작됐거나 지난 회차는 뺀다.
 */
export function roundFits(schedule: ExamSchedule, finishOn: string, today: string): RoundFit[] {
  return schedule.rounds
    .filter((round) => round.writtenExam[0] > today)
    .map((round) => ({
      round: round.round,
      examFrom: round.writtenExam[0],
      spareDays: daysBetween(finishOn, round.writtenExam[0]),
    }))
}
