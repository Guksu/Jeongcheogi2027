import { useMemo, useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import { AddSection } from './AddSection'
import { BackupSection } from './BackupSection'
import { ItemsSection } from './ItemsSection'
import { ResetSection } from './ResetSection'
import { LatestNoticeContext } from './latestNotice'
import type { Removal } from './removal'

/** 문제 추가 탭. 추가, 추가한 문제, 백업과 복원, 초기화를 한 페이지에 차례로 둔다 */
export function ImportTab() {
  const { saveFailed: itemsFailed } = useStudyItems()
  const { saveFailed: progressFailed } = useProgress()
  // 문제를 추가하거나 복원하거나 초기화하면 이전 삭제는 되돌릴 수 없다
  const [removal, setRemoval] = useState<Removal | null>(null)
  const clearRemoval = () => setRemoval(null)
  const [latestId, setLatestId] = useState<string | null>(null)
  const latestNotice = useMemo(() => ({ latestId, setLatestId }), [latestId])

  return (
    <LatestNoticeContext value={latestNotice}>
      {(itemsFailed || progressFailed) && (
        <p role="alert" className="mb-4 rounded-2xl bg-bad-soft p-5 font-semibold text-bad sm:p-6">
          {itemsFailed ? '추가한 문제를' : '학습 기록을'} 저장하지 못했습니다. 이 창을 닫으면 바뀐
          내용이 사라집니다. 아래에서 백업 파일을 내려받고, 브라우저의 저장 공간이나 사생활 보호
          모드를 확인하세요.
        </p>
      )}
      <AddSection onAdded={clearRemoval} />
      <ItemsSection removal={removal} onRemovalChange={setRemoval} />
      <BackupSection onRestored={clearRemoval} />
      <ResetSection onReset={clearRemoval} />
    </LatestNoticeContext>
  )
}
