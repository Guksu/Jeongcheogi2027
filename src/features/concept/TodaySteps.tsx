interface TodayStepsProps {
  /** 할 일마다 끝냈는지. 할 일의 순서대로 */
  steps: boolean[]
}

/** 오늘 할 일의 진행 막대. 할 일 하나가 한 칸이다 */
export function TodaySteps({ steps }: TodayStepsProps) {
  const done = steps.filter(Boolean).length

  return (
    <div className="mb-4">
      <p className="sr-only">
        오늘 할 일 {steps.length}개 중 {done}개 끝냄
      </p>
      <div aria-hidden="true" className="flex gap-1">
        {steps.map((isDone, index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full ${isDone ? 'bg-accent' : 'bg-track'}`}
          />
        ))}
      </div>
    </div>
  )
}
