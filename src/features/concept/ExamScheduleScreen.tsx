import { useEffect, useId, useRef } from 'react'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { eventState, roundEvents, roundFits } from '../../lib/examSchedule'
import type { ExamRound, ExamSchedule, RoundFit } from '../../lib/examSchedule'
import type { RoadmapStatus } from '../../lib/roadmap'
import { RoadmapProgress } from './RoadmapProgress'
import { eventStateText, fitText, formatEventDate } from './examText'

interface ExamScheduleScreenProps {
  schedule: ExamSchedule
  status: RoadmapStatus
  today: string
}

/** 한 해의 시험 일정. 회차마다 일정 여섯 가지와, 지금 속도로 필기 시험에 맞출 수 있는지를 보여 준다 */
export function ExamScheduleScreen({ schedule, status, today }: ExamScheduleScreenProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const paceId = useId()
  const allRead = status.expectedFinishOn === null
  const fits = roundFits(schedule, status.expectedFinishOn ?? today, today)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const pace = (
    <Surface as="section" aria-labelledby={paceId} className="lg:p-5!">
      <SectionHeader id={paceId} title="내 진도" className="mb-2!" />
      <RoadmapProgress status={status} />
    </Surface>
  )

  return (
    <Columns aside={pace}>
      <PageHeader
        title={`${schedule.year}년 시험 일정`}
        subtitle={`정보처리기사 · 1년에 ${schedule.rounds.length}번`}
        titleRef={titleRef}
      />
      {!schedule.verified && (
        <div className="mb-6 text-sub text-pretty text-ink-sub">
          <p className="font-semibold text-ink">아직 공식 공고로 확인하지 못한 날짜예요.</p>
          <p className="mt-1">
            다른 자료에서 옮긴 것이라 틀릴 수 있어요. 최종 합격자 발표일은 두 날짜 중 하루예요. 접수하기
            전에{' '}
            <a
              href={schedule.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold whitespace-nowrap text-accent underline underline-offset-2"
            >
              큐넷 시험일정
            </a>
            에서 꼭 확인해 주세요.
          </p>
        </div>
      )}
      <div className="grid grid-cols-1 gap-3">
        {schedule.rounds.map((round) => (
          <RoundSection
            key={round.round}
            round={round}
            fit={fits.find((f) => f.round === round.round)}
            allRead={allRead}
            today={today}
          />
        ))}
      </div>
    </Columns>
  )
}

interface RoundSectionProps {
  round: ExamRound
  fit: RoundFit | undefined
  allRead: boolean
  today: string
}

function RoundSection({ round, fit, allRead, today }: RoundSectionProps) {
  const headingId = useId()
  return (
    <Surface as="section" aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={`제${round.round}회`}
        caption={fitText(fit, allRead)}
      />
      <ul>
        {roundEvents(round).map((event) => {
          const state = eventState(event, today)
          return (
            <li
              key={event.key}
              className={`flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0 ${
                state === 'past' ? 'text-ink-mute' : ''
              }`}
            >
              <span className={state === 'now' ? 'font-bold' : 'font-medium'}>{event.label}</span>
              <span className="flex items-baseline gap-3 tabular-nums">
                <span>{formatEventDate(event)}</span>
                <span
                  className={`min-w-16 text-right text-sub ${
                    state === 'now' ? 'font-semibold text-accent' : 'text-ink-sub'
                  } ${state === 'past' ? 'text-ink-mute!' : ''}`}
                >
                  {eventStateText(event, today)}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </Surface>
  )
}
