import { useEffect, useRef } from 'react'
import type { QuizSession } from '../../lib/quizSession'

interface QuestionNavProps {
  session: QuizSession
  onGoTo: (index: number) => void
}

/** 문제 번호로 바로 가는 목록. 넓은 화면에서 자리가 모자라면 번호만 스크롤한다 */
export function QuestionNav({ session, onGoTo }: QuestionNavProps) {
  const listRef = useRef<HTMLOListElement>(null)
  const { currentIndex } = session

  // 지금 번호가 목록 밖에 있으면 보이게 한다. scrollIntoView는 페이지까지 움직이므로 목록만 민다
  useEffect(() => {
    const list = listRef.current
    const item = list?.children[currentIndex]
    if (!list || !item) return
    const box = list.getBoundingClientRect()
    const at = item.getBoundingClientRect()
    if (at.top < box.top) list.scrollTop += at.top - box.top
    else if (at.bottom > box.bottom) list.scrollTop += at.bottom - box.bottom
  }, [currentIndex])

  return (
    <nav aria-label="문제 번호" className="lg:flex lg:min-h-0 lg:flex-col">
      <h3 className="text-title-4 font-bold lg:text-body">문제 번호</h3>
      <p className="mt-1 text-sub text-ink-sub lg:mt-0.5">파랗게 채운 번호는 답한 문제입니다.</p>
      {/* 넓은 화면의 안쪽 여백은 스크롤 상자가 포커스 테두리를 자르지 않게 하고, 음수 여백은 44px 칸이 다섯 개 들어가게 한다 */}
      <ol
        ref={listRef}
        className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2 lg:-mx-2 lg:mt-2 lg:-mb-1 lg:min-h-0 lg:gap-1 lg:overflow-y-auto lg:p-1"
      >
        {session.questions.map((question, i) => {
          const answered = session.answers[question.id] !== undefined
          const isCurrent = i === currentIndex
          return (
            <li key={question.id}>
              <button
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`${i + 1}번, ${answered ? '답함' : '안 풂'}`}
                onClick={() => onGoTo(i)}
                className={`min-h-11 w-full rounded-lg border tabular-nums ${
                  answered ? 'bg-accent-soft font-semibold text-accent' : 'bg-fill text-ink-sub'
                } ${
                  isCurrent
                    ? 'border-accent inset-ring inset-ring-accent'
                    : 'border-transparent hover:border-ink-mute'
                }`}
              >
                {i + 1}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
