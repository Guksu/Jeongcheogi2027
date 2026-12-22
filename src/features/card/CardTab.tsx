import { useMemo, useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import {
  DEFAULT_CARD_FILTER,
  applyVerdictToProgress,
  currentCard,
  goBackCard,
  judgeCard,
  shuffled,
  startCardSession,
} from '../../lib/cardReview'
import type { CardSession, CardVerdict } from '../../lib/cardReview'
import { itemsOfType } from '../../lib/questionBank'
import type { Flashcard } from '../../lib/types'
import { CardPlayScreen } from './CardPlayScreen'
import { CardResultScreen } from './CardResultScreen'
import { CardSetupScreen } from './CardSetupScreen'
import type { CardSettings } from './CardSetupScreen'

/** 플래시카드 탭. 복습이 없으면 준비, 보는 중이면 카드, 다 봤으면 결과 화면을 보여 준다 */
export function CardTab() {
  const { items } = useStudyItems()
  const { progress, saveFailed, updateProgress } = useProgress()
  const cards = useMemo(() => itemsOfType(items, 'card'), [items])

  const [settings, setSettings] = useState<CardSettings>({
    filter: DEFAULT_CARD_FILTER,
    scope: 'all',
    shuffle: false,
  })
  const [session, setSession] = useState<CardSession | null>(null)
  const [hasPlayed, setHasPlayed] = useState(false)

  const card = session && currentCard(session)

  function start(selected: Flashcard[]) {
    setHasPlayed(true)
    setSession(startCardSession(selected))
  }

  // 도중에 그만둬도 남도록 판정할 때마다 바로 기록한다
  function judge(verdict: CardVerdict) {
    if (!session || !card) return
    setSession(judgeCard(session, verdict))
    updateProgress((current) => applyVerdictToProgress(current, card.id, verdict))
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
        <CardSetupScreen
          cards={cards}
          progress={progress}
          settings={settings}
          onChange={setSettings}
          onStart={(selected) =>
            start(settings.shuffle ? shuffled(selected, Math.random) : selected)
          }
          focusOnMount={hasPlayed}
        />
      ) : card ? (
        <CardPlayScreen
          card={card}
          number={session.currentIndex + 1}
          total={session.cards.length}
          onJudge={judge}
          onBack={() => setSession(goBackCard(session))}
          onQuit={() => setSession(null)}
        />
      ) : (
        <CardResultScreen
          session={session}
          onRetryConfused={start}
          onBack={() => setSession(goBackCard(session))}
          onHome={() => setSession(null)}
        />
      )}
    </>
  )
}
