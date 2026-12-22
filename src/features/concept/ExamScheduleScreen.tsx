import { useEffect, useId, useRef, useState } from 'react'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { eventState, nextEvent, roundEvents, roundFits } from '../../lib/examSchedule'
import type { ExamRound, ExamSchedule } from '../../lib/examSchedule'
import type { RoadmapStatus } from '../../lib/roadmap'
import { FoldRow } from './FoldRow'
import { eventStateText, fitText, formatEventDate, writtenExamText } from './examText'
import { formatMonthDay } from './roadmapText'

interface ExamScheduleScreenProps {
  schedule: ExamSchedule
  status: RoadmapStatus
  today: string
}

/** 한 해의 시험 일정. 가장 가까운 일정 하나를 크게 보여 주고, 회차별 일정은 눌러서 펼친다 */
export function ExamScheduleScreen({ schedule, status, today }: ExamScheduleScreenProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const paceId = useId()
  const next = nextEvent(schedule, today)
  const [openRounds, setOpenRounds] = useState<number[]>(() => (next ? [next.round] : []))
  const fits = roundFits(schedule, status.expectedFinishOn ?? today, today)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const pace = (
    <Surface as="section" aria-labelledby={paceId} className="lg:p-5!">
      <SectionHeader id={paceId} title="내 속도" className="mb-2!" />
      <p className="font-semibold tabular-nums">
        {status.expectedFinishOn === null
          ? '개념을 모두 읽었어요'
          : `매일 하면 ${formatMonthDay(status.expectedFinishOn)}에 끝나요`}
      </p>
      {fits.length > 0 && (
        <ul className="mt-3 grid grid-cols-1 gap-1 text-sub text-ink-sub tabular-nums">
          {fits.map((fit) => (
            <li key={fit.round}>{fitText(fit)}</li>
          ))}
        </ul>
      )}
    </Surface>
  )

  return (
    <Columns aside={pace}>
      <PageHeader title={`${schedule.year}년 시험 일정`} titleRef={titleRef} />
      {next && (
        <Surface className="mb-3">
          <p className="text-sub font-medium text-ink-sub">
            제{next.round}회 {next.label}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 tabular-nums">
            <span className="text-display font-bold">{eventStateText(next, today)}</span>
            <span className="text-ink-sub">{formatEventDate(next)}</span>
          </p>
        </Surface>
      )}
      {schedule.verified ? (
        <p className="mb-6 text-sub text-pretty text-ink-sub">
          큐넷 공고({schedule.noticeNo})와 대조한 날짜예요.
        </p>
      ) : (
        <p className="mb-6 text-sub text-pretty text-ink-sub">
          공식 공고 확인 전 날짜예요. 접수 전에{' '}
          <a
            href={schedule.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold whitespace-nowrap text-accent underline underline-offset-2"
          >
            큐넷 시험일정
          </a>
          에서 확인해 주세요.
        </p>
      )}
      <Surface className="py-2! lg:py-3!">
        <ul className="divide-y divide-line">
          {schedule.rounds.map((round) => (
            <RoundSection
              key={round.round}
              round={round}
              today={today}
              open={openRounds.includes(round.round)}
              onToggle={() =>
                setOpenRounds((current) =>
                  current.includes(round.round)
                    ? current.filter((v) => v !== round.round)
                    : [...current, round.round],
                )
              }
            />
          ))}
        </ul>
      </Surface>
    </Columns>
  )
}

interface RoundSectionProps {
  round: ExamRound
  today: string
  open: boolean
  onToggle: () => void
}

function RoundSection({ round, today, open, onToggle }: RoundSectionProps) {
  const listId = useId()
  const events = roundEvents(round).map((event) => ({ event, state: eventState(event, today) }))
  const over = events.every(({ state }) => state === 'past')

  return (
    <li>
      <FoldRow
        open={open}
        controls={listId}
        onToggle={onToggle}
        title={`제${round.round}회`}
        aside={over ? <span className="text-ink-mute">끝남</span> : writtenExamText(round)}
      />
      {open && (
        <ul id={listId} className="pb-3">
          {events.map(({ event, state }) => (
            <li
              key={event.key}
              className={`flex flex-wrap items-baseline justify-between gap-x-4 py-2 ${
                state === 'past' ? 'text-ink-mute' : state === 'now' ? 'font-bold' : ''
              }`}
            >
              <span>{event.label}</span>
              <span className="tabular-nums">
                {formatEventDate(event)}
                {state !== 'upcoming' && (
                  <span className="sr-only">, {eventStateText(event, today)}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
