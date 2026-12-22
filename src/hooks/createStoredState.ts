import { useSyncExternalStore } from 'react'

interface Snapshot<T> {
  value: T
  /** 마지막 저장이 실패했는지 (용량 초과, 사생활 보호 모드 등) */
  saveFailed: boolean
}

/**
 * localStorage 값을 여러 탭 화면이 함께 쓰게 하는 훅을 만든다.
 * 값을 화면마다 따로 들고 있으면 나중에 저장한 쪽이 다른 쪽의 변경을 덮어쓰므로 한 곳에 둔다.
 */
export function createStoredState<T>(load: () => T, save: (value: T) => boolean) {
  let snapshot: Snapshot<T> | null = null
  const listeners = new Set<() => void>()

  function getSnapshot(): Snapshot<T> {
    snapshot ??= { value: load(), saveFailed: false }
    return snapshot
  }

  function notify() {
    listeners.forEach((listener) => listener())
  }

  // 다른 브라우저 창에서 바꾼 내용도 따라간다
  function handleStorage() {
    snapshot = null
    notify()
  }

  function subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener('storage', handleStorage)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) window.removeEventListener('storage', handleStorage)
    }
  }

  /** 최신 값을 받아 새 값을 돌려주는 함수를 넘긴다. 바로 저장한다 */
  function update(change: (current: T) => T) {
    const value = change(getSnapshot().value)
    snapshot = { value, saveFailed: !save(value) }
    notify()
  }

  return function useStoredState() {
    return { ...useSyncExternalStore(subscribe, getSnapshot), update }
  }
}
