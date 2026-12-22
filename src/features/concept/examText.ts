import { daysUntil, eventState } from '../../lib/examSchedule'
import type { ExamEvent, ExamRound, RoundFit } from '../../lib/examSchedule'
import { formatMonthDay } from './roadmapText'

/** "1월 18일 ~ 21일", "2월 12일 ~ 3월 2일", "3월 10일", "6월 4일 또는 11일" */
export function formatEventDate(event: ExamEvent): string {
  if (event.from === event.to) return formatMonthDay(event.from)
  const sameMonth = event.from.slice(0, 7) === event.to.slice(0, 7)
  const to = sameMonth ? `${Number(event.to.slice(8))}일` : formatMonthDay(event.to)
  return `${formatMonthDay(event.from)}${event.either ? ' 또는 ' : ' ~ '}${to}`
}

/** "끝남", "진행 중", "오늘", "D-27" */
export function eventStateText(event: ExamEvent, today: string): string {
  const state = eventState(event, today)
  if (state === 'past') return '끝남'
  if (state === 'upcoming') return `D-${daysUntil(event, today)}`
  if (event.from === today && (event.from === event.to || event.either)) return '오늘'
  return event.either ? '발표 기간' : '진행 중'
}

/** 접어 둔 회차 줄에 적는 필기 시험 첫날. "필기 2월 12일 ~" */
export function writtenExamText(round: ExamRound): string {
  return `필기 ${formatMonthDay(round.writtenExam[0])} ~`
}

/** "1회 필기 · 4일 여유", "1회 필기 · 시간이 모자라요" */
export function fitText(fit: RoundFit): string {
  return `${fit.round}회 필기 · ${fit.spareDays > 0 ? `${fit.spareDays}일 여유` : '시간이 모자라요'}`
}
