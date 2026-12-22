import { useId } from 'react'
import type { ReactNode } from 'react'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'

interface TodayTaskProps {
  title: string
  /** 제목 오른쪽 끝의 시간이나 수 */
  aside?: ReactNode
  children: ReactNode
}

/** 오늘 할 일 한 묶음의 흰 면 */
export function TodayTask({ title, aside, children }: TodayTaskProps) {
  const titleId = useId()

  return (
    <Surface as="section" aria-labelledby={titleId}>
      <SectionHeader id={titleId} title={title} aside={aside} className="mb-2!" />
      {children}
    </Surface>
  )
}
