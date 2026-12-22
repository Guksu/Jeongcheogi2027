import { useId, useState } from 'react'
import type { Ref } from 'react'
import { Button } from '../../components/Button'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { checkOutput } from '../../lib/codeTrace'
import type { CodeProblem } from '../../lib/types'

type Verdict = 'correct' | 'wrong' | 'blank'

interface OutputQuizProps {
  problem: CodeProblem
  revealed: boolean
  onReveal: () => void
  /** 마지막 단계까지 왔으면 정답 보기를 가장 눈에 띄는 버튼으로 바꾼다 */
  finished: boolean
  headingRef: Ref<HTMLHeadingElement>
}

/** 출력 결과를 적어 보고 정답과 견주는 칸 */
export function OutputQuiz({ problem, revealed, onReveal, finished, headingRef }: OutputQuizProps) {
  const id = useId()
  const [answer, setAnswer] = useState('')
  const [verdict, setVerdict] = useState<Verdict | null>(null)

  function check() {
    if (checkOutput(problem, answer)) setVerdict('correct')
    else setVerdict(answer.trim() === '' ? 'blank' : 'wrong')
  }

  return (
    <section className="mt-10 border-t border-zinc-200 pt-6">
      <h3 ref={headingRef} tabIndex={-1} className="scroll-mt-4 text-lg font-semibold outline-none">
        출력 결과 맞히기
      </h3>
      <label htmlFor={`${id}-answer`} className="mt-1 block">
        코드를 따라가기 전에 출력 결과를 먼저 적어 보세요.
      </label>
      <p id={`${id}-hint`} className="text-sm text-zinc-600">
        줄바꿈과 빈칸, 대소문자까지 화면에 나오는 그대로 적습니다.
      </p>
      <textarea
        id={`${id}-answer`}
        aria-describedby={`${id}-hint`}
        rows={3}
        value={answer}
        onChange={(event) => {
          setAnswer(event.target.value)
          setVerdict(null)
        }}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        className="mt-3 block w-full scroll-mb-[calc(var(--bar)+1rem)] rounded-lg border border-zinc-400 bg-white px-4 py-3 font-mono text-base hover:border-zinc-500"
      />

      <div role="status">
        {verdict === 'correct' && (
          <p className="mt-3 text-lg font-semibold text-green-700">정답입니다.</p>
        )}
        {verdict === 'wrong' && (
          <>
            <p className="mt-3 text-lg font-semibold text-red-700">오답입니다.</p>
            {!revealed && (
              <p>코드를 한 줄씩 따라가며 어디서 값이 달라졌는지 찾아보고 다시 적어 보세요.</p>
            )}
          </>
        )}
        {verdict === 'blank' && <p className="mt-3">출력 결과를 적은 뒤 확인을 누르세요.</p>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button className="scroll-mb-[calc(var(--bar)+1rem)]" onClick={check}>
          확인
        </Button>
        {!revealed && (
          <Button
            variant={finished ? 'primary' : 'text'}
            className="scroll-mb-[calc(var(--bar)+1rem)]"
            onClick={onReveal}
          >
            정답과 해설 보기
          </Button>
        )}
      </div>

      {revealed && <RevealedAnswer problem={problem} />}
    </section>
  )
}

function RevealedAnswer({ problem }: { problem: CodeProblem }) {
  // 누른 버튼이 사라지므로 새로 나온 정답 제목으로 포커스를 옮긴다
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <div className="mt-8">
      <h4 ref={headingRef} tabIndex={-1} className="scroll-mb-[calc(var(--bar)+8rem)] font-semibold outline-none">
        정답
      </h4>
      <pre
        role="region"
        aria-label="정답 출력"
        tabIndex={0}
        className="mt-2 scroll-mb-[calc(var(--bar)+1rem)] overflow-x-auto rounded-lg border border-green-700 bg-white px-4 py-3 font-mono text-base"
      >
        {problem.expectedOutput}
      </pre>
      <h4 className="mt-6 font-semibold">해설</h4>
      <p className="mt-1 whitespace-pre-wrap">{problem.explanation}</p>
    </div>
  )
}
