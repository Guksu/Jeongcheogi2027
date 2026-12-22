import type { QuizSession } from '../../lib/quizSession'

interface QuestionNavProps {
  session: QuizSession
  onGoTo: (index: number) => void
}

/** 문제 번호로 바로 가는 목록 */
export function QuestionNav({ session, onGoTo }: QuestionNavProps) {
  return (
    <nav aria-label="문제 번호" className="mt-10">
      <h3 className="font-semibold">문제 번호</h3>
      <p className="text-sm text-zinc-600">회색으로 채운 번호는 답한 문제입니다.</p>
      <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {session.questions.map((question, i) => {
          const answered = session.answers[question.id] !== undefined
          const isCurrent = i === session.currentIndex
          return (
            <li key={question.id}>
              <button
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`${i + 1}번, ${answered ? '답함' : '안 풂'}`}
                onClick={() => onGoTo(i)}
                className={`min-h-11 w-full rounded-lg border tabular-nums hover:border-zinc-500 ${
                  answered
                    ? 'border-zinc-300 bg-zinc-300 font-semibold text-zinc-900'
                    : 'border-zinc-300 bg-white text-zinc-600'
                } ${isCurrent ? 'border-zinc-900 inset-ring inset-ring-zinc-900' : ''}`}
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
