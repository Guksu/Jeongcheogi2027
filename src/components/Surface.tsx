import type { HTMLAttributes } from 'react'

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article'
}

/** 회색 바탕 위의 흰 면. 면 안에 면을 또 넣지 않고, 안쪽은 bg-fill 상자나 구분선으로 나눈다 */
export function Surface({ as: Tag = 'div', className = '', ...props }: SurfaceProps) {
  return <Tag className={`rounded-2xl bg-surface p-5 lg:p-7 ${className}`} {...props} />
}
