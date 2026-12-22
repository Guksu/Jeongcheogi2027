import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import { examConfig } from '../../lib/examConfig'
import {
  buildBackup,
  exportFileName,
  parseBackup,
  serializeBackup,
} from '../../lib/importExport'
import type { Backup, BackupParseResult } from '../../lib/importExport'
import { ActionStatus } from './ActionStatus'
import { ErrorList } from './ErrorList'
import { FileButton } from './FileButton'
import { describeProgress, failedItemCount } from './describe'
import { downloadJson } from './files'
import { useLatestNotice } from './latestNotice'

type ReadyBackup = Extract<BackupParseResult, { ok: true }>

type Notice =
  | { kind: 'downloaded'; fileName: string }
  | { kind: 'restored'; summary: string }
  | { kind: 'error'; message: string }

function describeContents({ importedItems, progress }: Pick<Backup, 'importedItems' | 'progress'>) {
  return `추가한 문제 ${importedItems.length}개, ${describeProgress(progress)}`
}

function formatExportedAt(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '알 수 없음'
    : date.toLocaleString('ko-KR', { dateStyle: 'long', timeStyle: 'short' })
}

/** 추가한 문제와 학습 기록을 파일로 내려받고 되살리는 구역 */
export function BackupSection({ onRestored }: { onRestored: () => void }) {
  const { importedItems, saveFailed: itemsFailed, updateImportedItems } = useStudyItems()
  const { progress, saveFailed: progressFailed, updateProgress } = useProgress()
  const statusRef = useRef<HTMLDivElement>(null)

  const { isLatest, markLatest } = useLatestNotice()
  const [lastNotice, setLastNotice] = useState<Notice | null>(null)
  const notice = isLatest ? lastNotice : null
  /** 파일을 읽었지만 아직 복원하지 않은 백업 */
  const [ready, setReady] = useState<ReadyBackup | null>(null)
  const [confirming, setConfirming] = useState(false)
  const dropped = ready ? failedItemCount(ready.droppedItems) : 0

  /** 다른 구역의 지난 알림을 지우고 이 구역의 결과를 알린다 */
  function setNotice(next: Notice | null) {
    setLastNotice(next)
    markLatest()
  }

  function download() {
    const now = new Date()
    const fileName = exportFileName('backup', now)
    downloadJson(fileName, serializeBackup(buildBackup(importedItems, progress, now)))
    setReady(null)
    setNotice({ kind: 'downloaded', fileName })
  }

  function read(text: string) {
    const result = parseBackup(text, examConfig)
    setReady(result.ok ? result : null)
    setNotice(result.ok ? null : { kind: 'error', message: result.message })
  }

  // 누른 버튼이 사라지는 동작 뒤에는 결과를 알리는 자리로 포커스를 옮긴다
  function finish(next: Notice | null) {
    flushSync(() => {
      setConfirming(false)
      setReady(null)
      setNotice(next)
    })
    statusRef.current?.focus()
  }

  function restore({ backup }: ReadyBackup) {
    updateImportedItems(() => backup.importedItems)
    updateProgress(() => backup.progress)
    onRestored()
    finish({ kind: 'restored', summary: describeContents(backup) })
  }

  return (
    <Surface as="section">
      <SectionHeader
        title="백업과 복원"
        caption="추가한 문제와 학습 기록은 이 브라우저에만 저장됩니다. 브라우저 데이터를 지우기 전이나 다른 기기에서 이어서 공부할 때는 백업 파일이 필요합니다."
      />
      <p className="text-sub">
        지금 백업에 들어가는 내용: {describeContents({ importedItems, progress })}
      </p>

      <div className="mt-4 flex flex-wrap gap-2 lg:flex-col">
        <Button onClick={download}>백업 파일 내려받기</Button>
        <FileButton
          onText={read}
          onError={(message) => {
            setReady(null)
            setNotice({ kind: 'error', message })
          }}
        >
          백업 파일에서 복원
        </FileButton>
      </div>

      <ActionStatus
        ref={statusRef}
        saveFailed={notice?.kind === 'restored' && (itemsFailed || progressFailed)}
      >
        {ready ? (
          <>
            <p className="font-semibold">백업 파일의 내용</p>
            <p className="mt-0.5 text-sub text-ink-sub">만든 날짜: {formatExportedAt(ready.backup.exportedAt)}</p>
            <p className="text-sub text-ink-sub">{describeContents(ready.backup)}</p>
            {dropped > 0 && (
              <p className="mt-3 font-semibold text-bad">
                형식이 맞지 않는 문제 {dropped}개는 빼고 복원합니다.
              </p>
            )}
          </>
        ) : notice?.kind === 'downloaded' ? (
          <p>{notice.fileName} 파일로 내려받기를 시작했습니다.</p>
        ) : notice?.kind === 'restored' ? (
          <p className="font-semibold">백업에서 복원했습니다. {notice.summary}</p>
        ) : (
          notice && <p className="font-semibold text-bad">{notice.message}</p>
        )}
      </ActionStatus>

      {ready && (
        <>
          {dropped > 0 && <ErrorList errors={ready.droppedItems} />}
          <div className="mt-4 flex flex-wrap gap-2 lg:flex-col">
            <Button onClick={() => setConfirming(true)}>이 백업으로 바꾸기</Button>
            <Button variant="text" onClick={() => finish(null)}>
              그만두기
            </Button>
          </div>
        </>
      )}

      {ready && confirming && (
        <ConfirmDialog
          title="백업으로 바꿀까요?"
          description="지금 있는 추가한 문제와 학습 기록을 이 백업으로 바꿉니다. 되돌릴 수 없습니다."
          cancelLabel="취소"
          confirmLabel="바꾸기"
          onCancel={() => setConfirming(false)}
          onConfirm={() => restore(ready)}
        />
      )}
    </Surface>
  )
}
