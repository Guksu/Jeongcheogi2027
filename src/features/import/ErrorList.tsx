import { Button } from '../../components/Button'
import type { ValidationError } from '../../lib/validate'
import { useShowMore } from './useShowMore'

const PAGE = 20

function place({ index, id, field }: ValidationError): string {
  if (index < 0) return '전체'
  const position = `${index + 1}번째 문제`
  return `${id ? `${position} (id: ${id})` : position} · ${field}`
}

/** 몇 번째 문제의 어느 필드가 왜 틀렸는지 보여 준다. 많으면 나눠서 펼친다 */
export function ErrorList({ errors }: { errors: ValidationError[] }) {
  const { listRef, limit, showMore } = useShowMore<HTMLUListElement>(PAGE, PAGE)
  const rest = errors.length - limit

  return (
    <>
      <ul ref={listRef} className="mt-3 grid gap-2">
        {errors.slice(0, limit).map((error, i) => (
          <li key={i} tabIndex={-1} className="min-w-0 rounded-xl bg-bad-soft px-4 py-3">
            <p className="text-caption font-semibold text-bad">{place(error)}</p>
            <p className="mt-0.5 text-sub">{error.message}</p>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <Button onClick={showMore} className="mt-4">
          오류 {Math.min(rest, PAGE)}개 더 보기 (남은 {rest}개)
        </Button>
      )}
    </>
  )
}
