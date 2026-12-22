import { RichText } from '../../components/RichText'
import type { ConceptStepNote } from '../../lib/types'

const NOTE_LABEL: Record<ConceptStepNote['kind'], string> = {
  note: '참고',
  caution: '주의',
}

/** 단계 본문에 덧붙이는 한마디 */
export function StepNote({ note }: { note: ConceptStepNote }) {
  return (
    // 상자와 글 속 코드의 바탕색이 같아 코드가 묻히므로 여기서만 흰 바탕을 준다
    <div className="rounded-xl bg-fill p-4 [&_code]:bg-surface">
      <p className="text-caption font-semibold text-ink-sub">{NOTE_LABEL[note.kind]}</p>
      <p className="mt-1 text-sub whitespace-pre-wrap">
        <RichText text={note.text} />
      </p>
    </div>
  )
}
