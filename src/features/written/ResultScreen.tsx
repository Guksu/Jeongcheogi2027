import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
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

  const hasWrong = wrong.length > 0

  return (
    <section className="mx-auto max-w-3xl lg:max-w-none">
      <PageHeader
        titleRef={headingRef}
        title={session.mode === 'practice' ? '연습 결과' : '모의고사 결과'}
        subtitle={<span className="tabular-nums">걸린 시간 {formatClock(elapsed)}</span>}
      />

      <Columns
        asideNarrow="hide"
        aside={
          <Surface className="grid gap-2">
            {hasWrong && (
              <Button variant="primary" onClick={() => onRetryWrong(wrong)}>
                틀린 문제만 다시 풀기
              </Button>
            )}
            <Button variant={hasWrong ? 'secondary' : 'primary'} onClick={onHome}>
              처음으로
            </Button>
          </Surface>
        }
      >
        {scored.length === 0 ? (
          <Surface>
            <p>답한 문제가 없어 채점하지 않았습니다.</p>
          </Surface>
        ) : (
          <>
            <ScoreSummary report={scoreWritten(scored, session.answers, examConfig)}>
              {unanswered > 0 && (
                <p className="mt-2 text-sub text-ink-sub">
                  {session.mode === 'practice'
                    ? `안 푼 ${unanswered}문제는 채점에서 뺐습니다.`
                    : `안 푼 ${unanswered}문제는 틀린 것으로 채점했습니다.`}
                </p>
              )}
            </ScoreSummary>

            <Surface className="mt-4">
              <SectionHeader title={`틀린 문제 ${wrong.length}개`} />
              {hasWrong ? (
                <WrongQuestionList questions={wrong} answers={session.answers} />
              ) : (
                <p className="text-ink-sub">채점한 문제를 모두 맞혔습니다.</p>
              )}
            </Surface>
          </>
        )}
      </Columns>

      {/* 넓은 화면에서는 같은 버튼이 옆 칸에 있다 */}
      <div className="lg:hidden">
        <BottomBar className="flex gap-2">
          <Button
            variant={hasWrong ? 'secondary' : 'primary'}
            className={hasWrong ? 'shrink-0' : 'flex-1'}
            onClick={onHome}
          >
            처음으로
          </Button>
          {hasWrong && (
            <Button
              variant="primary"
              className="min-w-0 flex-1 leading-snug"
              onClick={() => onRetryWrong(wrong)}
            >
              틀린 문제만 다시 풀기
            </Button>
          )}
        </BottomBar>
      </div>
    </section>
  )
}
