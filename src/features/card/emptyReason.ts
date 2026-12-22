import { DEFAULT_CARD_FILTER, selectCards } from '../../lib/cardReview'
import type { CardFilter, CardScope } from '../../lib/cardReview'
import type { Progress } from '../../lib/storage'
import type { Flashcard } from '../../lib/types'

/** 조건에 맞는 카드가 0장일 때 그 까닭을 한두 문장으로 알려 준다 */
export function emptyReason(
  all: Flashcard[],
  filter: CardFilter,
  scope: CardScope,
  progress: Progress,
): string {
  /** 조건 하나만 걸었을 때도 카드가 없는지 */
  function noneWith(only: Partial<CardFilter>, onlyScope: CardScope = 'all') {
    return selectCards(all, { ...DEFAULT_CARD_FILTER, ...only }, onlyScope, progress).length === 0
  }

  if (filter.sourceType === 'past' && noneWith({ sourceType: 'past' })) {
    return "기본 데이터에는 실제 기출이 들어 있지 않습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  if (noneWith({ cardKind: filter.cardKind })) {
    return "이 종류에는 아직 카드가 없습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  if (noneWith({ subject: filter.subject })) {
    return "이 과목에는 아직 카드가 없습니다. '문제 추가' 탭에서 넣을 수 있습니다."
  }
  if (scope === 'confused' && noneWith({}, 'confused')) {
    return "헷갈린 카드가 아직 없습니다. 카드를 보고 '헷갈림'을 누르면 여기에 모입니다."
  }
  return '이 조건을 모두 만족하는 카드가 없습니다. 출처나 종류, 과목, 범위를 바꿔 보세요.'
}
