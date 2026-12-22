import { loadProgress, saveProgress } from '../lib/storage'
import { createStoredState } from './createStoredState'

const useStoredProgress = createStoredState(
  () => loadProgress(),
  (progress) => saveProgress(progress),
)

/** 학습 기록(북마크, 틀린 문제, 헷갈린 카드). updateProgress를 부르면 바로 저장된다 */
export function useProgress() {
  const { value, saveFailed, update } = useStoredProgress()
  return { progress: value, saveFailed, updateProgress: update }
}
