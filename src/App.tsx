import { useState } from 'react'
import { CodeTab } from './features/code/CodeTab'
import { WrittenTab } from './features/written/WrittenTab'
import { examConfig } from './lib/examConfig'
import { builtinItems, itemsOfType } from './lib/questionBank'

const TABS = [
  { id: 'written', label: '필기 CBT' },
  { id: 'code', label: '코드 트레이서' },
  { id: 'card', label: '플래시카드' },
  { id: 'import', label: '문제 추가' },
] as const

type TabId = (typeof TABS)[number]['id']

/** 탭 틀. 플래시카드와 문제 추가 화면은 다음 단계에서 만든다 */
export default function App() {
  const [tab, setTab] = useState<TabId>('written')

  const counts: Record<Exclude<TabId, 'written' | 'code'>, number | null> = {
    card: itemsOfType(builtinItems, 'card').length,
    import: null,
  }
  const current = TABS.find((t) => t.id === tab)!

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

      <nav aria-label="학습 메뉴" className="-mx-4 overflow-x-auto border-b border-zinc-200 px-4">
        <div role="tablist" className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={tab === t.id ? `panel-${t.id}` : undefined}
              onClick={() => setTab(t.id)}
              className={`-mb-px shrink-0 border-b-2 px-3 py-3 text-base font-medium whitespace-nowrap -outline-offset-2 ${
                tab === t.id
                  ? 'border-zinc-900 text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="pt-8">
        {/* 다른 탭을 보고 와도 풀던 문제가 남아 있도록 만든 화면은 숨기기만 한다 */}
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
        {tab !== 'written' && tab !== 'code' && (
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            <h2 className="text-xl font-semibold">{current.label}</h2>
            <p className="mt-2 text-zinc-600">
              {counts[tab] === null
                ? '이 화면은 다음 단계에서 만듭니다.'
                : `기본 문제 ${counts[tab]}개를 읽었습니다. 이 화면은 다음 단계에서 만듭니다.`}
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
