import { useMemo, useState } from 'react'
import { useStudyItems } from '../../hooks/useStudyItems'
import { DEFAULT_CODE_FILTER, filterCodeProblems } from '../../lib/codeTrace'
import type { CodeFilter } from '../../lib/codeTrace'
import { itemsOfType } from '../../lib/questionBank'
import { ProblemListScreen } from './ProblemListScreen'
import { TraceScreen } from './TraceScreen'

/** 코드 트레이서 탭. 고른 문제가 없으면 목록, 있으면 따라가기 화면을 보여 준다 */
export function CodeTab() {
  const { items } = useStudyItems()
  const problems = useMemo(() => itemsOfType(items, 'code'), [items])

  const [filter, setFilter] = useState<CodeFilter>(DEFAULT_CODE_FILTER)
  const [openId, setOpenId] = useState<string | null>(null)
  const [hasOpened, setHasOpened] = useState(false)

  const shown = filterCodeProblems(problems, filter)
  const index = shown.findIndex((problem) => problem.id === openId)
  const problem = shown[index]

  function open(id: string) {
    setHasOpened(true)
    setOpenId(id)
  }

  if (!problem) {
    return (
      <ProblemListScreen
        problems={problems}
        shown={shown}
        filter={filter}
        onFilterChange={setFilter}
        onOpen={open}
        focusOnMount={hasOpened}
      />
    )
  }

  const previous = shown[index - 1]
  const next = shown[index + 1]

  return (
    // key를 바꿔 문제마다 단계, 입력칸, 정답 공개 상태를 처음부터 시작한다
    <TraceScreen
      key={problem.id}
      problem={problem}
      number={index + 1}
      total={shown.length}
      onPrevious={previous && (() => open(previous.id))}
      onNext={next && (() => open(next.id))}
      onList={() => setOpenId(null)}
    />
  )
}
