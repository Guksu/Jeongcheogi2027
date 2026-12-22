import { useEffect, useState } from 'react'

/** 1초마다 갱신되는 현재 시각(밀리초) */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return now
}
