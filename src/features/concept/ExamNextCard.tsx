import { daysUntil, eventState, examSchedule, nextEvent } from '../../lib/examSchedule'
import type { ExamEvent } from '../../lib/examSchedule'
import { eventStateText } from './examText'

/** 칩에 들어가는 짧은 이름 */
const SHORT_LABEL: Record<ExamEvent['key'], string> = {
  writtenApply: '필기 접수',
  writtenExam: '필기 시험',
  writtenResult: '필기 발표',
  documentSubmit: '서류 제출',
  practicalApply: '실기 접수',
  practicalExam: '실기 시험',
  finalResult: '최종 발표',
}

interface ExamNextCardProps {
  today: string
  onShow: () => void
}

/** 오늘 공부 머리의 가장 가까운 시험 일정 칩. 누르면 시험 일정 화면으로 간다 */
export function ExamNextCard({ today, onShow }: ExamNextCardProps) {
  const event = nextEvent(examSchedule, today)
  if (!event) return null

  const stateText = eventStateText(event, today)
  const spokenState =
    eventState(event, today) === 'upcoming' ? `${daysUntil(event, today)}일 남음` : stateText

  return (
    // 위아래 여백을 당겨 제목 첫 줄과 가운데를 맞춘다
    <button
      type="button"
      onClick={onShow}
      className="-my-1 min-h-11 rounded-full bg-surface px-3 text-sub font-medium whitespace-nowrap text-ink-sub tabular-nums hover:bg-fill-strong"
    >
      <span aria-hidden="true">
        {SHORT_LABEL[event.key]} <span className="font-bold text-ink">{stateText}</span>
      </span>
      <span className="sr-only">
        제{event.round}회 {event.label}, {spokenState}, 시험 일정 보기
      </span>
    </button>
  )
}
