import { describe, expect, it } from 'vitest'
import cardData from '../data/practical_cards.json'
import {
  applyVerdictToProgress,
  currentCard,
  DEFAULT_CARD_FILTER,
  goBackCard,
  isCardSessionDone,
  judgeCard,
  selectCards,
  shuffled,
  startCardSession,
  summarizeCardSession,
  type CardFilter,
  type CardSession,
  type CardVerdict,
} from './cardReview'
import { EMPTY_PROGRESS, type Progress } from './storage'
import type { Flashcard } from './types'

function card(id: string, overrides: Partial<Flashcard> = {}): Flashcard {
  return {
    id,
    type: 'card',
    sourceType: 'expected',
    examYear: null,
    subject: 'db',
    topic: '주제',
    deletedIn2027: false,
    cardKind: 'theory',
    question: '질문',
    answer: '정답',
    keywords: [],
    chosungHint: 'ㅈㄷ',
    analogy: '비유',
    ...overrides,
  }
}

/** 카드 a, b, c로 시작한 복습 */
function start(cards = [card('a'), card('b'), card('c')]): CardSession {
  return startCardSession(cards)
}

/** 지금 카드부터 차례로 판정한다 */
function judgeAll(session: CardSession, verdicts: CardVerdict[]): CardSession {
  return verdicts.reduce(judgeCard, session)
}

function progress(overrides: Partial<Progress> = {}): Progress {
  return { ...EMPTY_PROGRESS, ...overrides }
}

function ids(cards: Flashcard[]): string[] {
  return cards.map((c) => c.id)
}

/** 정해진 수를 차례로 돌려주는 random */
function sequence(...values: number[]): () => number {
  let next = 0
  return () => values[next++]
}

/** 안쪽까지 얼려서, 함수가 원본을 바꾸려 하면 오류가 나게 한다 */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

describe('selectCards', () => {
  const all = [
    card('a'),
    card('past', { sourceType: 'past', examYear: { year: 2024, round: 1 } }),
    card('sql', { cardKind: 'sql' }),
    card('sw', { subject: 'sw-dev' }),
    card('b'),
  ]
  const pick = (filter: Partial<CardFilter>) =>
    ids(selectCards(all, { ...DEFAULT_CARD_FILTER, ...filter }, 'all', EMPTY_PROGRESS))

  it('기본 필터는 모든 카드를 원래 순서대로 고른다', () => {
    expect(pick({})).toEqual(['a', 'past', 'sql', 'sw', 'b'])
  })

  it('출처·종류·과목 필터를 각각 적용한다', () => {
    expect(pick({ sourceType: 'past' })).toEqual(['past'])
    expect(pick({ sourceType: 'expected' })).toEqual(['a', 'sql', 'sw', 'b'])
    expect(pick({ cardKind: 'sql' })).toEqual(['sql'])
    expect(pick({ cardKind: 'theory' })).toEqual(['a', 'past', 'sw', 'b'])
    expect(pick({ subject: 'sw-dev' })).toEqual(['sw'])
  })

  it('여러 필터를 함께 걸면 모두 맞는 카드만 고른다', () => {
    expect(pick({ sourceType: 'expected', cardKind: 'theory', subject: 'db' })).toEqual(['a', 'b'])
    expect(pick({ cardKind: 'sql', subject: 'sw-dev' })).toEqual([])
  })

  it('헷갈린 카드만: 기록 순서가 아니라 원래 카드 순서를 따른다', () => {
    const p = progress({ confusedCardIds: ['b', '없는-id', 'a'], bookmarks: ['sw'], wrongIds: ['sql'] })
    expect(ids(selectCards(all, DEFAULT_CARD_FILTER, 'confused', p))).toEqual(['a', 'b'])
  })

  it('헷갈린 카드여도 필터에 맞지 않으면 뺀다', () => {
    const p = progress({ confusedCardIds: ['a', 'sql'] })
    const filter: CardFilter = { ...DEFAULT_CARD_FILTER, cardKind: 'sql' }
    expect(ids(selectCards(all, filter, 'confused', p))).toEqual(['sql'])
  })

  it('전체 범위는 헷갈림 기록을 보지 않는다', () => {
    const p = progress({ confusedCardIds: ['a'] })
    expect(selectCards(all, DEFAULT_CARD_FILTER, 'all', p)).toHaveLength(5)
  })

  it('2027 개편에서 빠진 카드도 고른다', () => {
    const deleted = [card('deleted', { deletedIn2027: true })]
    expect(ids(selectCards(deleted, DEFAULT_CARD_FILTER, 'all', EMPTY_PROGRESS))).toEqual(['deleted'])
  })

  it('맞는 카드가 없으면 빈 배열이다', () => {
    expect(selectCards(all, DEFAULT_CARD_FILTER, 'confused', EMPTY_PROGRESS)).toEqual([])
    expect(selectCards([], DEFAULT_CARD_FILTER, 'all', EMPTY_PROGRESS)).toEqual([])
  })
})

describe('shuffled', () => {
  it('정해진 random이면 피셔-예이츠 순서 그대로 섞인다', () => {
    // 뒤에서부터 4·3·2번째 자리를 0·2·0번 위치와 바꾼다
    expect(shuffled(['a', 'b', 'c', 'd'], sequence(0, 0.7, 0.4))).toEqual(['b', 'd', 'c', 'a'])
  })

  it('늘 0이면 맨 앞과 바꾸고, 1에 아주 가까우면 제자리다', () => {
    expect(shuffled([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1])
    expect(shuffled([1, 2, 3, 4], () => 1 - Number.EPSILON / 2)).toEqual([1, 2, 3, 4])
  })

  it('나올 수 있는 순서가 모두 한 번씩 나온다', () => {
    // 3장이면 첫 번째 뽑기 3가지 × 두 번째 뽑기 2가지 = 6가지
    const results = [0, 1, 2].flatMap((i) =>
      [0, 1].map((j) => shuffled(['a', 'b', 'c'], sequence((i + 0.5) / 3, (j + 0.5) / 2)).join('')),
    )
    expect(results.sort()).toEqual(['abc', 'acb', 'bac', 'bca', 'cab', 'cba'])
  })

  it('random이 약속을 어겨도 원소를 잃지 않는다', () => {
    for (const bad of [1, 1.5, 100, -0.1, -5, NaN, Infinity, -Infinity]) {
      const result = shuffled([1, 2, 2, 3, 4], () => bad)
      expect(result).toHaveLength(5)
      expect(result.sort()).toEqual([1, 2, 2, 3, 4])
    }
  })

  it('0장과 1장도 새 배열로 돌려준다', () => {
    const empty: string[] = []
    const one = ['a']
    expect(shuffled(empty, () => 0)).toEqual([])
    expect(shuffled(empty, () => 0)).not.toBe(empty)
    expect(shuffled(one, () => 0)).toEqual(['a'])
    expect(shuffled(one, () => 0)).not.toBe(one)
  })
})

describe('startCardSession', () => {
  it('첫 카드에서 시작하고 판정은 비어 있다', () => {
    const cards = [card('a'), card('b')]
    expect(startCardSession(cards)).toEqual({ cards, currentIndex: 0, verdicts: {} })
  })
})

describe('currentCard와 isCardSessionDone', () => {
  it('마지막 카드를 판정해야 다 본 것이다', () => {
    const last = judgeAll(start(), ['known', 'known'])
    expect(currentCard(last)?.id).toBe('c')
    expect(isCardSessionDone(last)).toBe(false)

    const done = judgeCard(last, 'known')
    expect(currentCard(done)).toBeNull()
    expect(isCardSessionDone(done)).toBe(true)
  })

  it('카드가 0장이면 처음부터 다 본 것이다', () => {
    expect(isCardSessionDone(start([]))).toBe(true)
    expect(currentCard(start([]))).toBeNull()
  })
})

describe('judgeCard', () => {
  it('지금 카드에 판정을 적고 다음 카드로 넘어간다', () => {
    const first = judgeCard(start(), 'confused')
    expect(first).toMatchObject({ currentIndex: 1, verdicts: { a: 'confused' } })
    const second = judgeCard(first, 'known')
    expect(second.currentIndex).toBe(2)
    expect(second.verdicts).toEqual({ a: 'confused', b: 'known' })
  })

  it('다 본 복습에서는 무시한다', () => {
    const done = judgeAll(start(), ['known', 'known', 'known'])
    expect(judgeCard(done, 'confused')).toBe(done)
    const empty = start([])
    expect(judgeCard(empty, 'known')).toBe(empty)
  })
})

describe('goBackCard', () => {
  it('이전 카드로 돌아가고 그 카드의 판정만 지운다', () => {
    const back = goBackCard(judgeAll(start(), ['known', 'confused']))
    expect(back.currentIndex).toBe(1)
    expect(back.verdicts).toEqual({ a: 'known' })
  })

  it('첫 카드에서는 무시한다', () => {
    const session = start()
    expect(goBackCard(session)).toBe(session)
    const empty = start([])
    expect(goBackCard(empty)).toBe(empty)
  })

  it('다 본 뒤에도 마지막 카드로 돌아가고 그 판정을 지운다', () => {
    const back = goBackCard(judgeAll(start(), ['known', 'confused', 'confused']))
    expect(currentCard(back)?.id).toBe('c')
    expect(isCardSessionDone(back)).toBe(false)
    expect(back.verdicts).toEqual({ a: 'known', b: 'confused' })
  })

  it('돌아간 카드를 다른 판정으로 다시 판정할 수 있다', () => {
    const back = goBackCard(judgeAll(start(), ['known', 'confused']))
    const again = judgeCard(back, 'known')
    expect(again.currentIndex).toBe(2)
    expect(again.verdicts).toEqual({ a: 'known', b: 'known' })
  })

  it('첫 카드까지 계속 돌아가면 판정이 모두 지워진다', () => {
    const back = goBackCard(goBackCard(judgeAll(start(), ['known', 'confused'])))
    expect(back).toEqual(start())
  })
})

describe('summarizeCardSession', () => {
  it('판정별로 세고 헷갈린 카드를 복습 순서대로 모은다', () => {
    const session = judgeAll(start([card('z'), card('b'), card('a'), card('c')]), [
      'confused',
      'known',
      'confused',
    ])
    const summary = summarizeCardSession(session)
    expect(summary).toMatchObject({ total: 4, known: 1, confused: 2, remaining: 1 })
    expect(ids(summary.confusedCards)).toEqual(['z', 'a'])
  })

  it('어느 때든 알겠음·헷갈림·남음을 더하면 전체와 같다', () => {
    let session = start()
    const check = () => {
      const { total, known, confused, remaining } = summarizeCardSession(session)
      expect(total).toBe(3)
      expect(known + confused + remaining).toBe(total)
    }
    check()
    for (const verdict of ['known', 'confused', 'known'] as const) {
      session = judgeCard(session, verdict)
      check()
    }
    session = goBackCard(session)
    check()
    expect(summarizeCardSession(session).remaining).toBe(1)
  })

  it('카드가 0장이면 모두 0이다', () => {
    expect(summarizeCardSession(start([]))).toEqual({
      total: 0,
      known: 0,
      confused: 0,
      remaining: 0,
      confusedCards: [],
    })
  })
})

describe('특별한 이름의 카드 id', () => {
  it.each(['constructor', '__proto__', 'toString'])("id가 '%s'여도 판정이 틀리지 않는다", (id) => {
    const session = start([card(id), card('b')])
    expect(summarizeCardSession(session)).toMatchObject({ known: 0, confused: 0, remaining: 2 })

    const judged = judgeAll(session, ['confused', 'known'])
    const summary = summarizeCardSession(judged)
    expect(summary).toMatchObject({ known: 1, confused: 1, remaining: 0 })
    expect(ids(summary.confusedCards)).toEqual([id])

    // 다른 카드의 판정을 지울 때도 남아 있어야 한다
    const back = goBackCard(judged)
    expect(summarizeCardSession(back)).toMatchObject({ known: 0, confused: 1, remaining: 1 })
    expect(summarizeCardSession(goBackCard(back)).remaining).toBe(2)
  })
})

describe('범위를 벗어난 currentIndex', () => {
  const at = (currentIndex: number): CardSession => ({ ...start(), currentIndex })

  it('음수와 NaN은 첫 카드로 본다', () => {
    for (const index of [-1, -0.5, -Infinity, NaN]) {
      const session = at(index)
      expect(currentCard(session)?.id).toBe('a')
      expect(isCardSessionDone(session)).toBe(false)
      expect(goBackCard(session)).toBe(session)
      expect(judgeCard(session, 'known')).toMatchObject({ currentIndex: 1, verdicts: { a: 'known' } })
    }
  })

  it('카드 수를 넘으면 다 본 것으로 본다', () => {
    for (const index of [4, 100, Infinity]) {
      const session = at(index)
      expect(currentCard(session)).toBeNull()
      expect(isCardSessionDone(session)).toBe(true)
      expect(judgeCard(session, 'known')).toBe(session)
      expect(goBackCard(session).currentIndex).toBe(2)
    }
  })

  it('소수는 내림한다', () => {
    const session = at(1.7)
    expect(currentCard(session)?.id).toBe('b')
    expect(judgeCard(session, 'known')).toMatchObject({ currentIndex: 2, verdicts: { b: 'known' } })
    expect(goBackCard(session).currentIndex).toBe(0)
  })
})

describe('applyVerdictToProgress', () => {
  it('헷갈림은 기존 순서 뒤에 넣는다', () => {
    const before = progress({ confusedCardIds: ['b', 'a'] })
    expect(applyVerdictToProgress(before, 'c', 'confused').confusedCardIds).toEqual(['b', 'a', 'c'])
  })

  it('알겠음은 헷갈린 목록에서 뺀다', () => {
    const before = progress({ confusedCardIds: ['b', 'a', 'c'] })
    expect(applyVerdictToProgress(before, 'a', 'known').confusedCardIds).toEqual(['b', 'c'])
  })

  it('이미 겹쳐 저장된 id도 알겠음이면 모두 뺀다', () => {
    const before = progress({ confusedCardIds: ['a', 'b', 'a'] })
    expect(applyVerdictToProgress(before, 'a', 'known').confusedCardIds).toEqual(['b'])
  })

  it('달라질 것이 없으면 받은 기록을 그대로 돌려준다', () => {
    const before = progress({ confusedCardIds: ['a'] })
    expect(applyVerdictToProgress(before, 'a', 'confused')).toBe(before)
    expect(applyVerdictToProgress(before, 'b', 'known')).toBe(before)
  })

  it('북마크와 틀린 문제는 그대로 둔다', () => {
    const before = progress({ bookmarks: ['a'], wrongIds: ['a', 'w'], confusedCardIds: ['a'] })
    expect(applyVerdictToProgress(before, 'a', 'known')).toEqual({
      bookmarks: ['a'],
      wrongIds: ['a', 'w'],
      confusedCardIds: [],
      readConceptIds: [],
      conceptReviews: {},
      roadmapDoneOn: {},
    })
    expect(applyVerdictToProgress(before, 'b', 'confused')).toMatchObject({
      bookmarks: ['a'],
      wrongIds: ['a', 'w'],
    })
  })
})

describe('원본 불변', () => {
  it('어떤 함수도 받은 카드·세션·기록을 바꾸지 않는다', () => {
    const cards = freeze([card('a'), card('b'), card('c')])
    const before = freeze(progress({ confusedCardIds: ['b'], bookmarks: ['a'] }))
    selectCards(cards, freeze({ ...DEFAULT_CARD_FILTER }), 'confused', before)
    shuffled(cards, () => 0)
    applyVerdictToProgress(before, 'a', 'confused')
    applyVerdictToProgress(before, 'b', 'known')

    const started = freeze(startCardSession(cards))
    const judged = freeze(judgeCard(started, 'known'))
    goBackCard(judged)
    summarizeCardSession(judged)

    expect(ids(cards)).toEqual(['a', 'b', 'c'])
    expect(started).toEqual({ cards, currentIndex: 0, verdicts: {} })
    expect(judged.verdicts).toEqual({ a: 'known' })
    expect(before.confusedCardIds).toEqual(['b'])
  })
})

describe('기본 데이터로 끝까지 복습하기', () => {
  it('기본 카드를 섞어 다 보고, 헷갈린 카드만 다시 볼 수 있다', () => {
    const all = cardData as Flashcard[]
    const isHard = (card: Flashcard) => card.cardKind === 'sql' || card.subject === 'info-sys'
    const hardIds = ids(all.filter(isHard))
    const picked = selectCards(all, DEFAULT_CARD_FILTER, 'all', EMPTY_PROGRESS)
    expect(picked).toHaveLength(all.length)

    let session = startCardSession(shuffled(picked, () => 0))
    let record = EMPTY_PROGRESS
    for (let now = currentCard(session); now !== null; now = currentCard(session)) {
      const verdict = isHard(now) ? 'confused' : 'known'
      record = applyVerdictToProgress(record, now.id, verdict)
      session = judgeCard(session, verdict)
    }

    expect(isCardSessionDone(session)).toBe(true)
    const summary = summarizeCardSession(session)
    expect(summary).toMatchObject({
      total: all.length,
      known: all.length - hardIds.length,
      confused: hardIds.length,
      remaining: 0,
    })
    expect(ids(summary.confusedCards)).toEqual(record.confusedCardIds)
    expect(ids(selectCards(all, DEFAULT_CARD_FILTER, 'confused', record))).toEqual(hardIds)
  })
})
