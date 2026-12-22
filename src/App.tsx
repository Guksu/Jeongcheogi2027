import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { CardTab } from './features/card/CardTab'
import { CodeTab } from './features/code/CodeTab'
import { ConceptTab } from './features/concept/ConceptTab'
import { ImportTab } from './features/import/ImportTab'
import { WrittenTab } from './features/written/WrittenTab'
import { ImmersiveContext } from './hooks/useImmersive'
import { examConfig } from './lib/examConfig'

/** shortLabel은 좁은 화면에서 보여 줄 이름. label에 들어 있는 낱말만 쓴다. icon은 24×24 선 그림의 경로 */
const TABS = [
  {
    id: 'concept',
    label: '개념',
    shortLabel: '개념',
    icon: 'M12 6.5C10 5 7 4.5 3.5 4.5V18c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20',
    Screen: ConceptTab,
  },
  {
    id: 'written',
    label: '필기 CBT',
    shortLabel: '필기',
    icon: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 12l3 3 5-6',
    Screen: WrittenTab,
  },
  {
    id: 'code',
    label: '코드 트레이서',
    shortLabel: '코드',
    icon: 'M7.5 7l-5 5 5 5M16.5 7l5 5-5 5M13.5 5l-3 14',
    Screen: CodeTab,
  },
  {
    id: 'card',
    label: '플래시카드',
    shortLabel: '카드',
    icon: 'M5 8h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM7 4h12a2 2 0 0 1 2 2v10',
    Screen: CardTab,
  },
  {
    id: 'import',
    label: '문제 추가',
    shortLabel: '문제 추가',
    icon: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8v8M8 12h8',
    Screen: ImportTab,
  },
] as const

type TabId = (typeof TABS)[number]['id']

/** 탭 틀 */
export default function App() {
  const [tab, setTab] = useState<TabId>('concept')
  /** 탭마다 들어와 있는 몰입 요청 수 */
  const [requests, setRequests] = useState<Partial<Record<TabId, number>>>({})
  const scrollTops = useRef<Partial<Record<TabId, number>>>({})
  const immersive = (requests[tab] ?? 0) > 0
  /** 숨겼던 탭 줄이 다시 나타난 때. 한 번도 숨긴 적이 없으면 null */
  const tabsShownAt = useRef<number | null>(null)
  const before = useRef({ tab, immersive })

  // 집중 화면의 아래 버튼("다 읽었어요" 등)을 누르면 같은 자리에 탭 줄이 나타난다. 그 시각을 적어 둔다.
  // 탭을 바꿔서 풀린 것은 세지 않는다(넓은 화면에서 탭을 연달아 바꿀 수 있어야 한다)
  useEffect(() => {
    const ended = before.current.immersive && !immersive && before.current.tab === tab
    if (ended) tabsShownAt.current = performance.now()
    before.current = { tab, immersive }
  }, [tab, immersive])

  const changeRequests = useCallback((id: TabId, by: 1 | -1) => {
    setRequests((current) => ({ ...current, [id]: (current[id] ?? 0) + by }))
  }, [])

  // 탭 줄이 아래에 고정되어 글 중간에서도 탭을 바꿀 수 있다. 탭마다 보던 자리로 돌려놓는다
  function selectTab(id: TabId) {
    if (id === tab) return
    // 방금 나타난 탭 줄을 연달아 누른 손가락이 건드려 다른 탭으로 넘어가지 않게 한다
    if (tabsShownAt.current !== null && performance.now() - tabsShownAt.current < 400) return
    scrollTops.current[tab] = window.scrollY
    flushSync(() => setTab(id))
    window.scrollTo({ top: scrollTops.current[id] ?? 0, behavior: 'instant' })
  }

  return (
    // --tab-bar는 화면 아래를 차지한 탭 줄의 높이. BottomBar도 이 값만큼 위로 올라간다
    <div
      className={`mx-auto min-h-dvh max-w-3xl px-page pb-[calc(var(--tab-bar)+3rem)] [--tab-bar:0px] ${
        immersive ? '' : 'dock:[--tab-bar:calc(3.5rem+1px+env(safe-area-inset-bottom))]'
      }`}
    >
      <header className={`pt-4 pb-2 sm:pt-6 ${immersive ? 'max-sm:hidden' : ''}`}>
        <h1 className="text-sm font-semibold text-ink-mute">2027 정보처리기사</h1>
        {!examConfig.verified && (
          <p className="mt-1 text-sm text-ink-mute">
            과목 구성은 출제기준 원문과 아직 대조하지 않았습니다.
          </p>
        )}
      </header>

      {/* 좁은 화면에서는 같은 탭 줄을 화면 아래로 옮긴다. 가로로 든 휴대폰에서는 위에 그대로 둔다 */}
      <nav
        aria-label="학습 메뉴"
        className={`border-b border-line dock:fixed dock:inset-x-0 dock:bottom-0 dock:z-20 dock:border-t dock:border-b-0 dock:bg-surface dock:pb-[env(safe-area-inset-bottom)] ${
          immersive ? 'max-sm:hidden' : ''
        }`}
      >
        <div role="tablist" className="flex gap-1 dock:grid dock:grid-cols-5 dock:gap-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-label={t.label}
              aria-selected={tab === t.id}
              aria-controls={tab === t.id ? `panel-${t.id}` : undefined}
              onClick={() => selectTab(t.id)}
              className={`-mb-px min-h-12 border-b-2 px-3 py-3 text-base whitespace-nowrap -outline-offset-2 dock:mb-0 dock:flex dock:h-14 dock:flex-col dock:items-center dock:justify-center dock:gap-0.5 dock:border-b-0 dock:p-0 dock:text-xs ${
                tab === t.id
                  ? 'border-ink font-bold text-ink'
                  : 'border-transparent font-medium text-ink-mute hover:text-ink'
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="hidden size-6 dock:block"
                fill="none"
                stroke="currentColor"
                strokeWidth={tab === t.id ? 2.25 : 1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={t.icon} />
              </svg>
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="max-sm:hidden">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="pt-4 sm:pt-8">
        {/* 다른 탭을 보고 와도 풀던 문제와 붙여 넣은 글이 남아 있도록 화면을 숨기기만 한다 */}
        {TABS.map(({ id, Screen }) => (
          <TabPanel key={id} id={id} selected={tab === id} onImmersiveChange={changeRequests}>
            <Screen />
          </TabPanel>
        ))}
      </main>
    </div>
  )
}

interface TabPanelProps {
  id: TabId
  selected: boolean
  onImmersiveChange: (id: TabId, by: 1 | -1) => void
  children: ReactNode
}

/** 탭 화면 하나. 안에서 부른 useImmersive가 어느 탭의 요청인지 알려 준다 */
function TabPanel({ id, selected, onImmersiveChange, children }: TabPanelProps) {
  const request = useCallback(() => {
    onImmersiveChange(id, 1)
    return () => onImmersiveChange(id, -1)
  }, [id, onImmersiveChange])

  return (
    <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={!selected}>
      <ImmersiveContext value={request}>{children}</ImmersiveContext>
    </div>
  )
}
