import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { lazyScreen } from './components/lazyScreen'
import { ProgressBar } from './components/ProgressBar'
import { ConceptTab, preloadConceptRead } from './features/concept/ConceptTab'
import { ImmersiveContext } from './hooks/useImmersive'
import { useProgress } from './hooks/useProgress'
import { builtinConcepts } from './lib/concepts'
import { examConfig } from './lib/examConfig'

// 첫 화면(개념 탭)만 처음부터 받고, 나머지 탭은 따로 받는다. 카드·코드 문제 데이터도 이 탭들과 함께 온다
const written = lazyScreen(
  () => import('./features/written/WrittenTab').then((module) => module.WrittenTab),
  'hapnida',
)
const code = lazyScreen(
  () => import('./features/code/CodeTab').then((module) => module.CodeTab),
  'hapnida',
)
const card = lazyScreen(
  () => import('./features/card/CardTab').then((module) => module.CardTab),
  'hapnida',
)
const importer = lazyScreen(
  () => import('./features/import/ImportTab').then((module) => module.ImportTab),
  'hapnida',
)

/** 첫 화면이 뜬 뒤 미리 받아 둘 것. 바로 이어서 열 만한 순서대로 */
const PRELOADS = [preloadConceptRead, written.preload, card.preload, code.preload, importer.preload]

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
    Screen: written.Screen,
  },
  {
    id: 'code',
    label: '코드 트레이서',
    shortLabel: '코드',
    icon: 'M7.5 7l-5 5 5 5M16.5 7l5 5-5 5M13.5 5l-3 14',
    Screen: code.Screen,
  },
  {
    id: 'card',
    label: '플래시카드',
    shortLabel: '카드',
    icon: 'M5 8h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM7 4h12a2 2 0 0 1 2 2v10',
    Screen: card.Screen,
  },
  {
    id: 'import',
    label: '문제 추가',
    shortLabel: '문제 추가',
    icon: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8v8M8 12h8',
    Screen: importer.Screen,
  },
] as const

type TabId = (typeof TABS)[number]['id']

/** 머리줄과 본문이 같은 폭과 좌우 여백을 쓴다 */
const CONTAINER = 'mx-auto max-w-3xl px-page lg:max-w-[75rem] lg:px-8'

/** 탭 틀 */
export default function App() {
  const [tab, setTab] = useState<TabId>('concept')
  /** 한 번이라도 연 탭. 열기 전에는 그리지 않고, 연 뒤에는 숨기기만 한다 */
  const [opened, setOpened] = useState<ReadonlySet<TabId>>(() => new Set<TabId>(['concept']))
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

  // 첫 화면을 그린 뒤 나머지 화면을 미리 받아 둔다. 탭을 처음 눌러도 기다리지 않고, 그 뒤 연결이 끊겨도 열린다
  useEffect(() => {
    const preloadAll = () => PRELOADS.forEach((preload) => preload())
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(preloadAll, { timeout: 3000 })
      return () => window.cancelIdleCallback(handle)
    }
    const timer = setTimeout(preloadAll, 1000)
    return () => clearTimeout(timer)
  }, [])

  const changeRequests = useCallback((id: TabId, by: 1 | -1) => {
    setRequests((current) => ({ ...current, [id]: (current[id] ?? 0) + by }))
  }, [])

  // 탭 줄이 아래에 고정되어 글 중간에서도 탭을 바꿀 수 있다. 탭마다 보던 자리로 돌려놓는다
  function selectTab(id: TabId) {
    if (id === tab) return
    // 방금 나타난 탭 줄을 연달아 누른 손가락이 건드려 다른 탭으로 넘어가지 않게 한다
    if (tabsShownAt.current !== null && performance.now() - tabsShownAt.current < 400) return
    scrollTops.current[tab] = window.scrollY
    flushSync(() => {
      setTab(id)
      setOpened((current) => (current.has(id) ? current : new Set(current).add(id)))
    })
    window.scrollTo({ top: scrollTops.current[id] ?? 0, behavior: 'instant' })
  }

  return (
    // --tab-bar는 화면 아래를 차지한 탭 줄의 높이. BottomBar도 이 값만큼 위로 올라간다
    <div
      className={`min-h-dvh pb-[calc(var(--tab-bar)+3rem)] [--tab-bar:0px] ${
        immersive ? '' : 'dock:[--tab-bar:calc(3.5rem+1px+env(safe-area-inset-bottom))]'
      }`}
    >
      {/* 고정하는 조건과 높이는 index.css의 --app-header와 같아야 한다 */}
      <header
        className={`border-line sm:h-16 sm:border-b sm:bg-surface sm:not-low:sticky sm:not-low:top-0 sm:not-low:z-20 ${
          immersive ? 'max-sm:hidden' : ''
        }`}
      >
        <div className={`${CONTAINER} max-sm:pt-4 sm:flex sm:h-full sm:items-center sm:gap-4 lg:gap-8`}>
          <h1 className="text-sub font-semibold whitespace-nowrap text-ink-mute sm:text-body sm:font-bold sm:text-ink">
            2027 정보처리기사
          </h1>

          {/* 좁은 화면에서는 같은 탭 줄을 화면 아래로 옮긴다. 가로로 든 휴대폰에서는 위에 그대로 둔다 */}
          <nav
            aria-label="학습 메뉴"
            className="border-line sm:h-full low:max-sm:mt-2 low:max-sm:border-b dock:fixed dock:inset-x-0 dock:bottom-0 dock:z-20 dock:border-t dock:bg-surface dock:pb-[env(safe-area-inset-bottom)]"
          >
            <div role="tablist" className="flex sm:h-full dock:grid dock:grid-cols-5">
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
                  className={`relative flex min-h-12 items-center justify-center px-2 whitespace-nowrap -outline-offset-2 sm:px-3 md:px-4 dock:h-14 dock:flex-col dock:gap-0.5 dock:px-0 dock:text-caption ${
                    tab === t.id
                      ? 'font-semibold text-accent after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:bg-accent sm:after:inset-x-3 md:after:inset-x-4 dock:font-bold dock:after:hidden'
                      : 'font-medium text-ink-sub hover:text-ink'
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
                  <span className="md:hidden">{t.shortLabel}</span>
                  <span className="max-md:hidden">{t.label}</span>
                </button>
              ))}
            </div>
          </nav>

          <ReadCount />
        </div>
      </header>

      <main className={`${CONTAINER} pt-4 sm:pt-8 lg:pt-10`}>
        {!examConfig.verified && (
          <p className={`mb-4 text-sub text-ink-mute ${immersive ? 'max-sm:hidden' : ''}`}>
            과목 구성은 출제기준 원문과 아직 대조하지 않았습니다.
          </p>
        )}
        {/* 다른 탭을 보고 와도 풀던 문제와 붙여 넣은 글이 남아 있도록, 한 번 연 화면은 숨기기만 한다 */}
        {TABS.map(({ id, Screen }) => (
          <TabPanel key={id} id={id} selected={tab === id} onImmersiveChange={changeRequests}>
            {opened.has(id) && <Screen />}
          </TabPanel>
        ))}
      </main>
    </div>
  )
}

/** 머리줄 오른쪽 끝의 읽은 개념 수. 기록이 바뀔 때 탭 화면까지 다시 그리지 않게 따로 둔다 */
function ReadCount() {
  const { progress } = useProgress()
  const readIds = new Set(progress.readConceptIds)
  const total = builtinConcepts.length
  const read = builtinConcepts.filter((concept) => readIds.has(concept.id)).length

  return (
    <div className="ml-auto flex items-center gap-3 max-lg:hidden">
      <p className="text-sub whitespace-nowrap text-ink-sub tabular-nums">
        읽은 개념 {read} / {total}
      </p>
      <ProgressBar value={read} max={total} label="읽은 개념" className="w-24" />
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
