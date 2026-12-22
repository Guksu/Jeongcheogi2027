import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Surface } from '../../components/Surface'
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
      <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
        {session.mode === 'practice' ? '연습 결과' : '모의고사 결과'}
      </h2>
      <p className="mt-1 text-ink-sub tabular-nums">걸린 시간 {formatClock(elapsed)}</p>

      {scored.length === 0 ? (
        <Surface className="mt-4">
          <p>답한 문제가 없어 채점하지 않았습니다.</p>
        </Surface>
      ) : (
        <>
          <ScoreSummary report={scoreWritten(scored, session.answers, examConfig)}>
            {unanswered > 0 && (
              <p className="mt-2 text-sm text-ink-sub">
                {session.mode === 'practice'
                  ? `안 푼 ${unanswered}문제는 채점에서 뺐습니다.`
                  : `안 푼 ${unanswered}문제는 틀린 것으로 채점했습니다.`}
              </p>
            )}
          </ScoreSummary>

          <Surface className="mt-4">
            <h3 className="text-lg font-bold">틀린 문제 {wrong.length}개</h3>
            {wrong.length === 0 ? (
              <p className="mt-2 text-ink-sub">채점한 문제를 모두 맞혔습니다.</p>
            ) : (
              <WrongQuestionList questions={wrong} answers={session.answers} />
            )}
          </Surface>
        </>
      )}

      <BottomBar className="flex gap-2">
        <Button
          variant={wrong.length > 0 ? 'secondary' : 'primary'}
          className={wrong.length > 0 ? 'shrink-0' : 'flex-1'}
          onClick={onHome}
        >
          처음으로
        </Button>
        {wrong.length > 0 && (
          <Button
            variant="primary"
            className="min-w-0 flex-1 py-1 leading-snug"
            onClick={() => onRetryWrong(wrong)}
          >
            틀린 문제만 다시 풀기
          </Button>
        )}
      </BottomBar>
    </section>
  )
}
