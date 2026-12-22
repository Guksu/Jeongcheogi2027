import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { elapsedSeconds, formatClock, remainingSeconds } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'

/** 남은 시간이 (제한 시간 × 비율)과 최대 초 가운데 작은 값 이하가 되면 알린다 */
const LOW_TIME_RATIO = 0.2
const LOW_TIME_MAX_SECONDS = 300

interface PlayHeaderProps {
  session: QuizSession
  now: number
}

/** 풀이 화면 위에 붙어 있는 진행 표시와 시계 */
export function PlayHeader({ session, now }: PlayHeaderProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const remaining = remainingSeconds(session, now)
  const isLow =
    remaining !== null &&
    session.timeLimitSec !== null &&
    remaining <= Math.min(LOW_TIME_MAX_SECONDS, session.timeLimitSec * LOW_TIME_RATIO)

  return (
    <div className="sticky top-0 z-10 -mx-4 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">
          {session.mode === 'practice' ? '연습' : '모의고사'}{' '}
          <span className="tabular-nums">
            {session.currentIndex + 1} / {session.questions.length}
          </span>
        </h2>
        <p className={`tabular-nums ${isLow ? 'font-semibold text-red-700' : 'text-zinc-600'}`}>
          {remaining === null
            ? `지난 시간 ${formatClock(elapsedSeconds(session, now))}`
            : `남은 시간 ${formatClock(remaining)}`}
        </p>
      </div>
      {/* 시계는 매초 바뀌므로 읽어 주지 않고, 이 문장만 한 번 읽어 준다 */}
      <p role="status" className="text-sm font-semibold text-red-700">
        {isLow && '시간이 얼마 남지 않았습니다. 끝나면 자동으로 제출됩니다.'}
      </p>
    </div>
  )
}
