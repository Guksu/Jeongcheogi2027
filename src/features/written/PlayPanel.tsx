import type { ReactNode } from 'react'
import { ProgressBar } from '../../components/ProgressBar'
import { Surface } from '../../components/Surface'
import { unansweredCount } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'
import { QuestionNav } from './QuestionNav'
import { clockView } from './clock'

interface PlayPanelProps {
  session: QuizSession
  now: number
  onGoTo: (index: number) => void
  /** 넓은 화면에서 번호판 아래에 두는 끝내기 버튼 */
  finishButton: ReactNode
}

/**
 * 문제 옆 칸. 푼 문제 수와 시간, 번호판, 끝내기 버튼을 모아 둔다.
 * 좁은 화면에서는 문제 아래에 놓이고 번호판만 보인다.
 */
export function PlayPanel({ session, now, onGoTo, finishButton }: PlayPanelProps) {
  const clock = clockView(session, now)
  const total = session.questions.length
  const answered = total - unansweredCount(session)

  return (
    // 문제가 많아도 시간과 끝내기 버튼이 늘 보이게 면의 높이를 화면에 맞추고 번호만 스크롤한다.
    // 처음에는 풀이 머리 한 줄(약 5rem) 아래에서 시작하므로 그만큼 더 뺀다
    <Surface className="lg:flex lg:flex-col lg:[@media(min-height:501px)]:max-h-[calc(100dvh-var(--app-header)-8rem)]">
      <div className="mb-4 shrink-0 max-lg:hidden">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-caption text-ink-mute">푼 문제</dt>
            <dd className="text-title-4 font-bold tabular-nums">
              {answered} / {total}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-ink-mute">{clock.label}</dt>
            <dd className={`text-title-4 font-bold tabular-nums ${clock.isLow ? 'text-bad' : ''}`}>
              {clock.value}
            </dd>
          </div>
        </dl>
        <ProgressBar label="푼 문제" value={answered} max={total} className="mt-3" />
      </div>

      <QuestionNav session={session} onGoTo={onGoTo} />

      <div className="mt-4 shrink-0 max-lg:hidden">{finishButton}</div>
    </Surface>
  )
}
