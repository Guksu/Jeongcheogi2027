import { useEffect, useRef, useState } from 'react'
import { BookmarkButton } from '../../components/BookmarkButton'
import { Button } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ItemMeta } from '../../components/ItemMeta'
import { useNow } from '../../hooks/useNow'
import { isRevealed, isTimeUp, unansweredCount } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'
import { ChoiceList } from './ChoiceList'
import { PlayHeader } from './PlayHeader'
import { QuestionNav } from './QuestionNav'
import { QuestionCode } from './QuestionCode'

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

  return (
    <section>
      <PlayHeader session={session} now={now} />

      <div className="mt-6 flex items-start justify-between gap-4">
        <ItemMeta item={question} />
        <BookmarkButton
          pressed={bookmarks.includes(question.id)}
          onToggle={() => onToggleBookmark(question.id)}
        />
      </div>

      <h3
        ref={questionRef}
        tabIndex={-1}
        className="mt-3 scroll-mt-48 text-lg font-semibold whitespace-pre-wrap outline-none"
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

      <div role="status">
        {revealed && (
          <p
            className={`mt-6 text-lg font-semibold ${
              selected === question.answer ? 'text-green-700' : 'text-red-700'
            }`}
          >
            {selected === question.answer ? '정답입니다.' : '오답입니다.'} 정답은 {question.answer}
            번입니다.
          </p>
        )}
      </div>
      {revealed && (
        <div className="mt-2">
          <h4 className="sr-only">해설</h4>
          <p className="whitespace-pre-wrap">{question.explanation}</p>
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-2">
        <Button disabled={currentIndex === 0} onClick={() => onGoTo(currentIndex - 1)}>
          이전
        </Button>
        <Button
          variant={isLast ? 'secondary' : 'primary'}
          disabled={isLast}
          onClick={() => onGoTo(currentIndex + 1)}
        >
          다음
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button variant="text" onClick={requestQuit}>
          그만두기
        </Button>
        <Button variant={isLast ? 'primary' : 'secondary'} onClick={requestFinish}>
          {isMock ? '제출하기' : '끝내고 결과 보기'}
        </Button>
      </div>

      <QuestionNav session={session} onGoTo={onGoTo} />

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
    </section>
  )
}
