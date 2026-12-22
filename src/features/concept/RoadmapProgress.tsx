import { ProgressBar } from '../../components/ProgressBar'
import type { RoadmapStatus } from '../../lib/roadmap'
import { formatMonthDay } from './roadmapText'

/** 끝낸 날 수와 끝나는 날짜 어림. 흰 면 안에 넣어 쓴다 */
export function RoadmapProgress({ status }: { status: RoadmapStatus }) {
  return (
    <>
      <p className="text-sub text-ink-sub tabular-nums">
        <span className="text-title-2 font-bold text-ink">{status.doneCount}일</span> / 전체{' '}
        {status.total}일
      </p>
      <ProgressBar
        value={status.doneCount}
        max={status.total}
        label="로드맵에서 끝낸 날"
        className="mt-2"
      />
      <p className="mt-3 text-sub text-ink-sub tabular-nums">
        {status.expectedFinishOn === null
          ? '모두 끝냈어요'
          : `하루에 하루치씩 하면 ${formatMonthDay(status.expectedFinishOn)}에 끝나요`}
      </p>
    </>
  )
}
