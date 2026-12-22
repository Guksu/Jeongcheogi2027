import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { elapsedSeconds, formatClock, remainingSeconds } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'

/** 남은 시간이 (제한 시간 × 비율)과 최대 초 가운데 작은 값 이하가 되면 알린다 */
const LOW_TIME_RATIO = 0.2
const LOW_TIME_MAX_SECONDS = 300

interface PlayHeaderProps {
  session: QuizSession
  now: number
  onQuit: () => void
}

/** 풀이 화면 위에 붙어 있는 진행 표시, 시계, 그만두기 */
export function PlayHeader({ session, now, onQuit }: PlayHeaderProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const remaining = remainingSeconds(session, now)
  const isLow =
    remaining !== null &&
    session.timeLimitSec !== null &&
    remaining <= Math.min(LOW_TIME_MAX_SECONDS, session.timeLimitSec * LOW_TIME_RATIO)

  return (
    <div className="sticky top-0 z-10 -mx-4 bg-page px-4 pt-1 pb-3">
      {/* 좁은 화면에서는 진행 막대와 시계를 둘째 줄로 내린다 */}
      <div className="flex flex-wrap items-center gap-x-4">
        <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">
          {session.mode === 'practice' ? '연습' : '모의고사'}{' '}
          <span className="tabular-nums">
            {session.currentIndex + 1} / {session.questions.length}
          </span>
        </h2>
        <div className="flex items-center gap-3 max-sm:order-last max-sm:basis-full sm:flex-1">
          <ProgressBar
            label="문제 진행"
            value={session.currentIndex + 1}
            max={session.questions.length}
            className="flex-1"
          />
          <p
            className={`shrink-0 text-sm tabular-nums ${
              isLow ? 'font-semibold text-bad' : 'text-ink-sub'
            }`}
          >
            {remaining === null
              ? `지난 시간 ${formatClock(elapsedSeconds(session, now))}`
              : `남은 시간 ${formatClock(remaining)}`}
          </p>
        </div>
        <Button variant="text" className="-mr-2 ml-auto shrink-0" onClick={onQuit}>
          그만두기
        </Button>
      </div>
      {/* 시계는 매초 바뀌므로 읽어 주지 않고, 이 문장만 한 번 읽어 준다 */}
      <p role="status" className="text-sm font-semibold text-bad">
        {isLow && '시간이 얼마 남지 않았습니다. 끝나면 자동으로 제출됩니다.'}
      </p>
    </div>
  )
}
