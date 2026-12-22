import { useState } from 'react'
import { Button } from '../../components/Button'
import { ActionStatus } from './ActionStatus'
import { useLatestNotice } from './latestNotice'

/** 예시 JSON과 복사 버튼. 긴 줄은 이 상자 안에서만 스크롤한다 */
export function ExampleBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState<boolean | null>(null)
  const { isLatest, markLatest } = useLatestNotice()

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // 권한이 없거나 클립보드를 쓸 수 없는 환경
      setCopied(false)
    }
    markLatest()
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold">{label}</h4>
        <Button onClick={copy}>복사</Button>
      </div>
      <ActionStatus>
        {isLatest &&
          copied !== null &&
          (copied ? (
            <p>예시를 복사했습니다.</p>
          ) : (
            <p className="font-semibold text-red-700">
              복사하지 못했습니다. 아래 글을 직접 선택해 복사하세요.
            </p>
          ))}
      </ActionStatus>
      <pre
        role="region"
        aria-label={label}
        tabIndex={0}
        className="mt-3 max-h-96 overflow-auto rounded-lg border border-zinc-300 bg-white p-4 font-mono text-sm wrap-normal"
      >
        <code>{text}</code>
      </pre>
    </div>
  )
}
