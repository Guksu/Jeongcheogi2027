import { createContext, use, useLayoutEffect } from 'react'

/** 몰입 요청을 하나 더하고, 되돌리는 함수를 돌려준다. App이 탭마다 하나씩 넣어 준다 */
export type RequestImmersive = () => () => void

export const ImmersiveContext = createContext<RequestImmersive | null>(null)

/**
 * 문제 풀이처럼 한 가지에 집중하는 화면에서 부른다.
 * on인 동안 이 탭을 보고 있으면 좁은 화면에서 앱 머리와 탭 줄을 숨긴다. 화면이 사라지면 저절로 풀린다.
 */
export function useImmersive(on: boolean): void {
  const request = use(ImmersiveContext)

  // 탭 줄이 보였다 사라지는 깜빡임이 없게 그리기 전에 알린다
  useLayoutEffect(() => {
    if (!on || !request) return
    return request()
  }, [on, request])
}
