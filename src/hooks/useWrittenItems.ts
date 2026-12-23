import { useMemo } from 'react'
import { combineWritten } from '../lib/builtinWritten'
import { useImportedItems } from './useImportedItems'

/** 기본 필기 문제와 임포트한 필기 문제를 합친 목록. 카드·코드 문제는 받지 않는다 */
export function useWrittenItems() {
  const { value: importedItems } = useImportedItems()
  return useMemo(() => combineWritten(importedItems), [importedItems])
}
