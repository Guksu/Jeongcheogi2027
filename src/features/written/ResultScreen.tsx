import { Button } from '../../components/Button'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { examConfig } from '../../lib/examConfig'
import {
  elapsedSeconds,
  formatClock,
  scoredQuestions,
  unansweredCount,
  wrongQuestions,
} from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'
import { scoreWritten } from '../../lib/scoring'
import type { WrittenQuestion } from '../../lib/types'
import { ScoreSummary } from './ScoreSummary'
import { WrongQuestionList } from './WrongQuestionList'

interface ResultScreenProps {
  /** 끝난 세션 */
  session: QuizSession
  onRetryWrong: (questions: WrittenQuestion[]) => void
  onHome: () => void
}

export function ResultScreen({ session, onRetryWrong, onHome }: ResultScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const scored = scoredQuestions(session)
  const wrong = wrongQuestions(session)
  const unanswered = unansweredCount(session)
  // 끝난 세션은 finishedAt까지만 세므로 now 값은 결과에 영향을 주지 않는다
  const elapsed = elapsedSeconds(session, session.finishedAt ?? session.startedAt)

  return (
    <section>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        {session.mode === 'practice' ? '연습 결과' : '모의고사 결과'}
      </h2>
      <p className="mt-1 text-zinc-600 tabular-nums">걸린 시간 {formatClock(elapsed)}</p>

      {scored.length === 0 ? (
        <p className="mt-6">답한 문제가 없어 채점하지 않았습니다.</p>
      ) : (
        <>
          <ScoreSummary report={scoreWritten(scored, session.answers, examConfig)} />
          {unanswered > 0 && (
            <p className="mt-2 text-sm text-zinc-600">
              {session.mode === 'practice'
                ? `안 푼 ${unanswered}문제는 채점에서 뺐습니다.`
                : `안 푼 ${unanswered}문제는 틀린 것으로 채점했습니다.`}
            </p>
          )}
        </>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {wrong.length > 0 && (
          <Button variant="primary" onClick={() => onRetryWrong(wrong)}>
            틀린 문제만 다시 풀기
          </Button>
        )}
        <Button variant={wrong.length > 0 ? 'secondary' : 'primary'} onClick={onHome}>
          처음으로
        </Button>
      </div>

      {scored.length > 0 && (
        <>
          <h3 className="mt-12 text-lg font-semibold">틀린 문제 {wrong.length}개</h3>
          {wrong.length === 0 ? (
            <p className="mt-2 text-zinc-600">채점한 문제를 모두 맞혔습니다.</p>
          ) : (
            <WrongQuestionList questions={wrong} answers={session.answers} />
          )}
        </>
      )}
    </section>
  )
}
