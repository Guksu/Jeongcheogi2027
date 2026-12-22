import { useCallback, useMemo, useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import { examConfig } from '../../lib/examConfig'
import { DEFAULT_FILTER, itemsOfType } from '../../lib/questionBank'
import {
  answerQuestion,
  applyResultToProgress,
  finishSession,
  goTo,
  isTimeUp,
  startSession,
} from '../../lib/quizSession'
import type { QuizMode, QuizSession } from '../../lib/quizSession'
import { toggleId } from '../../lib/storage'
import type { WrittenQuestion } from '../../lib/types'
import { PlayScreen } from './PlayScreen'
import { ResultScreen } from './ResultScreen'
import { SetupScreen } from './SetupScreen'
import type { QuizSettings } from './SetupScreen'

/** 필기 CBT 탭. 세션이 없으면 준비, 푸는 중이면 풀이, 끝났으면 결과 화면을 보여 준다 */
export function WrittenTab() {
  const { items } = useStudyItems()
  const { progress, saveFailed, updateProgress } = useProgress()
  const questions = useMemo(() => itemsOfType(items, 'written'), [items])

  const [settings, setSettings] = useState<QuizSettings>({
    filter: DEFAULT_FILTER,
    scope: 'all',
    mode: 'practice',
  })
  const [session, setSession] = useState<QuizSession | null>(null)
  const [hasPlayed, setHasPlayed] = useState(false)

  function start(selected: WrittenQuestion[], mode: QuizMode) {
    setHasPlayed(true)
    setSession(startSession(selected, mode, examConfig, Date.now()))
  }

  // 기록 반영은 화면을 그릴 때가 아니라 끝내는 순간에 한 번만 한다
  const finish = useCallback(() => {
    if (!session || session.finishedAt !== null) return
    const finished = finishSession(session, Date.now())
    setSession(finished)
    updateProgress((current) => applyResultToProgress(current, finished))
  }, [session, updateProgress])

  function answer(questionId: string, choice: number) {
    if (!session) return
    // 시계가 갱신되기 직전에 고른 답이 제한 시간을 넘겨 들어가지 않게 한다
    if (isTimeUp(session, Date.now())) finish()
    else setSession(answerQuestion(session, questionId, choice))
  }

  return (
    <>
      {saveFailed && (
        <p role="alert" className="mx-auto mb-4 max-w-3xl rounded-2xl bg-bad-soft p-4 font-semibold text-bad lg:max-w-none">
          학습 기록을 저장하지 못했습니다. 이 창을 닫으면 기록이 사라집니다. 브라우저의 저장 공간이나
          사생활 보호 모드를 확인하세요.
        </p>
      )}
      {session === null ? (
        <SetupScreen
          questions={questions}
          progress={progress}
          settings={settings}
          onChange={setSettings}
          onStart={(selected) => start(selected, settings.mode)}
          focusOnMount={hasPlayed}
        />
      ) : session.finishedAt === null ? (
        <PlayScreen
          session={session}
          bookmarks={progress.bookmarks}
          onAnswer={answer}
          onGoTo={(index) => setSession(goTo(session, index))}
          onToggleBookmark={(id) =>
            updateProgress((current) => ({
              ...current,
              bookmarks: toggleId(current.bookmarks, id),
            }))
          }
          onFinish={finish}
          onQuit={() => setSession(null)}
        />
      ) : (
        <ResultScreen
          session={session}
          onRetryWrong={(wrong) => start(wrong, session.mode)}
          onHome={() => setSession(null)}
        />
      )}
    </>
  )
}
