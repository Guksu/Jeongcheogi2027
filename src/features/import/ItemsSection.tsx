import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../../components/Button'
import { OptionGroup } from '../../components/OptionGroup'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import {
  countByType,
  exportFileName,
  pruneProgress,
  removeImportedItems,
  serializeItems,
} from '../../lib/importExport'
import { combineItems } from '../../lib/builtinItems'
import type { ItemType } from '../../lib/types'
import { ActionStatus } from './ActionStatus'
import { ItemRow, RemovedRow } from './ItemRow'
import { ITEM_TYPES, TYPE_LABEL } from './describe'
import { downloadJson } from './files'
import { useLatestNotice } from './latestNotice'
import { captureRemoval, restoreItem, restoreRecords } from './removal'
import type { Removal } from './removal'
import { useShowMore } from './useShowMore'

const FIRST = 5
const STEP = 20

interface ItemsSectionProps {
  /** 방금 지워서 아직 되돌릴 수 있는 문제 */
  removal: Removal | null
  onRemovalChange: (removal: Removal | null) => void
}

/** 추가한 문제를 보고, 내려받고, 하나씩 지우는 구역 */
export function ItemsSection({ removal, onRemovalChange }: ItemsSectionProps) {
  const { importedItems, saveFailed, updateImportedItems } = useStudyItems()
  const { progress, updateProgress } = useProgress()
  const { listRef, limit, showMore, reset } = useShowMore<HTMLUListElement>(FIRST, STEP)
  const [type, setType] = useState<'all' | ItemType>('all')
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [restoredId, setRestoredId] = useState<string | null>(null)
  const { isLatest, markLatest } = useLatestNotice()
  const undoRef = useRef<HTMLLIElement>(null)
  const restoredRef = useRef<HTMLLIElement>(null)

  const counts = countByType(importedItems)
  const typeOptions: { value: 'all' | ItemType; label: string }[] = [
    { value: 'all', label: `전체 ${importedItems.length}개` },
    ...ITEM_TYPES.map((value) => ({ value, label: `${TYPE_LABEL[value]} ${counts[value]}개` })),
  ]
  // 지운 문제도 있던 자리에 남겨 두어 목록이 밀리지 않고, 그 자리에서 되돌릴 수 있게 한다
  const rows = (removal ? restoreItem(importedItems, removal) : importedItems).filter(
    (item) => type === 'all' || item.type === type,
  )
  const rest = rows.length - limit

  function remove(id: string) {
    const remaining = combineItems(removeImportedItems(importedItems, [id]))
    const captured = captureRemoval(
      importedItems,
      id,
      progress,
      pruneProgress(progress, remaining),
    )
    flushSync(() => {
      setDownloaded(null)
      markLatest()
      onRemovalChange(captured)
      updateImportedItems((current) => removeImportedItems(current, [id]))
      updateProgress((current) => pruneProgress(current, remaining))
    })
    undoRef.current?.querySelector('button')?.focus()
  }

  function undo(target: Removal) {
    flushSync(() => {
      setDownloaded(null)
      markLatest()
      onRemovalChange(null)
      setRestoredId(target.item.id)
      updateImportedItems((current) => restoreItem(current, target))
      updateProgress((current) => restoreRecords(current, target))
    })
    restoredRef.current?.querySelector('button')?.focus()
  }

  function download() {
    const fileName = exportFileName('items', new Date())
    downloadJson(fileName, serializeItems(importedItems))
    setDownloaded(fileName)
    markLatest()
  }

  return (
    <Surface as="section" className="mt-4">
      <SectionHeader
        title="추가한 문제"
        caption={
          importedItems.length === 0 &&
          '추가한 문제가 없습니다. 위에서 문제를 추가하면 여기에 나옵니다.'
        }
        className={rows.length === 0 && importedItems.length === 0 ? 'mb-0!' : ''}
      />

      {importedItems.length > 0 && (
        <>
          <Button onClick={download}>
            추가한 문제 내려받기
          </Button>
          <ActionStatus>
            {isLatest && downloaded && <p>{downloaded} 파일로 내려받기를 시작했습니다.</p>}
          </ActionStatus>
          <div className="mt-6">
            <OptionGroup
              label="종류"
              options={typeOptions}
              value={type}
              onChange={(next) => {
                setType(next)
                reset()
              }}
            />
          </div>
          {rows.length === 0 && <p className="mt-4 text-sub text-ink-sub">이 종류의 문제가 없습니다.</p>}
        </>
      )}

      {rows.length > 0 && (
        <ul ref={listRef} className="mt-2 divide-y divide-line">
          {rows.slice(0, limit).map((item) =>
            removal && item === removal.item ? (
              <RemovedRow
                key={item.id}
                item={item}
                saveFailed={saveFailed}
                rowRef={undoRef}
                onUndo={() => undo(removal)}
              />
            ) : (
              <ItemRow
                key={item.id}
                item={item}
                rowRef={item.id === restoredId ? restoredRef : undefined}
                onRemove={() => remove(item.id)}
              />
            ),
          )}
        </ul>
      )}
      {rest > 0 && (
        <Button onClick={showMore} className="mt-4">
          {Math.min(rest, STEP)}개 더 보기 (남은 {rest}개)
        </Button>
      )}
    </Surface>
  )
}
