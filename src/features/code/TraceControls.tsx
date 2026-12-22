import { useRef } from 'react'
import type { Ref } from 'react'
import { Button } from '../../components/Button'
import {
  BEFORE_START,
  currentLine,
  currentNote,
  isLastStep,
  nextStep,
  prevStep,
} from '../../lib/codeTrace'
import type { TraceTable } from '../../lib/codeTrace'
import type { CodeProblem } from '../../lib/types'
import { CurrentVariables } from './CurrentVariables'
import { useOverflowing } from './useOverflowing'

/** disabled로 막으면 포커스가 사라지므로 aria-disabled로 알리고 모양만 흐리게 한다 */
const OFF = 'aria-disabled:cursor-not-allowed aria-disabled:opacity-40'
/** 폭 320px에서도 글자가 한 줄에 들어가게 여백을 줄인다 */
const STEP_BUTTON = `whitespace-nowrap max-[360px]:px-3 short:min-h-11 ${OFF}`

interface TraceControlsProps {
  problem: CodeProblem
  step: number
  /** 지금 단계까지의 변수 표 */
  table: TraceTable
  onStep: (step: number) => void
  /** 마지막 단계에서 정답 칸으로 가는 길. 정답을 이미 봤으면 넘기지 않는다 */
  onGoToAnswer?: () => void
  barRef: Ref<HTMLDivElement>
}

/**
 * 화면 아래에 고정한 조작 막대.
 * 설명과 변수 칸의 높이를 고정해서 단계가 바뀌어도 막대 높이와 버튼 자리가 그대로다.
 * 높이가 낮은 화면(가로로 든 휴대폰)과 휴대폰 자판이 올라온 동안에는 코드를 가리지 않게 비킨다.
 * 넓은 화면(lg 이상)에서는 고정하지 않고 오른쪽 칸 맨 위의 흰 면이 된다. short·low 변형보다 앞서도록 !를 붙인다.
 * 자판이 올라오면 숨고 높이를 --bar로 알려야 해서 공용 BottomBar를 쓰지 않는다.
 */
export function TraceControls({
  problem,
  step,
  table,
  onStep,
  onGoToAnswer,
  barRef,
}: TraceControlsProps) {
  const noteRef = useRef<HTMLParagraphElement>(null)
  const noteOverflows = useOverflowing(noteRef, step)
  const started = step !== BEFORE_START
  const isLast = isLastStep(problem, step)

  function move(to: number) {
    if (to !== step) onStep(to)
  }

  return (
    <div
      ref={barRef}
      role="group"
      aria-label="한 줄씩 따라가기"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] short:pt-1 short:pb-[max(0.375rem,env(safe-area-inset-bottom))] pointer-coarse:group-has-[textarea:focus]/trace:hidden low:static low:mt-4 low:rounded-2xl low:border-t-0 low:p-4 lg:static lg:mt-0! lg:block! lg:rounded-2xl lg:border-t-0 lg:p-7!"
    >
      <div className="relative mx-auto max-w-3xl px-page low:px-0 lg:max-w-none lg:px-0">
        <div role="status">
          <p className="text-sub font-semibold text-ink-sub tabular-nums">
            {started
              ? `${step + 1} / ${problem.steps.length} 단계 · ${currentLine(problem, step)}번 줄`
              : `시작 전 · 모두 ${problem.steps.length}단계`}
            {isLast && <span className="sr-only"> · 마지막 단계</span>}
          </p>
          {/* 휴대폰과 두 칸 화면에서는 세 줄, 그 사이 폭에서는 두 줄 높이. 더 길면 이 안에서 스크롤한다.
              key로 단계마다 새로 그려 스크롤을 맨 위에서 시작한다 */}
          <p
            key={step}
            ref={noteRef}
            tabIndex={noteOverflows ? 0 : undefined}
            className="h-[4.8rem] overflow-y-auto -outline-offset-2 whitespace-pre-wrap sm:h-[3.2rem] lg:mt-1 lg:h-[4.8rem]"
          >
            {started
              ? currentNote(problem, step)
              : "출력 결과를 먼저 적어 본 뒤 '다음 줄'을 눌러 시작합니다."}
          </p>
        </div>
        {isLast && onGoToAnswer && (
          // 진행 표시 줄의 오른쪽 빈 자리에 띄워 막대 높이를 바꾸지 않는다
          <Button variant="text" className="absolute -top-4 right-2 low:right-0 lg:-right-2" onClick={onGoToAnswer}>
            정답 보러 가기
          </Button>
        )}
        <CurrentVariables table={table} />
        <div className="mt-1 grid grid-cols-[auto_1fr_1fr] gap-2 short:mt-0 lg:mt-3!">
          <Button
            variant="text"
            className={`-ml-2 whitespace-nowrap short:min-h-11 ${OFF}`}
            aria-disabled={!started}
            onClick={() => move(BEFORE_START)}
          >
            처음부터
          </Button>
          <Button
            className={STEP_BUTTON}
            aria-disabled={!started}
            onClick={() => move(prevStep(problem, step))}
          >
            이전 줄
          </Button>
          <Button
            variant={isLast ? 'secondary' : 'primary'}
            className={STEP_BUTTON}
            aria-disabled={isLast}
            onClick={() => move(nextStep(problem, step))}
          >
            다음 줄
          </Button>
        </div>
      </div>
    </div>
  )
}
