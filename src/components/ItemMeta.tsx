import { formatExamYear, subjectName } from '../lib/examConfig'
import type { BaseItem } from '../lib/types'

/** 문제의 출처, 과목, 주제를 보여 주는 줄 */
export function ItemMeta({ item }: { item: BaseItem }) {
  const source =
    item.sourceType === 'past' ? `기출 ${formatExamYear(item.examYear)}`.trim() : '예상 문제'

  return (
    <div className="text-sm text-zinc-600">
      <p>
        <span className="font-semibold text-zinc-900">{source}</span>
        {` · ${subjectName(item.subject)} · ${item.topic}`}
      </p>
      {item.deletedIn2027 && <p className="font-semibold text-zinc-900">2027 개편 제외</p>}
      {item.legacySubject && <p>기출 당시 과목: {item.legacySubject}</p>}
    </div>
  )
}
