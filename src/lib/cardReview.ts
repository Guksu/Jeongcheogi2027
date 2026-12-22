import { filterItems } from './questionBank'
import type { Progress } from './storage'
import type { CardKind, Flashcard, SourceType } from './types'

/**
 * 실기 단답형 플래시카드 복습의 규칙.
 * 화면과 분리된 순수 함수만 둔다. 모든 함수는 받은 값을 바꾸지 않고 새 값을 돌려준다.
 *
 * 카드 한 장 안에서 정답·초성 힌트·비유를 펼쳤는지는 화면이 따로 기억한다(여기서 다루지 않는다).
 */

/** 카드 목록 필터 */
export interface CardFilter {
  /** 전체 / 실제 기출만 / 예상 문제만 */
  sourceType: 'all' | SourceType
  /** 전체 / 이론 / SQL */
  cardKind: 'all' | CardKind
  /** 전체 또는 과목 id */
  subject: 'all' | string
}

export const DEFAULT_CARD_FILTER: CardFilter = { sourceType: 'all', cardKind: 'all', subject: 'all' }

/** 복습 범위: 필터에 맞는 전체 / 헷갈린 카드만 */
export type CardScope = 'all' | 'confused'

/** 카드를 보고 스스로 내린 판정 */
export type CardVerdict = 'known' | 'confused'

export interface CardSession {
  /** 복습 순서대로 */
  cards: Flashcard[]
  /** 지금 보고 있는 카드의 위치 (0부터). cards.length와 같으면 다 본 것 */
  currentIndex: number
  /** 카드 id → 이번 복습에서 내린 판정 */
  verdicts: Record<string, CardVerdict>
}

/**
 * 지금 위치를 0 ~ 카드 수 범위의 정수로 맞춘 값.
 * 소수는 내림하고, 음수와 NaN은 첫 카드, 카드 수를 넘으면 다 본 것으로 본다.
 */
function positionOf(session: CardSession): number {
  const index = Math.floor(session.currentIndex)
  return Number.isNaN(index) ? 0 : Math.min(Math.max(0, index), session.cards.length)
}

/** 이번에 내린 판정. 카드 id가 'constructor' 같은 말이어도 헷갈리지 않게 직접 넣은 판정만 본다 */
function verdictOf(session: CardSession, cardId: string): CardVerdict | undefined {
  return Object.hasOwn(session.verdicts, cardId) ? session.verdicts[cardId] : undefined
}

/**
 * 복습할 카드를 고른다. 순서는 all의 순서를 유지한다.
 * 1) filter(출처·종류·과목)를 적용하고
 * 2) scope가 'confused'이면 progress.confusedCardIds에 있는 것만 남긴다.
 */
export function selectCards(
  all: Flashcard[],
  filter: CardFilter,
  scope: CardScope,
  progress: Progress,
): Flashcard[] {
  // 2027 제외 항목을 숨기는 조건은 카드 필터에 없으므로 항상 함께 고른다
  const filtered = filterItems(all, {
    sourceType: filter.sourceType,
    subject: filter.subject,
    hideDeleted: false,
  }).filter((card) => filter.cardKind === 'all' || card.cardKind === filter.cardKind)
  if (scope === 'all') return filtered
  const ids = new Set(progress.confusedCardIds)
  return filtered.filter((card) => ids.has(card.id))
}

/**
 * 순서를 섞은 새 배열을 돌려준다 (피셔-예이츠 방식). 받은 배열은 바꾸지 않는다.
 * random은 0 이상 1 미만의 수를 돌려주는 함수다. 화면에서는 Math.random을 넘기고,
 * 테스트에서는 정해진 수를 돌려주는 함수를 넘겨 결과를 확인한다.
 */
export function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let last = result.length - 1; last > 0; last--) {
    const picked = Math.floor(random() * (last + 1))
    // random이 약속한 범위를 벗어나도 0 ~ last 안에서만 바꾼다
    const at = Number.isNaN(picked) ? 0 : Math.min(Math.max(0, picked), last)
    const moved = result[last]
    result[last] = result[at]
    result[at] = moved
  }
  return result
}

/** 새 복습을 만든다. currentIndex는 0, verdicts는 비어 있다 */
export function startCardSession(cards: Flashcard[]): CardSession {
  return { cards, currentIndex: 0, verdicts: {} }
}

/** 다 봤는가 (카드가 0장인 복습도 다 본 것으로 본다) */
export function isCardSessionDone(session: CardSession): boolean {
  return positionOf(session) === session.cards.length
}

/** 지금 보고 있는 카드. 다 봤으면 null */
export function currentCard(session: CardSession): Flashcard | null {
  return session.cards[positionOf(session)] ?? null
}

/**
 * 지금 카드에 판정을 적고 다음 카드로 넘어간다.
 * 다 본 복습에서는 무시한다(받은 세션을 그대로 돌려준다).
 */
export function judgeCard(session: CardSession, verdict: CardVerdict): CardSession {
  const card = currentCard(session)
  if (card === null) return session
  return {
    ...session,
    currentIndex: positionOf(session) + 1,
    verdicts: { ...session.verdicts, [card.id]: verdict },
  }
}

/**
 * 이전 카드로 돌아간다. 돌아간 카드의 이번 판정은 지운다(다시 판정하게).
 * 첫 카드에서는 무시한다(받은 세션을 그대로 돌려준다). 다 본 복습에서도 마지막 카드로 돌아갈 수 있다.
 */
export function goBackCard(session: CardSession): CardSession {
  const position = positionOf(session)
  if (position === 0) return session
  const currentIndex = position - 1
  const cardId = session.cards[currentIndex].id
  return {
    ...session,
    currentIndex,
    verdicts: Object.fromEntries(
      Object.entries(session.verdicts).filter(([id]) => id !== cardId),
    ),
  }
}

export interface CardSessionSummary {
  total: number
  /** '알겠음'으로 판정한 카드 수 */
  known: number
  /** '헷갈림'으로 판정한 카드 수 */
  confused: number
  /** 아직 판정하지 않은 카드 수 */
  remaining: number
  /** '헷갈림'으로 판정한 카드. 복습 순서대로 */
  confusedCards: Flashcard[]
}

/** 이번 복습의 요약 */
export function summarizeCardSession(session: CardSession): CardSessionSummary {
  const total = session.cards.length
  const known = session.cards.filter((card) => verdictOf(session, card.id) === 'known').length
  const confusedCards = session.cards.filter((card) => verdictOf(session, card.id) === 'confused')
  const confused = confusedCards.length
  return { total, known, confused, remaining: total - known - confused, confusedCards }
}

/**
 * 판정 하나를 학습 기록에 반영한다. 판정할 때마다 바로 부른다(도중에 그만둬도 남도록).
 * - confused: confusedCardIds에 넣는다(겹치지 않게, 기존 순서 뒤에).
 * - known: confusedCardIds에서 뺀다.
 * - 달라질 것이 없으면 받은 progress를 그대로 돌려준다.
 * - bookmarks와 wrongIds는 그대로 둔다.
 */
export function applyVerdictToProgress(
  progress: Progress,
  cardId: string,
  verdict: CardVerdict,
): Progress {
  const has = progress.confusedCardIds.includes(cardId)
  if (has === (verdict === 'confused')) return progress
  const confusedCardIds = has
    ? progress.confusedCardIds.filter((id) => id !== cardId)
    : [...progress.confusedCardIds, cardId]
  return { ...progress, confusedCardIds }
}
