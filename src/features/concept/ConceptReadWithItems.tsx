import type { ComponentProps } from 'react'
import { useStudyItems } from '../../hooks/useStudyItems'
import { ConceptReadScreen } from './ConceptReadScreen'

/**
 * 읽기 화면에 전체 문제 목록을 이어 준다.
 * 읽기 화면의 확인 문제 장은 카드·코드 문제까지 쓰므로, 이 파일부터는 첫 화면과 따로 받는다(ConceptTab이 lazyScreen으로 부른다).
 */
export function ConceptReadWithItems(props: Omit<ComponentProps<typeof ConceptReadScreen>, 'items'>) {
  const { items } = useStudyItems()
  return <ConceptReadScreen {...props} items={items} />
}
