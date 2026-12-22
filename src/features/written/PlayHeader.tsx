import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import type { QuizSession } from '../../lib/quizSession'
import { clockView } from './clock'

interface PlayHeaderProps {
  session: QuizSession
  now: number
  onQuit: () => void
}

/**
 * 풀이 화면의 머리. 좁은 화면에서는 위에 붙어 진행 막대와 시계를 함께 보여 준다.
 * 넓은 화면에서는 그 둘이 옆 칸(PlayPanel)에 있으므로 숨기고, 옆 칸과 겹치지 않게 고정도 푼다.
 */
export function PlayHeader({ session, now, onQuit }: PlayHeaderProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const clock = clockView(session, now)

  return (
    <div className="sticky top-(--app-header) z-10 -mx-4 bg-page px-4 pt-1 pb-3 lg:static lg:mx-0 lg:px-0 lg:pt-0">
      {/* 좁은 화면에서는 진행 막대와 시계를 둘째 줄로 내린다 */}
      <div className="flex flex-wrap items-center gap-x-4">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-semibold outline-none lg:text-title-4 lg:font-bold"
        >
          {session.mode === 'practice' ? '연습' : '모의고사'}{' '}
          <span className="tabular-nums">
            {session.currentIndex + 1} / {session.questions.length}
          </span>
        </h2>
        <div className="flex items-center gap-3 max-sm:order-last max-sm:basis-full sm:flex-1 lg:hidden">
          <ProgressBar
            label="문제 진행"
            value={session.currentIndex + 1}
            max={session.questions.length}
            className="flex-1"
          />
          <p
            className={`shrink-0 text-sub tabular-nums ${
              clock.isLow ? 'font-semibold text-bad' : 'text-ink-sub'
            }`}
          >
            {clock.label} {clock.value}
          </p>
        </div>
        <Button variant="text" className="-mr-2 ml-auto shrink-0" onClick={onQuit}>
          그만두기
        </Button>
      </div>
      {/* 시계는 매초 바뀌므로 읽어 주지 않고, 이 문장만 한 번 읽어 준다 */}
      <p role="status" className="text-sub font-semibold text-bad">
        {clock.isLow && '시간이 얼마 남지 않았습니다. 끝나면 자동으로 제출됩니다.'}
      </p>
    </div>
  )
}
