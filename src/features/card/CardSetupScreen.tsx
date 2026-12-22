import { useId } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { OptionGroup } from '../../components/OptionGroup'
import { PageHeader } from '../../components/PageHeader'
import { Surface } from '../../components/Surface'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { selectCards } from '../../lib/cardReview'
import type { CardFilter, CardScope } from '../../lib/cardReview'
import { examConfig } from '../../lib/examConfig'
import type { Progress } from '../../lib/storage'
import type { Flashcard } from '../../lib/types'
import { CARD_KIND_LABEL } from './cardKind'
import { emptyReason } from './emptyReason'

export interface CardSettings {
  filter: CardFilter
  scope: CardScope
  shuffle: boolean
}

const SOURCE_OPTIONS: { value: CardFilter['sourceType']; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'past', label: '실제 기출만' },
  { value: 'expected', label: '예상 문제만' },
]

const KIND_OPTIONS: { value: CardFilter['cardKind']; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'theory', label: CARD_KIND_LABEL.theory },
  { value: 'sql', label: CARD_KIND_LABEL.sql },
]

const SUBJECT_OPTIONS = [
  { value: 'all', label: '전체' },
  ...examConfig.written.subjects.map((s) => ({ value: s.id, label: s.name })),
]

interface CardSetupScreenProps {
  /** 필터를 걸기 전의 카드 전체 */
  cards: Flashcard[]
  progress: Progress
  settings: CardSettings
  onChange: (settings: CardSettings) => void
  onStart: (cards: Flashcard[]) => void
  /** 카드나 결과에서 돌아왔을 때만 제목으로 포커스를 옮긴다 */
  focusOnMount: boolean
}

export function CardSetupScreen({
  cards,
  progress,
  settings,
  onChange,
  onStart,
  focusOnMount,
}: CardSetupScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>(focusOnMount)
  const id = useId()
  const { filter, scope, shuffle } = settings
  const selected = selectCards(cards, filter, scope, progress)
  const confusedCount = selectCards(cards, filter, 'confused', progress).length
  const isEmpty = selected.length === 0
  const reason = isEmpty ? emptyReason(cards, filter, scope, progress) : null

  const scopeOptions: { value: CardScope; label: string }[] = [
    { value: 'all', label: '조건에 맞는 카드 전체' },
    { value: 'confused', label: `헷갈린 카드만 (${confusedCount}장)` },
  ]

  function changeFilter(change: Partial<CardFilter>) {
    onChange({ ...settings, filter: { ...filter, ...change } })
  }

  return (
    <section className="mx-auto max-w-3xl lg:max-w-none">
      <PageHeader
        titleRef={headingRef}
        title="플래시카드"
        subtitle="답을 떠올린 뒤 정답을 보고 알겠음과 헷갈림으로 나눕니다. 나눈 기록은 바로 저장되므로 도중에 그만둬도 남습니다."
      />

      <Columns
        asideNarrow="hide"
        aside={
          <Surface>
            <div id={`${id}-count`} role="status">
              <p className="text-sub text-ink-sub">조건에 맞는 카드</p>
              <p className="mt-1 text-display font-bold tabular-nums">{selected.length}장</p>
            </div>
            <Button
              variant="primary"
              disabled={isEmpty}
              aria-describedby={`${id}-count ${id}-reason`}
              onClick={() => onStart(selected)}
              className="mt-4 w-full"
            >
              시작
            </Button>
            <div id={`${id}-reason`} role="status">
              {reason && <p className="mt-3 text-sub text-ink-sub">{reason}</p>}
            </div>
          </Surface>
        }
      >
        <Surface className="grid gap-6">
          <OptionGroup
            label="출처"
            options={SOURCE_OPTIONS}
            value={filter.sourceType}
            onChange={(sourceType) => changeFilter({ sourceType })}
          />
          <OptionGroup
            label="종류"
            options={KIND_OPTIONS}
            value={filter.cardKind}
            onChange={(cardKind) => changeFilter({ cardKind })}
          />
          <OptionGroup
            label="과목"
            options={SUBJECT_OPTIONS}
            value={filter.subject}
            onChange={(subject) => changeFilter({ subject })}
          />
          <div>
            <OptionGroup
              label="범위"
              options={scopeOptions}
              value={scope}
              onChange={(next) => onChange({ ...settings, scope: next })}
            />
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={shuffle}
                onChange={(event) => onChange({ ...settings, shuffle: event.target.checked })}
                className="size-5 shrink-0 accent-accent"
              />
              순서 섞기
            </label>
          </div>
        </Surface>
      </Columns>

      {/* 넓은 화면에서는 같은 내용이 옆 칸에 있다 */}
      <div className="lg:hidden">
        <BottomBar className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {/* 못 시작하는 까닭은 한 줄을 다 쓰고, 버튼은 그 아래로 내려간다 */}
          <div id={`${id}-bar`} role="status" className={isEmpty ? 'basis-full' : ''}>
            <p className="text-title-4 font-bold tabular-nums">{selected.length}장</p>
            {reason && <p className="mt-0.5 text-sub text-ink-sub">{reason}</p>}
          </div>
          <Button
            variant="primary"
            disabled={isEmpty}
            aria-describedby={`${id}-bar`}
            onClick={() => onStart(selected)}
            className="flex-1"
          >
            시작
          </Button>
        </BottomBar>
      </div>
    </section>
  )
}
