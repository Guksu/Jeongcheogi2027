import { useEffect, useSyncExternalStore } from 'react'
import type { ComponentType } from 'react'
import { Button } from './Button'

type LoadState<P> =
  | { status: 'idle' | 'loading' | 'failed' }
  | { status: 'ready'; Component: ComponentType<P> }

/** 말투. 개념 탭은 해요체, 나머지 탭은 합니다체다 */
type Tone = 'haeyo' | 'hapnida'

const FAILED_TEXT: Record<Tone, string> = {
  haeyo: '화면을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고쳐 주세요.',
  hapnida: '화면을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로 고쳐 주세요.',
}

/**
 * 첫 화면에 필요 없는 화면을 따로 받아 오게 한다.
 * - Screen은 받는 동안 "불러오는 중", 다 받으면 그 화면을 그린다. 미리 받아 두었으면 기다림 없이 바로 그린다.
 * - preload는 미리 받아 둔다(첫 화면이 뜬 뒤 한가할 때 부른다). 여러 번 불러도 한 번만 받는다.
 * - 브라우저는 한 번 실패한 파일을 같은 주소로 다시 받지 않으므로, 실패하면 새로 고침을 권한다.
 */
export function lazyScreen<P extends object>(
  load: () => Promise<ComponentType<P>>,
  tone: Tone,
): { Screen: ComponentType<P>; preload: () => void } {
  let state: LoadState<P> = { status: 'idle' }
  const listeners = new Set<() => void>()

  function set(next: LoadState<P>) {
    state = next
    listeners.forEach((listener) => listener())
  }

  function preload() {
    if (state.status !== 'idle') return
    set({ status: 'loading' })
    load().then(
      (Component) => set({ status: 'ready', Component }),
      () => set({ status: 'failed' }),
    )
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  function Screen(props: P) {
    const current = useSyncExternalStore(subscribe, () => state)
    useEffect(preload, [])

    if (current.status === 'ready') return <current.Component {...props} />
    if (current.status === 'failed') {
      return (
        <div role="alert" className="py-12 text-center">
          <p className="text-ink-sub">{FAILED_TEXT[tone]}</p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            새로 고침
          </Button>
        </div>
      )
    }
    return (
      <p role="status" className="py-12 text-center text-sub text-ink-mute">
        불러오는 중
      </p>
    )
  }

  return { Screen, preload }
}
