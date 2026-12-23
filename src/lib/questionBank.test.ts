import { describe, expect, it } from 'vitest'
import { builtinItems, combineItems } from './builtinItems'
import { builtinWritten, combineWritten } from './builtinWritten'
import { DEFAULT_FILTER, filterItems, itemsOfType, mergeItems } from './questionBank'
import type { Flashcard, StudyItem, WrittenQuestion } from './types'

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
    keywords: ['키워드'],
    chosungHint: 'ㅈㄷ',
    analogy: '비유',
    ...overrides,
  }
}

describe('mergeItems', () => {
  const base: StudyItem[] = [card('a'), card('b')]

  it('새 id는 뒤에 붙인다', () => {
    const result = mergeItems(base, [card('c')], 'skip')
    expect(result.merged.map((i) => i.id)).toEqual(['a', 'b', 'c'])
    expect(result.added).toEqual(['c'])
  })

  it('덮어쓰기: 같은 id는 새 것으로 바꾸고 자리는 그대로 둔다', () => {
    const result = mergeItems(base, [card('a', { answer: '바뀐 정답' })], 'overwrite')
    expect(result.merged.map((i) => i.id)).toEqual(['a', 'b'])
    expect((result.merged[0] as Flashcard).answer).toBe('바뀐 정답')
    expect(result.updated).toEqual(['a'])
  })

  it('건너뛰기: 같은 id는 기존 것을 둔다', () => {
    const result = mergeItems(base, [card('a', { answer: '바뀐 정답' })], 'skip')
    expect((result.merged[0] as Flashcard).answer).toBe('정답')
    expect(result.skipped).toEqual(['a'])
  })

  it('원래 배열을 바꾸지 않는다', () => {
    mergeItems(base, [card('c'), card('a', { answer: '바뀐 정답' })], 'overwrite')
    expect(base.map((i) => i.id)).toEqual(['a', 'b'])
    expect((base[0] as Flashcard).answer).toBe('정답')
  })
})

describe('combineItems', () => {
  it('기본 문제에 임포트한 문제를 더한다', () => {
    const all = combineItems([card('new-1')])
    expect(all).toHaveLength(builtinItems.length + 1)
  })

  it('같은 id면 임포트한 것이 이긴다', () => {
    const builtinCard = itemsOfType(builtinItems, 'card')[0]
    const all = combineItems([{ ...builtinCard, answer: '고친 정답' }])
    expect(all).toHaveLength(builtinItems.length)
    expect(itemsOfType(all, 'card')[0].answer).toBe('고친 정답')
  })
})

describe('combineWritten', () => {
  const sample = builtinWritten[0]
  const added: WrittenQuestion = { ...sample, id: 'new-written-1' }

  it('기본 필기 문제만 있으면 전체 목록의 필기 문제와 같다', () => {
    expect(combineWritten([])).toEqual(itemsOfType(combineItems([]), 'written'))
    expect(combineWritten([])).toHaveLength(builtinWritten.length)
  })

  it('임포트한 문제가 섞여도 전체 목록에서 필기 문제만 고른 것과 같다', () => {
    const imported: StudyItem[] = [
      card('new-card-1'),
      added,
      { ...sample, explanation: '고친 해설' },
    ]
    const written = combineWritten(imported)
    expect(written).toEqual(itemsOfType(combineItems(imported), 'written'))
    expect(written[0].explanation).toBe('고친 해설')
    expect(written.at(-1)?.id).toBe('new-written-1')
  })

  it('기본 필기 문제와 id가 같은 다른 종류의 문제를 넣으면 그 필기 문제는 빠진다', () => {
    const imported: StudyItem[] = [card(sample.id)]
    const written = combineWritten(imported)
    expect(written).toEqual(itemsOfType(combineItems(imported), 'written'))
    expect(written.map((question) => question.id)).not.toContain(sample.id)
  })
})

describe('filterItems', () => {
  const items = [
    card('exp-db'),
    card('past-db', { sourceType: 'past', examYear: { year: 2024, round: 1 } }),
    card('exp-sw', { subject: 'sw-dev' }),
    card('deleted', { deletedIn2027: true }),
  ]

  it('기본 필터는 2027 개편 제외 항목만 숨긴다', () => {
    expect(filterItems(items, DEFAULT_FILTER).map((i) => i.id)).toEqual([
      'exp-db',
      'past-db',
      'exp-sw',
    ])
  })

  it('숨기기를 끄면 제외 항목도 보인다', () => {
    expect(filterItems(items, { ...DEFAULT_FILTER, hideDeleted: false })).toHaveLength(4)
  })

  it('실제 기출만 고른다', () => {
    const result = filterItems(items, { ...DEFAULT_FILTER, sourceType: 'past' })
    expect(result.map((i) => i.id)).toEqual(['past-db'])
  })

  it('예상 문제만 고른다', () => {
    const result = filterItems(items, { ...DEFAULT_FILTER, sourceType: 'expected' })
    expect(result.map((i) => i.id)).toEqual(['exp-db', 'exp-sw'])
  })

  it('과목으로 고른다', () => {
    const result = filterItems(items, { ...DEFAULT_FILTER, subject: 'sw-dev' })
    expect(result.map((i) => i.id)).toEqual(['exp-sw'])
  })
})

describe('itemsOfType', () => {
  it('기본 데이터를 종류별로 나눈다', () => {
    const written = itemsOfType(builtinItems, 'written')
    const code = itemsOfType(builtinItems, 'code')
    const cards = itemsOfType(builtinItems, 'card')
    expect(written.length + code.length + cards.length).toBe(builtinItems.length)
    expect(written.every((i) => i.type === 'written')).toBe(true)
  })
})
