import { loadImportedItems, saveImportedItems } from '../lib/storage'
import { createStoredState } from './createStoredState'

/** 임포트한 문제. useStudyItems와 useWrittenItems가 같은 값을 함께 쓴다 */
export const useImportedItems = createStoredState(
  () => loadImportedItems(),
  (items) => saveImportedItems(items),
)
