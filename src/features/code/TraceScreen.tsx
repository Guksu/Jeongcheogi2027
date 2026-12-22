import { useMemo, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { ItemMeta } from '../../components/ItemMeta'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import {
  BEFORE_START,
  buildTraceTable,
  clampStep,
  currentLine,
  isLastStep,
} from '../../lib/codeTrace'
import type { CodeProblem } from '../../lib/types'
import { CodeBlock } from './CodeBlock'
import { OutputQuiz } from './OutputQuiz'
import { TraceControls } from './TraceControls'
import { TraceTableView } from './TraceTableView'
import { useTraceLayout } from './useTraceLayout'

interface TraceScreenProps {
  problem: CodeProblem
  /** 목록에서 몇 번째 문제인지 (1부터) */
  number: number
  total: number
  /** 앞뒤 문제가 없으면 undefined */
  onPrevious: (() => void) | undefined
  onNext: (() => void) | undefined
  onList: () => void
}

/** 문제 하나를 한 줄씩 따라가는 화면. 문제가 바뀌면 key로 새로 만든다 */
export function TraceScreen({
  problem,
  number,
  total,
  onPrevious,
  onNext,
  onList,
}: TraceScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const { rootRef, headRef, barRef } = useTraceLayout()
  const answerRef = useRef<HTMLHeadingElement>(null)
  const [savedStep, setStep] = useState(BEFORE_START)
  const [revealed, setRevealed] = useState(false)

  // 다른 창에서 같은 문제를 덮어써 단계 수가 줄었을 때를 대비한다
  const step = clampStep(problem, savedStep)
  const table = useMemo(() => buildTraceTable(problem, step), [problem, step])

  function goToAnswer() {
    answerRef.current?.focus({ preventScroll: true })
    answerRef.current?.scrollIntoView({ block: 'start' })
  }

  return (
    // 아래 여백은 고정된 조작 막대에 내용이 가리지 않게 비워 둔 자리다
    <section
      ref={rootRef}
      className="group/trace min-h-dvh pb-[calc(var(--bar)+1rem)] [--bar:13rem] [--head:10rem] [@media(max-height:500px)]:pb-0"
    >
      <div ref={headRef}>
        <div className="flex items-center justify-between gap-4">
          <Button variant="text" className="-ml-2" onClick={onList}>
            문제 목록
          </Button>
          <p className="text-zinc-600 tabular-nums">
            {problem.language} · {number} / {total} 문제
          </p>
        </div>
        <ItemMeta item={problem} />
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-1 text-lg font-semibold whitespace-pre-wrap outline-none"
        >
          {problem.prompt}
        </h2>
      </div>

      <h3 className="sr-only">{problem.language} 코드</h3>
      <CodeBlock
        code={problem.code}
        activeLine={currentLine(problem, step)}
        label={`${problem.language} 코드`}
      />
      <TraceControls
        problem={problem}
        step={step}
        table={table}
        onStep={setStep}
        onGoToAnswer={revealed ? undefined : goToAnswer}
        barRef={barRef}
      />
      <TraceTableView table={table} />

      <OutputQuiz
        problem={problem}
        revealed={revealed}
        onReveal={() => setRevealed(true)}
        finished={isLastStep(problem, step)}
        headingRef={answerRef}
      />

      {total > 1 && (
        <div className="mt-10 grid grid-cols-2 gap-2">
          <Button className="scroll-mb-[calc(var(--bar)+1rem)]" disabled={!onPrevious} onClick={onPrevious}>
            이전 문제
          </Button>
          <Button className="scroll-mb-[calc(var(--bar)+1rem)]" disabled={!onNext} onClick={onNext}>
            다음 문제
          </Button>
        </div>
      )}
    </section>
  )
}
