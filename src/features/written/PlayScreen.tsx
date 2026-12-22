import { useEffect, useRef, useState } from 'react'
import { AnswerResult } from '../../components/AnswerResult'
import { BookmarkButton } from '../../components/BookmarkButton'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { ChoiceList } from '../../components/ChoiceList'
import { Columns } from '../../components/Columns'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ItemMeta } from '../../components/ItemMeta'
import { QuestionCode } from '../../components/QuestionCode'
import { Surface } from '../../components/Surface'
import { useImmersive } from '../../hooks/useImmersive'
import { useNow } from '../../hooks/useNow'
import { isRevealed, isTimeUp, unansweredCount } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'
import { PlayHeader } from './PlayHeader'
import { PlayPanel } from './PlayPanel'

interface PlayScreenProps {
  session: QuizSession
  bookmarks: string[]
  onAnswer: (questionId: string, choice: number) => void
  onGoTo: (index: number) => void
  onToggleBookmark: (questionId: string) => void
  onFinish: () => void
  onQuit: () => void
}

export function PlayScreen({
  session,
  bookmarks,
  onAnswer,
  onGoTo,
  onToggleBookmark,
  onFinish,
  onQuit,
}: PlayScreenProps) {
  useImmersive(true)
  const now = useNow()
  const [confirming, setConfirming] = useState<'submit' | 'quit' | null>(null)
  const questionRef = useRef<HTMLHeadingElement>(null)
  const shownIndex = useRef(session.currentIndex)

  const { currentIndex, questions, answers } = session
  const timeUp = isTimeUp(session, now)

  useEffect(() => {
    if (timeUp) onFinish()
  }, [timeUp, onFinish])

  // 문제를 옮기면 새 문제 글로 포커스를 옮긴다 (긴 해설 아래에 머물지 않게)
  useEffect(() => {
    if (shownIndex.current === currentIndex) return
    shownIndex.current = currentIndex
    questionRef.current?.focus()
  }, [currentIndex])

  const question = questions[currentIndex]
  if (!question) return null

  const selected = answers[question.id]
  const revealed = isRevealed(session, question.id)
  const isMock = session.mode === 'mock'
  const isLast = currentIndex === questions.length - 1
  const unanswered = unansweredCount(session)

  function requestFinish() {
    if (isMock && unanswered > 0) setConfirming('submit')
    else onFinish()
  }

  function requestQuit() {
    // 답한 것이 없으면 잃을 것도 없으므로 묻지 않는다
    if (unanswered < questions.length) setConfirming('quit')
    else onQuit()
  }

  const finishButton = (
    <Button variant={isLast ? 'primary' : 'secondary'} className="w-full" onClick={requestFinish}>
      {isMock ? '제출하기' : '끝내고 결과 보기'}
    </Button>
  )

  // 마지막 문제에서도 '다음' 자리에 제출 버튼을 두지 않는다. 연달아 누르다 제출되지 않게 한다
  const moveButtons = (
    <>
      <Button
        className="lg:min-w-40"
        disabled={currentIndex === 0}
        onClick={() => onGoTo(currentIndex - 1)}
      >
        이전
      </Button>
      <Button
        variant={isLast ? 'secondary' : 'primary'}
        className="lg:min-w-40"
        disabled={isLast}
        onClick={() => onGoTo(currentIndex + 1)}
      >
        다음
      </Button>
    </>
  )

  return (
    <section className="mx-auto max-w-3xl lg:max-w-none">
      <PlayHeader session={session} now={now} onQuit={requestQuit} />

      <Columns
        aside={
          <PlayPanel session={session} now={now} onGoTo={onGoTo} finishButton={finishButton} />
        }
      >
        <Surface>
          <div className="flex items-start justify-between gap-4">
            <ItemMeta item={question} />
            {/* 버튼의 누르는 영역이 커서 지문이 밀려나지 않게, 넘치는 만큼 아래로 겹쳐 둔다 */}
            <div className="relative -mb-4 shrink-0">
              <BookmarkButton
                pressed={bookmarks.includes(question.id)}
                onToggle={() => onToggleBookmark(question.id)}
              />
            </div>
          </div>

          <h3
            ref={questionRef}
            tabIndex={-1}
            className="mt-2 max-w-[44rem] scroll-mt-48 text-title-4 font-semibold whitespace-pre-wrap outline-none sm:scroll-mt-32 lg:text-title-3"
          >
            {question.question}
          </h3>
          {question.code && <QuestionCode code={question.code} label={question.codeLabel} />}

          <ChoiceList
            key={question.id}
            question={question}
            selected={selected}
            revealed={revealed}
            answerIsFinal={!isMock}
            onSelect={(choice) => onAnswer(question.id, choice)}
          />

          <div className="max-w-[44rem]">
            <AnswerResult
              question={question}
              selected={selected}
              revealed={revealed}
              heading="h4"
            />
          </div>
        </Surface>

        <div className="mt-4 lg:hidden">{finishButton}</div>
        <div className="mt-6 flex justify-between gap-3 max-lg:hidden">{moveButtons}</div>
      </Columns>

      {confirming === 'submit' && (
        <ConfirmDialog
          title={`안 푼 문제가 ${unanswered}개 있습니다`}
          description="안 푼 문제는 틀린 것으로 채점합니다. 제출한 뒤에는 답을 바꿀 수 없습니다."
          cancelLabel="계속 풀기"
          confirmLabel="제출하기"
          onCancel={() => setConfirming(null)}
          onConfirm={onFinish}
        />
      )}
      {confirming === 'quit' && (
        <ConfirmDialog
          title="풀이를 그만둘까요?"
          description="지금까지 고른 답은 사라지고 틀린 문제 기록에도 남지 않습니다."
          cancelLabel="계속 풀기"
          confirmLabel="그만두기"
          onCancel={() => setConfirming(null)}
          onConfirm={onQuit}
        />
      )}

      {/* 좁은 화면의 막대는 번호판보다 뒤에 두어야 막대 높이만큼의 빈 자리가 화면 맨 끝에 생긴다 */}
      <div className="lg:hidden">
        <BottomBar className="grid grid-cols-2 gap-2">{moveButtons}</BottomBar>
      </div>
    </section>
  )
}
