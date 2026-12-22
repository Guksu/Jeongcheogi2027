import { useId } from 'react'
import { Button } from '../../components/Button'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { examSchedule, nextEvent } from '../../lib/examSchedule'
import { eventStateText, formatEventDate } from './examText'

interface ExamNextCardProps {
  today: string
  onShow: () => void
}

/** 오늘 공부 옆 칸의 가장 가까운 시험 일정 한 줄 */
export function ExamNextCard({ today, onShow }: ExamNextCardProps) {
  const headingId = useId()
  const event = nextEvent(examSchedule, today)
  if (!event) return null

  return (
    <Surface as="section" aria-labelledby={headingId} className="lg:p-5!">
      <SectionHeader
        id={headingId}
        title="다음 시험 일정"
        aside={eventStateText(event, today)}
        className="mb-2!"
      />
      <p className="font-semibold">
        제{event.round}회 {event.label}
      </p>
      <p className="mt-1 text-sub text-ink-sub tabular-nums">
        {formatEventDate(event)}
        {!examSchedule.verified && ' · 공식 공고 확인 전'}
      </p>
      <Button variant="text" className="mt-2 -ml-2" onClick={onShow}>
        시험 일정 보기
      </Button>
    </Surface>
  )
}
