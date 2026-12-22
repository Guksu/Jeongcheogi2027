import { Button } from '../../components/Button'
import { Surface } from '../../components/Surface'
import { subjectName } from '../../lib/examConfig'
import type { Concept } from '../../lib/types'

interface ContinueReadingProps {
  /** 이어서 읽을 개념. 모두 읽었으면 null */
  concept: Concept | null
  /** 읽은 개념이 하나라도 있는지 */
  hasRead: boolean
  onOpen: (id: string) => void
}

/** 목록 맨 위의 면. 다음에 읽을 글 하나를 바로 열게 한다 */
export function ContinueReading({ concept, hasRead, onOpen }: ContinueReadingProps) {
  if (concept === null) {
    return (
      <Surface>
        <p className="text-title-4 font-bold">모두 읽었어요</p>
        <p className="mt-1 text-sub text-ink-sub">다시 보고 싶은 글은 아래에서 고를 수 있어요.</p>
      </Surface>
    )
  }

  return (
    <Surface
      as="section"
      aria-labelledby="concept-continue"
      className="lg:flex lg:items-center lg:justify-between lg:gap-8"
    >
      <div className="min-w-0">
        <p className="text-caption text-ink-mute">
          {subjectName(concept.subject)} · {concept.unit}
        </p>
        <h3 id="concept-continue" className="mt-1 text-title-4 font-bold">
          {concept.title}
        </h3>
        <p className="mt-1 text-sub text-ink-sub">{concept.summary}</p>
      </div>
      <Button
        variant="primary"
        className="mt-4 w-full lg:mt-0 lg:w-auto lg:min-w-40 lg:shrink-0"
        aria-describedby="concept-continue"
        onClick={() => onOpen(concept.id)}
      >
        {hasRead ? '이어서 읽기' : '처음부터 읽기'}
      </Button>
    </Surface>
  )
}
