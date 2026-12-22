import { useMemo } from 'react'
import { parseRich } from '../lib/richText'

/** 굵게와 코드 꾸밈이 든 글. 문단 태그는 부르는 쪽에서 감싼다 */
export function RichText({ text }: { text: string }) {
  const nodes = useMemo(() => parseRich(text), [text])

  return nodes.map((node, i) => {
    if (typeof node === 'string') return node
    if (node.tag === 'b') {
      return (
        <b key={i} className="font-semibold">
          {node.text}
        </b>
      )
    }
    // 긴 코드가 줄을 넘어가면 줄마다 바탕과 여백을 따로 그린다
    return (
      <code
        key={i}
        className="rounded-md bg-fill box-decoration-clone px-1.5 py-0.5 font-mono text-[0.9em] wrap-anywhere"
      >
        {node.text}
      </code>
    )
  })
}
