/** 오늘 분량을 끝낸 뒤에도 남아 있는 복습 한 줄. 시작 버튼은 화면의 아래 막대에 둔다 */
export function TodayReviewTask({ left }: { left: number }) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-4 py-3">
      <p className="font-bold">복습</p>
      <p className="shrink-0 text-sub text-ink-sub tabular-nums">{left}개 남음</p>
    </div>
  )
}
