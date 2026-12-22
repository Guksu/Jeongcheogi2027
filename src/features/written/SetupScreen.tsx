import { useId } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { OptionGroup } from '../../components/OptionGroup'
import { PageHeader } from '../../components/PageHeader'
import { Surface } from '../../components/Surface'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { examConfig } from '../../lib/examConfig'
import type { ItemFilter } from '../../lib/questionBank'
import { formatClock, selectQuestions } from '../../lib/quizSession'
import type { QuizMode, QuizScope } from '../../lib/quizSession'
import { timeLimitSeconds } from '../../lib/scoring'
import type { Progress } from '../../lib/storage'
import type { WrittenQuestion } from '../../lib/types'
import { emptyReason } from './emptyReason'

export interface QuizSettings {
  filter: ItemFilter
  scope: QuizScope
  mode: QuizMode
}

const SOURCE_OPTIONS: { value: ItemFilter['sourceType']; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'past', label: '실제 기출만' },
  { value: 'expected', label: '예상 문제만' },
]

const SUBJECT_OPTIONS = [
  { value: 'all', label: '전체' },
  ...examConfig.written.subjects.map((s) => ({ value: s.id, label: s.name })),
]

const SCOPE_OPTIONS: { value: QuizScope; label: string }[] = [
  { value: 'all', label: '조건에 맞는 문제 전체' },
  { value: 'wrong', label: '틀린 문제만' },
  { value: 'bookmarked', label: '북마크한 문제만' },
]

const MODE_OPTIONS: { value: QuizMode; label: string }[] = [
  { value: 'practice', label: '연습' },
  { value: 'mock', label: '모의고사' },
]

interface SetupScreenProps {
  questions: WrittenQuestion[]
  progress: Progress
  settings: QuizSettings
  onChange: (settings: QuizSettings) => void
  onStart: (questions: WrittenQuestion[]) => void
  /** 풀이나 결과에서 돌아왔을 때만 제목으로 포커스를 옮긴다 */
  focusOnMount: boolean
}

export function SetupScreen({
  questions,
  progress,
  settings,
  onChange,
  onStart,
  focusOnMount,
}: SetupScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>(focusOnMount)
  const id = useId()
  const { filter, scope, mode } = settings
  const selected = selectQuestions(questions, filter, scope, progress)
  const isEmpty = selected.length === 0
  const reason = isEmpty ? emptyReason(questions, filter, scope, progress) : null

  function changeFilter(change: Partial<ItemFilter>) {
    onChange({ ...settings, filter: { ...filter, ...change } })
  }

  return (
    <section className="mx-auto max-w-3xl lg:max-w-none">
      <PageHeader titleRef={headingRef} title="필기 CBT" />

      <Columns
        asideNarrow="hide"
        aside={
          <Surface>
            <div id={`${id}-count`} role="status">
              <p className="text-sub text-ink-sub">조건에 맞는 문제</p>
              <p className="mt-1 text-display font-bold tabular-nums">{selected.length}문제</p>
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
          <div>
            <OptionGroup
              label="과목"
              options={SUBJECT_OPTIONS}
              value={filter.subject}
              onChange={(subject) => changeFilter({ subject })}
            />
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={filter.hideDeleted}
                onChange={(event) => changeFilter({ hideDeleted: event.target.checked })}
                className="size-5 shrink-0 accent-accent"
              />
              2027 개편 제외 항목 숨기기
            </label>
          </div>
          <OptionGroup
            label="범위"
            options={SCOPE_OPTIONS}
            value={scope}
            onChange={(next) => onChange({ ...settings, scope: next })}
          />
          <OptionGroup
            label="방식"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => onChange({ ...settings, mode: next })}
          >
            <p className="mt-2 text-sub text-ink-sub">
              {mode === 'practice'
                ? '답을 고르면 바로 채점하고 해설을 보여 줍니다. 시간 제한은 없습니다.'
                : '다 풀고 제출하면 채점합니다. 시간이 끝나면 자동으로 제출됩니다.'}
            </p>
            {mode === 'mock' && !isEmpty && (
              <p className="mt-1 text-sub text-ink-sub">
                제한 시간{' '}
                <strong className="font-semibold text-ink tabular-nums">
                  {formatClock(timeLimitSeconds(selected.length, examConfig))}
                </strong>{' '}
                (실제 시험의 문제당 시간으로 계산)
              </p>
            )}
          </OptionGroup>
        </Surface>
      </Columns>

      {/* 넓은 화면에서는 같은 내용이 옆 칸에 있다 */}
      <div className="lg:hidden">
        <BottomBar className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {/* 못 시작하는 까닭은 한 줄을 다 쓰고, 버튼은 그 아래로 내려간다 */}
          <div id={`${id}-bar`} role="status" className={isEmpty ? 'basis-full' : ''}>
            <p className="text-title-4 font-bold tabular-nums">{selected.length}문제</p>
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
