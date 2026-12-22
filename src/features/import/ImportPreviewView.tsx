import { useId } from 'react'
import { Button } from '../../components/Button'
import { OptionGroup } from '../../components/OptionGroup'
import type { ImportOutcome, ImportPreview } from '../../lib/importExport'
import type { MergeMode } from '../../lib/questionBank'
import { ErrorList } from './ErrorList'
import { describeTypes, failedItemCount } from './describe'

const MODE_OPTIONS: { value: MergeMode; label: string }[] = [
  { value: 'skip', label: '기존 것을 두고 건너뛰기' },
  { value: 'overwrite', label: '새 것으로 덮어쓰기' },
]

/** 검사 결과 요약. 스크린 리더가 읽도록 알림 자리 안에 넣는다 */
export function PreviewSummary({ preview }: { preview: ImportPreview }) {
  const { valid, errors, newIds, duplicateIds, builtinConflictIds, countByType } = preview
  const failed = failedItemCount(errors)
  const rows = [
    { label: '새 문제', count: newIds.length },
    { label: '이미 추가한 문제와 id가 같음', count: duplicateIds.length },
    { label: '기본 문제와 id가 같음', count: builtinConflictIds.length },
  ]

  return (
    <>
      <p className="font-bold">검사를 통과한 문제 {valid.length}개</p>
      {valid.length > 0 && (
        <>
          <p className="mt-0.5 text-sub text-ink-sub">{describeTypes(countByType)}</p>
          <dl className="mt-3 grid max-w-md gap-1 text-sub">
            {rows.map(({ label, count }) => (
              <div key={label} className="flex justify-between gap-4">
                <dt>{label}</dt>
                <dd className="shrink-0 font-semibold tabular-nums">{count}개</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {errors.length > 0 && (
        <p className="mt-3 font-semibold text-bad">
          {failed > 0
            ? `문제 ${failed}개에서 오류 ${errors.length}건을 찾았습니다.`
            : '붙여 넣은 내용을 읽지 못했습니다.'}
        </p>
      )}
    </>
  )
}

/** 지금 고른 방식으로 추가하면 어떻게 되는지 한 줄로 알린다 */
function describePlan({ added, updated, skipped }: ImportOutcome): string {
  if (added.length + updated.length === 0) {
    return '새로 추가할 문제가 없습니다. 바꾸려면 위에서 덮어쓰기를 고르세요.'
  }
  return [
    added.length > 0 && `새 문제 ${added.length}개를 넣습니다.`,
    updated.length > 0 && `id가 같은 ${updated.length}개는 새 것으로 바꿉니다.`,
    skipped.length > 0 && `id가 같은 ${skipped.length}개는 건너뜁니다.`,
  ]
    .filter(Boolean)
    .join(' ')
}

interface PreviewActionsProps {
  preview: ImportPreview
  /** 지금 고른 방식으로 추가했을 때의 결과 */
  plan: ImportOutcome
  mode: MergeMode
  onModeChange: (mode: MergeMode) => void
  onAdd: () => void
}

/** 오류 목록, 겹치는 id를 다루는 방식, 추가 버튼 */
export function PreviewActions({ preview, plan, mode, onModeChange, onAdd }: PreviewActionsProps) {
  const planId = useId()
  const { valid, errors, duplicateIds, builtinConflictIds } = preview
  const failed = failedItemCount(errors)
  const count = plan.added.length + plan.updated.length

  return (
    <>
      {errors.length > 0 && <ErrorList errors={errors} />}

      {valid.length === 0 ? (
        <p className="mt-6">추가할 수 있는 문제가 없습니다. 내용을 고친 뒤 다시 검사하세요.</p>
      ) : (
        <div className="mt-6 border-t border-line pt-6">
          {duplicateIds.length + builtinConflictIds.length > 0 && (
            <div className="mb-6">
              <OptionGroup
                label="id가 같은 문제"
                options={MODE_OPTIONS}
                value={mode}
                onChange={onModeChange}
              >
                {mode === 'overwrite' && builtinConflictIds.length > 0 && (
                  <p className="mt-2 text-sub text-ink-sub">
                    기본 문제와 id가 같은 {builtinConflictIds.length}개는 새 문제가 기본 문제를
                    가립니다. 추가한 문제를 지우면 기본 문제가 다시 보입니다.
                  </p>
                )}
              </OptionGroup>
            </div>
          )}
          <div id={planId}>
            <p>{describePlan(plan)}</p>
            {failed > 0 && <p>오류가 있는 {failed}개는 빼고 통과한 문제만 추가합니다.</p>}
          </div>
          <Button
            variant="primary"
            disabled={count === 0}
            aria-describedby={planId}
            onClick={onAdd}
            className="mt-4 w-full sm:w-auto sm:min-w-48"
          >
            {count}개 추가
          </Button>
        </div>
      )}
    </>
  )
}
