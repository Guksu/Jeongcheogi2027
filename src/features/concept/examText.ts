import { daysUntil, eventState } from '../../lib/examSchedule'
import type { ExamEvent, RoundFit } from '../../lib/examSchedule'
import { formatMonthDay } from './roadmapText'

/** "1월 18일 ~ 21일", "2월 12일 ~ 3월 2일", "3월 10일", "6월 4일 또는 11일" */
export function formatEventDate(event: ExamEvent): string {
  if (event.from === event.to) return formatMonthDay(event.from)
  const sameMonth = event.from.slice(0, 7) === event.to.slice(0, 7)
  const to = sameMonth ? `${Number(event.to.slice(8))}일` : formatMonthDay(event.to)
  return `${formatMonthDay(event.from)}${event.either ? ' 또는 ' : ' ~ '}${to}`
}

/** "지남", "진행 중", "오늘", "27일 뒤" */
export function eventStateText(event: ExamEvent, today: string): string {
  const state = eventState(event, today)
  if (state === 'past') return '지남'
  if (state === 'upcoming') return `${daysUntil(event, today)}일 뒤`
  if (event.from === today && (event.from === event.to || event.either)) return '오늘'
  return event.either ? '발표 기간' : '진행 중'
}

/** 로드맵이 끝나는 날과 그 회차의 필기 시험 첫날을 견준 한 줄 */
export function fitText(fit: RoundFit | undefined, allRead: boolean): string {
  if (!fit) return '필기 시험이 시작됐거나 끝났어요'
  if (allRead) return '개념을 한 바퀴 다 읽었어요'
  if (fit.spareDays > 0) return `개념을 한 바퀴 읽고 ${fit.spareDays}일 뒤에 필기 시험이 시작돼요`
  return '지금 속도로는 필기 시험이 시작될 때까지 개념을 다 읽지 못해요'
}
