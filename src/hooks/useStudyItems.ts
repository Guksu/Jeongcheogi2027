import { useMemo } from 'react'
import { combineItems } from '../lib/builtinItems'
import { useImportedItems } from './useImportedItems'

/**
 * 기본 문제와 임포트한 문제를 합친 목록. updateImportedItems를 부르면 바로 저장된다.
 * 카드·코드 문제까지 불러오므로 나중에 받는 화면에서만 쓴다. 처음부터 뜨는 화면은 useWrittenItems를 쓴다.
 */
export function useStudyItems() {
  const { value: importedItems, saveFailed, update } = useImportedItems()
  const items = useMemo(() => combineItems(importedItems), [importedItems])
  return { items, importedItems, saveFailed, updateImportedItems: update }
}
