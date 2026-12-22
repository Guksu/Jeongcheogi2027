import { useEffect, useState } from 'react'
import { dateKey } from '../lib/roadmap'

/** 오늘 날짜(YYYY-MM-DD, 현지 날짜). 창으로 돌아왔을 때와 창을 열어 둔 채 자정을 넘겼을 때 갱신한다 */
export function useToday(): string {
  const [today, setToday] = useState(() => dateKey(new Date()))

  useEffect(() => {
    // 날짜가 그대로면 같은 글자라서 화면을 다시 그리지 않는다
    const refresh = () => setToday(dateKey(new Date()))
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}
