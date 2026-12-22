import type { ReactNode } from 'react'

/** 머리줄 아래에 붙어 따라오는 옆 칸. 내용이 길면 칸 안에서 스크롤한다. 클래스 이름은 글자 그대로 적어야 만들어진다 */
const STICKY_LG =
  'lg:sticky lg:top-[calc(var(--app-header)+1.5rem)] lg:max-h-[calc(100dvh-var(--app-header)-3rem)] lg:self-start lg:overflow-y-auto'
const STICKY_XL =
  'xl:sticky xl:top-[calc(var(--app-header)+1.5rem)] xl:max-h-[calc(100dvh-var(--app-header)-3rem)] xl:self-start xl:overflow-y-auto'

interface ColumnsProps {
  /** 왼쪽 목차(15rem). 넓은 화면(lg 이상)에서만 보인다. 좁은 화면에는 같은 일을 하는 다른 길을 본문에 둔다 */
  side?: ReactNode
  /**
   * 오른쪽 칸. 진행 상황·요약·주 행동을 둔다.
   * side가 없으면 lg부터 18rem으로 보이고, side와 함께면 xl부터 13rem으로 보인다.
   * 그보다 좁으면 asideNarrow에 따라 본문 아래에 쌓이거나 숨는다.
   */
  aside?: ReactNode
  /** 좁은 화면에서 aside를 본문 아래에 쌓을지(stack), 숨길지(hide). 숨길 때는 본문에 같은 정보를 좁은 화면용으로 둔다 */
  asideNarrow?: 'stack' | 'hide'
  /** 본문. 옆 칸이 하나도 없을 때는 이 부품을 쓰지 않고 본문에 mx-auto max-w-3xl을 준다 */
  children: ReactNode
  className?: string
}

/**
 * 넓은 화면의 칸 나누기. 왼쪽 목차 · 본문 · 오른쪽 칸.
 * 좁은 화면에서는 본문 한 줄이 된다.
 */
export function Columns({
  side,
  aside,
  asideNarrow = 'stack',
  children,
  className = '',
}: ColumnsProps) {
  const both = side !== undefined && aside !== undefined
  const grid = both
    ? 'lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_13rem]'
    : side !== undefined
      ? 'lg:grid-cols-[15rem_minmax(0,1fr)]'
      : 'lg:grid-cols-[minmax(0,1fr)_18rem]'
  // aside가 옆 칸으로 서는 폭
  const from = both ? 'xl' : 'lg'
  const asideShow =
    asideNarrow === 'hide'
      ? from === 'xl'
        ? 'max-xl:hidden'
        : 'max-lg:hidden'
      : from === 'xl'
        ? 'max-xl:mt-8 max-xl:col-start-2'
        : 'max-lg:mt-8'

  return (
    <div className={`lg:grid lg:items-start lg:gap-x-8 ${grid} ${className}`}>
      {side !== undefined && <div className={`max-lg:hidden ${STICKY_LG}`}>{side}</div>}
      <div className="min-w-0">{children}</div>
      {aside !== undefined && (
        <div className={`${asideShow} ${from === 'xl' ? STICKY_XL : STICKY_LG}`}>
          {aside}
        </div>
      )}
    </div>
  )
}
