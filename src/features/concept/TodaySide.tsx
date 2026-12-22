import { useId } from 'react'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { groupByWeek } from '../../lib/roadmap'
import type { RoadmapDay, RoadmapStatus } from '../../lib/roadmap'
import type { Progress } from '../../lib/storage'
import { TodayIcon } from './TodayIcon'
import { dayState, dayStateLabel } from './roadmapText'
import type { NowLabel } from './roadmapText'

interface TodaySideProps {
  days: RoadmapDay[]
  progress: Progress
  status: RoadmapStatus
  nowLabel: NowLabel
}

/** 오늘 공부의 옆 칸. 이번 주의 날들 */
export function TodaySide({ days, progress, status, nowLabel }: TodaySideProps) {
  const weekId = useId()
  const weeks = groupByWeek(days)
  const week = weeks.find((w) => w.week === status.current?.week) ?? weeks.at(-1)

  if (!week) return null

  return (
    <Surface as="section" aria-labelledby={weekId} className="lg:p-5!">
      <SectionHeader id={weekId} title="이번 주" aside={`${week.week}주차`} />
      <ol className="grid grid-cols-7 gap-1">
        {week.days.map((day) => {
          const state = dayState(day, progress, status)
          const recap = day.kind === 'recap'
          return (
            <li
              key={day.day}
              aria-current={state === 'now' ? 'step' : undefined}
              className={`rounded-xl py-2 text-center ${
                state === 'now' ? 'bg-accent-soft text-accent' : 'text-ink-sub'
              }`}
            >
              <span className="sr-only">
                {day.day}일째, {dayStateLabel(state, nowLabel)}
                {recap && ', 정리하는 날'}
              </span>
              <span
                aria-hidden="true"
                className={`block text-sub tabular-nums ${state === 'now' ? 'font-bold' : ''}`}
              >
                {day.day}
              </span>
              <span
                aria-hidden="true"
                className="flex h-5 items-center justify-center text-caption whitespace-nowrap"
              >
                {state === 'done' ? (
                  <TodayIcon name="check" className="size-4 text-accent" />
                ) : state === 'now' ? (
                  <span className="font-semibold">{nowLabel}</span>
                ) : (
                  recap && '정리'
                )}
              </span>
            </li>
          )
        })}
      </ol>
    </Surface>
  )
}
