import { useEffect, useState } from 'react'
import { useImmersive } from '../../hooks/useImmersive'
import { examConfig } from '../../lib/examConfig'
import { answerQuestion, finishSession, goTo, startSession } from '../../lib/quizSession'
import type { QuizSession } from '../../lib/quizSession'
import type { WrittenQuestion } from '../../lib/types'
import { PlayScreen } from '../written/PlayScreen'
import { DayQuizResult } from './DayQuizResult'

export interface DayQuizScreenProps {
  /** 머리에 보일 이름. 예: "17일째 마무리 문제" */
  title: string
  /** 풀 문제 (순서대로). 화면에 들어올 때 정한 목록이고, 도중에 바뀌지 않는다 */
  questions: WrittenQuestion[]
  bookmarks: string[]
  onToggleBookmark: (questionId: string) => void
  /** 다 풀고 결과까지 본 뒤 끝낼 때. session은 끝난(finishedAt이 있는) 연습 세션이다 */
  onComplete: (session: QuizSession) => void
  /** 도중에 그만둘 때. 아무것도 기록하지 않는다 */
  onQuit: () => void
}

/** 결과가 나온 뒤 이 시간(밀리초) 안에 누른 것은 '끝내고 결과 보기'를 연달아 누른 것으로 본다 */
const DOUBLE_PRESS_MS = 400

/** 마무리 문제: 그날 문제를 연습 방식(고르면 바로 채점)으로 풀고 결과를 보는 화면 */
export function DayQuizScreen({
  title,
  questions,
  bookmarks,
  onToggleBookmark,
  onComplete,
  onQuit,
}: DayQuizScreenProps) {
  useImmersive(true)
  const [session, setSession] = useState(() =>
    startSession(questions, 'practice', examConfig, Date.now()),
  )
  const isPlaying = session.finishedAt === null && session.questions.length > 0

  // 풀이와 결과 모두 맨 위에서 시작한다
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [isPlaying])

  function complete() {
    const now = Date.now()
    if (session.finishedAt !== null && now - session.finishedAt < DOUBLE_PRESS_MS) return
    // 풀 문제가 없던 날은 여기서 빈 세션을 끝낸다. 이미 끝난 세션은 그대로다
    onComplete(finishSession(session, now))
  }

  if (!isPlaying) return <DayQuizResult title={title} session={session} onComplete={complete} />

  return (
    <PlayScreen
      session={session}
      bookmarks={bookmarks}
      onAnswer={(id, choice) => setSession((current) => answerQuestion(current, id, choice))}
      onGoTo={(index) => setSession((current) => goTo(current, index))}
      onToggleBookmark={onToggleBookmark}
      onFinish={() => {
        const now = Date.now()
        setSession((current) => finishSession(current, now))
      }}
      onQuit={onQuit}
    />
  )
}
