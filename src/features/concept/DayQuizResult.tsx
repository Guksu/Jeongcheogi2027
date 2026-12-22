import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { scoredQuestions, unansweredCount, wrongQuestions } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'
import { WrongQuestionList } from '../written/WrongQuestionList'

interface DayQuizResultProps {
  title: string
  /** 끝난 세션. 풀 문제가 없던 날은 문제가 빈 세션 */
  session: QuizSession
  onComplete: () => void
}

/** 오늘의 문제의 결과. 문제 수가 적어 합격·과락은 따지지 않는다 */
export function DayQuizResult({ title, session, onComplete }: DayQuizResultProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const scored = scoredQuestions(session).length
  const wrong = wrongQuestions(session)
  const unanswered = unansweredCount(session)

  function summary() {
    if (session.questions.length === 0) return '오늘은 풀 문제가 없어요.'
    if (scored === 0) return '답한 문제가 없어서 채점하지 않았어요.'
    return `${scored}문제 중 ${scored - wrong.length}문제를 맞혔어요`
  }

  return (
    <section className="mx-auto max-w-3xl">
      <PageHeader titleRef={headingRef} title={title} subtitle={summary()} />

      {scored > 0 && (
        <>
          {unanswered > 0 && (
            <p className="mb-4 text-sub text-ink-sub">
              안 푼 {unanswered}문제는 채점하지 않았어요.
            </p>
          )}
          <Surface>
            {wrong.length > 0 ? (
              <>
                <SectionHeader
                  title={`틀린 문제 ${wrong.length}개`}
                  caption="틀린 문제는 필기 CBT의 '틀린 문제만'에서 다시 풀 수 있어요."
                />
                <WrongQuestionList questions={wrong} answers={session.answers} />
              </>
            ) : (
              <p>틀린 문제가 없어요.</p>
            )}
          </Surface>
        </>
      )}

      <BottomBar className="flex justify-end">
        <Button variant="primary" className="min-h-14 flex-1 lg:min-w-40 lg:flex-none" onClick={onComplete}>
          오늘 공부 끝내기
        </Button>
      </BottomBar>
    </section>
  )
}
