/*
 * 스크롤 상자 안의 요소가 보이도록 상자만 움직인다.
 * scrollIntoView는 페이지까지 함께 움직여서 쓰지 않는다.
 */

/** 위아래로 맞춘다. margin은 위아래에 남겨 둘 여유(px) */
export function keepVisibleY(box: HTMLElement, target: HTMLElement, margin = 0) {
  const top = box.getBoundingClientRect().top + box.clientTop
  const rect = target.getBoundingClientRect()
  const above = top + margin - rect.top
  const below = rect.bottom - (top + box.clientHeight - margin)
  if (above > 0) box.scrollTop -= above
  else if (below > 0) box.scrollTop += below
}

/** 좌우로 맞춘다. leftInset은 왼쪽에 고정된 칸의 너비(px) */
export function keepVisibleX(box: HTMLElement, target: HTMLElement, leftInset = 0) {
  const left = box.getBoundingClientRect().left + box.clientLeft
  const rect = target.getBoundingClientRect()
  const before = left + leftInset - rect.left
  const after = rect.right - (left + box.clientWidth)
  if (before > 0) box.scrollLeft -= before
  // 칸이 상자보다 넓으면 값의 앞부분이 보이게 한다
  else if (after > 0) box.scrollLeft += Math.min(after, -before)
}
