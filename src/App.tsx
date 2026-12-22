import { useLayoutEffect, useRef, useState } from 'react'
import { CardTab } from './features/card/CardTab'
import { CodeTab } from './features/code/CodeTab'
import { keepVisibleX } from './features/code/keepVisible'
import { ConceptTab } from './features/concept/ConceptTab'
import { ImportTab } from './features/import/ImportTab'
import { WrittenTab } from './features/written/WrittenTab'
import { examConfig } from './lib/examConfig'

/** shortLabel은 좁은 화면에서 보여 줄 이름. label에 들어 있는 낱말만 쓴다 */
const TABS = [
  { id: 'concept', label: '개념', shortLabel: '개념' },
  { id: 'written', label: '필기 CBT', shortLabel: '필기 CBT' },
  { id: 'code', label: '코드 트레이서', shortLabel: '코드' },
  { id: 'card', label: '플래시카드', shortLabel: '카드' },
  { id: 'import', label: '문제 추가', shortLabel: '문제 추가' },
] as const

type TabId = (typeof TABS)[number]['id']

/** 탭 틀 */
export default function App() {
  const [tab, setTab] = useState<TabId>('concept')
  const navRef = useRef<HTMLElement>(null)

  // 탭 줄이 넘칠 때도 고른 탭이 보이게 한다. 처음 그릴 때, 탭을 바꿀 때, 폭이 바뀔 때 맞춘다
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const observer = new ResizeObserver(() => {
      const selected = nav.querySelector<HTMLElement>('[aria-selected="true"]')
      if (selected) keepVisibleX(nav, selected)
    })
    observer.observe(nav)
    return () => observer.disconnect()
  }, [tab])

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-4 pb-16">
      <header className="pt-8 pb-4">
        <h1 className="text-2xl font-bold tracking-tight">2027 정보처리기사</h1>
        {!examConfig.verified && (
          <p className="mt-1 text-sm text-zinc-500">
            과목 구성은 출제기준 원문과 아직 대조하지 않았습니다.
          </p>
        )}
      </header>

      {/* 640px보다 좁으면 다섯 탭이 한 줄에 들어가게 짧은 이름을 보여 주고 여백을 줄인다. 글자 크기는 그대로 둔다 */}
      <nav
        ref={navRef}
        aria-label="학습 메뉴"
        className="scroll-hint-x -mx-4 overflow-x-auto border-b border-zinc-200 px-4 max-[370px]:px-1"
      >
        <div role="tablist" className="flex gap-1 max-sm:gap-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-label={t.label}
              aria-selected={tab === t.id}
              aria-controls={tab === t.id ? `panel-${t.id}` : undefined}
              onClick={() => setTab(t.id)}
              className={`-mb-px shrink-0 border-b-2 px-3 py-3 text-base font-medium whitespace-nowrap -outline-offset-2 max-sm:grow max-sm:px-1.5 ${
                tab === t.id
                  ? 'border-zinc-900 text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="max-sm:hidden">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="pt-8">
        {/* 다른 탭을 보고 와도 풀던 문제와 붙여 넣은 글이 남아 있도록 화면을 숨기기만 한다 */}
        <div
          role="tabpanel"
          id="panel-concept"
          aria-labelledby="tab-concept"
          hidden={tab !== 'concept'}
        >
          <ConceptTab />
        </div>
        <div
          role="tabpanel"
          id="panel-written"
          aria-labelledby="tab-written"
          hidden={tab !== 'written'}
        >
          <WrittenTab />
        </div>
        <div role="tabpanel" id="panel-code" aria-labelledby="tab-code" hidden={tab !== 'code'}>
          <CodeTab />
        </div>
        <div role="tabpanel" id="panel-card" aria-labelledby="tab-card" hidden={tab !== 'card'}>
          <CardTab />
        </div>
        <div
          role="tabpanel"
          id="panel-import"
          aria-labelledby="tab-import"
          hidden={tab !== 'import'}
        >
          <ImportTab />
        </div>
      </main>
    </div>
  )
}
