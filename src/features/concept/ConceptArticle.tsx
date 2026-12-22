import type { Concept } from '../../lib/types'

/** 개념 글의 본문. 한 줄이 너무 길지 않게 폭을 제한한다 */
export function ConceptArticle({ concept }: { concept: Concept }) {
  return (
    <div className="max-w-[65ch] leading-[1.75]">
      <p className="mt-4 text-lg leading-[1.6] font-semibold">{concept.summary}</p>

      <div className="mt-6 grid gap-4">
        {concept.body.map((paragraph, i) => (
          <p key={i} className="whitespace-pre-wrap">
            {paragraph}
          </p>
        ))}
      </div>

      {concept.terms.length > 0 && (
        <>
          <h3 className="mt-10 text-lg font-bold">용어 풀이</h3>
          <dl className="mt-3 grid gap-4">
            {concept.terms.map(({ term, meaning }, i) => (
              <div key={i}>
                <dt className="font-semibold">{term}</dt>
                <dd className="whitespace-pre-wrap">{meaning}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <h3 className="mt-10 text-lg font-bold">예시</h3>
      <p className="mt-2 whitespace-pre-wrap">{concept.example}</p>

      <h3 className="mt-10 text-lg font-bold">시험 요령</h3>
      <p className="mt-2 whitespace-pre-wrap">{concept.examTip}</p>
    </div>
  )
}
