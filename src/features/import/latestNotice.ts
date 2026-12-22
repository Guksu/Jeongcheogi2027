import { createContext, useContext, useId } from 'react'

interface LatestNotice {
  /** 가장 최근에 동작한 알림 자리의 id */
  latestId: string | null
  setLatestId: (id: string) => void
}

export const LatestNoticeContext = createContext<LatestNotice>({
  latestId: null,
  setLatestId: () => {},
})

/**
 * 결과 알림은 탭 전체에서 가장 최근 동작의 것 하나만 보인다.
 * 동작할 때마다 markLatest를 부르고, isLatest일 때만 알림을 그린다.
 */
export function useLatestNotice() {
  const id = useId()
  const { latestId, setLatestId } = useContext(LatestNoticeContext)
  return { isLatest: latestId === id, markLatest: () => setLatestId(id) }
}
