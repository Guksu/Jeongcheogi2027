import { elapsedSeconds, formatClock, remainingSeconds } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'

/** 남은 시간이 (제한 시간 × 비율)과 최대 초 가운데 작은 값 이하가 되면 알린다 */
const LOW_TIME_RATIO = 0.2
const LOW_TIME_MAX_SECONDS = 300

/** 시계에 보여 줄 이름과 값. 머리(좁은 화면)와 옆 칸(넓은 화면)이 같은 값을 쓴다 */
export function clockView(session: QuizSession, now: number) {
  const remaining = remainingSeconds(session, now)
  if (remaining === null) {
    return { label: '지난 시간', value: formatClock(elapsedSeconds(session, now)), isLow: false }
  }
  const isLow =
    session.timeLimitSec !== null &&
    remaining <= Math.min(LOW_TIME_MAX_SECONDS, session.timeLimitSec * LOW_TIME_RATIO)
  return { label: '남은 시간', value: formatClock(remaining), isLow }
}
