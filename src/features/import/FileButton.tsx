import { useRef } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { Button } from '../../components/Button'

interface FileButtonProps {
  onText: (text: string, fileName: string) => void
  onError: (message: string) => void
  children: ReactNode
}

/** JSON 파일을 골라 그 안의 글을 넘겨주는 버튼 */
export function FileButton({ onText, onError, children }: FileButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    let text: string
    try {
      text = await file.text()
    } catch {
      onError('파일을 읽지 못했습니다. 파일이 그 자리에 있는지 확인하고 다시 고르세요.')
      return
    } finally {
      // 같은 파일을 고쳐서 다시 골라도 알아차리도록 비운다
      input.value = ''
    }
    onText(text, file.name)
  }

  return (
    <>
      <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={read} />
      <Button onClick={() => inputRef.current?.click()}>{children}</Button>
    </>
  )
}
