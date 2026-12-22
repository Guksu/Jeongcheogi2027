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

/** "끝남", "진행 중", "오늘", "D-27" */
export function eventStateText(event: ExamEvent, today: string): string {
  const state = eventState(event, today)
  if (state === 'past') return '끝남'
  if (state === 'upcoming') return `D-${daysUntil(event, today)}`
  if (event.from === today && (event.from === event.to || event.either)) return '오늘'
  return event.either ? '발표 기간' : '진행 중'
}

/** 로드맵이 끝나는 날과 그 회차의 필기 시험 첫날을 견준 한 줄 */
export function fitText(fit: RoundFit | undefined, allRead: boolean): string {
  if (!fit) return '필기 시험이 시작됐거나 끝났어요'
  if (allRead) return '개념을 모두 읽었어요'
  if (fit.spareDays > 0) return `매일 하면 필기 시험 ${fit.spareDays}일 전에 개념을 다 읽어요`
  return '매일 해도 필기 시험 전까지 개념을 다 읽기 어려워요'
}
