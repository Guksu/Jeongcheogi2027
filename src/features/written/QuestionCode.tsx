interface QuestionCodeProps {
  code: string[]
  label?: string
}

/** 필기 문제에 딸린 코드·SQL·표. 긴 줄은 이 상자 안에서만 가로로 스크롤한다 */
export function QuestionCode({ code, label }: QuestionCodeProps) {
  return (
    <figure className="mt-3">
      {label && <figcaption className="text-sm font-semibold text-zinc-600">{label}</figcaption>}
      <pre
        role="region"
        aria-label={label ?? '문제에 딸린 코드'}
        tabIndex={0}
        className="mt-1 overflow-x-auto rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm leading-6 [tab-size:4]"
      >
        <code>{code.join('\n')}</code>
      </pre>
    </figure>
  )
}
