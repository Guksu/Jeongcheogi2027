interface StepCodeProps {
  code: string
  /** 화면 읽기에 알릴 이름 */
  label: string
}

/** 단계에 딸린 코드나 SQL. 긴 줄은 이 상자 안에서만 가로로 스크롤한다 */
export function StepCode({ code, label }: StepCodeProps) {
  return (
    <pre
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto rounded-xl bg-fill p-4 font-mono text-sm leading-6 [tab-size:4]"
    >
      <code>{code}</code>
    </pre>
  )
}
