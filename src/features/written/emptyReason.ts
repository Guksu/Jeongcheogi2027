import { selectQuestions } from '../../lib/quizSession'
import type { QuizScope } from '../../lib/quizSession'
import type { ItemFilter } from '../../lib/questionBank'
import type { Progress } from '../../lib/storage'
import type { WrittenQuestion } from '../../lib/types'

/** 조건에 맞는 문제가 0개일 때 그 까닭을 한두 문장으로 알려 준다 */
export function emptyReason(
  all: WrittenQuestion[],
  filter: ItemFilter,
  scope: QuizScope,
  progress: Progress,
): string {
  if (filter.sourceType === 'past' && !all.some((q) => q.sourceType === 'past')) {
    return "기본 데이터에는 실제 기출이 들어 있지 않습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  if (filter.subject !== 'all' && !all.some((q) => q.subject === filter.subject)) {
    return "이 과목에는 아직 문제가 없습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  if (scope === 'wrong' && !all.some((q) => progress.wrongIds.includes(q.id))) {
    return '틀린 문제 기록이 아직 없습니다. 문제를 풀고 결과를 보면 틀린 문제가 여기에 모입니다.'
  }
  if (scope === 'bookmarked' && !all.some((q) => progress.bookmarks.includes(q.id))) {
    return '북마크한 문제가 아직 없습니다. 문제를 풀 때 북마크를 누르면 여기에 모입니다.'
  }
  if (filter.hideDeleted) {
    const shown = selectQuestions(all, { ...filter, hideDeleted: false }, scope, progress)
    if (shown.length > 0) {
      return `조건에 맞는 문제가 모두 2027 개편 제외 항목입니다. 숨기기를 끄면 ${shown.length}문제를 풀 수 있습니다.`
    }
  }
  return '이 조건을 모두 만족하는 문제가 없습니다. 출처나 과목, 범위를 바꿔 보세요.'
}
