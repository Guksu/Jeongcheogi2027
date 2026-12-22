import { useMemo, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { ItemMeta } from '../../components/ItemMeta'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { useImmersive } from '../../hooks/useImmersive'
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
  // 좁은 화면에서는 탭 줄이 사라지므로 '문제 목록' 버튼이 나가는 길이다
  useImmersive(true)
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const { rootRef, navRef, promptRef, barRef } = useTraceLayout()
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
    // 아래 여백은 고정된 조작 막대에 내용이 가리지 않게 비워 둔 자리다.
    // 넓은 화면에서는 막대가 고정되지 않으므로, 훅이 잰 --bar를 0으로 덮어 여백과 스크롤 보정을 함께 없앤다
    <section
      ref={rootRef}
      className="group/trace min-h-[calc(100dvh-var(--app-header))] pb-[calc(var(--bar)+1rem)] [--bar:13rem] [--head:10rem] low:pb-0 lg:min-h-0 lg:scroll-mt-10 lg:pb-0 lg:[--bar:0px]!"
    >
      {/* 아래 여백까지 높이로 재므로 바깥 여백(margin)을 주지 않는다 */}
      <div ref={navRef} className="flex items-center justify-between gap-4 lg:pb-2">
        <Button variant="text" className="-ml-2 whitespace-nowrap" onClick={onList}>
          문제 목록
        </Button>
        <p className="text-caption text-ink-mute tabular-nums">
          {problem.language} · {number} / {total} 문제
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="lg:sticky lg:top-[calc(var(--app-header)+1.5rem)] lg:max-h-[calc(100dvh-var(--app-header)-3rem)] lg:overflow-y-auto">
          {/* 아래 코드 상자와 이어 한 면으로 보이게 위쪽 모서리만 둥글린다. 높이는 --head에 함께 잰다 */}
          <div
            ref={promptRef}
            className="rounded-t-2xl bg-surface px-5 py-4 short:py-3 lg:px-7 lg:py-5!"
          >
            <ItemMeta item={problem} />
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 text-title-4 font-bold whitespace-pre-wrap outline-none"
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
        </div>

        <div>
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
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                className="scroll-mb-[calc(var(--bar)+1rem)]"
                disabled={!onPrevious}
                onClick={onPrevious}
              >
                이전 문제
              </Button>
              <Button
                className="scroll-mb-[calc(var(--bar)+1rem)]"
                disabled={!onNext}
                onClick={onNext}
              >
                다음 문제
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
