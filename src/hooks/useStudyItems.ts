import { useMemo } from 'react'
import { combineItems } from '../lib/questionBank'
import { loadImportedItems, saveImportedItems } from '../lib/storage'
import { createStoredState } from './createStoredState'

const useStoredImportedItems = createStoredState(
  () => loadImportedItems(),
  (items) => saveImportedItems(items),
)

/** 기본 문제와 임포트한 문제를 합친 목록. updateImportedItems를 부르면 바로 저장된다 */
export function useStudyItems() {
  const { value: importedItems, saveFailed, update } = useStoredImportedItems()
  const items = useMemo(() => combineItems(importedItems), [importedItems])
  return { items, importedItems, saveFailed, updateImportedItems: update }
}
