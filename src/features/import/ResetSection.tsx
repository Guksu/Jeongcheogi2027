import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import { pruneProgress } from '../../lib/importExport'
import { combineItems } from '../../lib/builtinItems'
import { EMPTY_PROGRESS } from '../../lib/storage'
import { ActionStatus } from './ActionStatus'
import { describeProgress, isProgressEmpty } from './describe'
import { useLatestNotice } from './latestNotice'

type Target = 'progress' | 'items'

const DANGER = 'border-transparent! bg-bad-soft! text-bad! underline-offset-4 enabled:hover:underline'
const BACKUP_FIRST = '되돌릴 수 없으니 필요하면 먼저 백업 파일을 내려받으세요.'

/** 학습 기록이나 추가한 문제를 모두 지우는 구역 */
export function ResetSection({ onReset }: { onReset: () => void }) {
  const { importedItems, saveFailed: itemsFailed, updateImportedItems } = useStudyItems()
  const { progress, saveFailed: progressFailed, updateProgress } = useProgress()
  const statusRef = useRef<HTMLDivElement>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const { isLatest, markLatest } = useLatestNotice()

  // 지우고 나면 누른 버튼이 꺼지므로 결과 알림으로 포커스를 옮긴다
  function finish(done: string) {
    flushSync(() => {
      setTarget(null)
      setMessage(done)
      markLatest()
      onReset()
    })
    statusRef.current?.focus()
  }

  function clearProgress() {
    updateProgress(() => EMPTY_PROGRESS)
    finish('학습 기록을 모두 지웠습니다.')
  }

  function clearItems() {
    updateImportedItems(() => [])
    updateProgress((current) => pruneProgress(current, combineItems([])))
    finish('추가한 문제를 모두 지웠습니다.')
  }

  return (
    <Surface as="section" className="mt-4">
      <SectionHeader
        title="초기화"
        caption="앱에 들어 있는 기본 문제는 지워지지 않습니다. 지우기 전에 한 번 더 묻습니다. 지운 내용은 되돌릴 수 없습니다."
      />

      <div className="flex flex-wrap gap-2 lg:flex-col">
        <Button
          disabled={isProgressEmpty(progress)}
          onClick={() => setTarget('progress')}
          className={DANGER}
        >
          학습 기록 지우기
        </Button>
        <Button
          disabled={importedItems.length === 0}
          onClick={() => setTarget('items')}
          className={DANGER}
        >
          추가한 문제 모두 지우기
        </Button>
      </div>
      <ActionStatus ref={statusRef} saveFailed={itemsFailed || progressFailed}>
        {isLatest && message && <p className="font-semibold">{message}</p>}
      </ActionStatus>

      {target === 'progress' && (
        <ConfirmDialog
          title="학습 기록을 지울까요?"
          description={`${describeProgress(progress)}를 지웁니다. ${BACKUP_FIRST}`}
          cancelLabel="취소"
          confirmLabel="지우기"
          onCancel={() => setTarget(null)}
          onConfirm={clearProgress}
        />
      )}
      {target === 'items' && (
        <ConfirmDialog
          title="추가한 문제를 모두 지울까요?"
          description={`추가한 문제 ${importedItems.length}개와 그 문제의 학습 기록을 지웁니다. ${BACKUP_FIRST}`}
          cancelLabel="취소"
          confirmLabel="지우기"
          onCancel={() => setTarget(null)}
          onConfirm={clearItems}
        />
      )}
    </Surface>
  )
}
