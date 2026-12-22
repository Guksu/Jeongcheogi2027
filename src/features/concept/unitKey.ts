import type { Concept } from '../../lib/types'

/** 주요항목을 가리키는 값. 과목이 달라도 주요항목 이름이 같을 수 있어 과목 id를 앞에 붙인다 */
export function unitKey({ subject, unit }: Pick<Concept, 'subject' | 'unit'>): string {
  return `${subject}/${unit}`
}
