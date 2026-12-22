import { describe, expect, it } from 'vitest'
import {
  clearImportedItems,
  clearProgress,
  EMPTY_PROGRESS,
  loadImportedItems,
  loadProgress,
  saveImportedItems,
  saveProgress,
  STORAGE_PREFIX,
  toggleId,
  type KeyValueStore,
} from './storage'
import { builtinItems } from './questionBank'

/** localStorage를 흉내 내는 가짜 저장소 */
function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

describe('임포트한 문제 저장', () => {
  it('저장한 것을 그대로 읽는다', () => {
    const store = fakeStore()
    expect(saveImportedItems(builtinItems.slice(0, 2), store)).toBe(true)
    expect(loadImportedItems(store)).toEqual(builtinItems.slice(0, 2))
  })

  it('아무것도 없으면 빈 배열을 돌려준다', () => {
    expect(loadImportedItems(fakeStore())).toEqual([])
  })

  it('저장된 값이 깨져 있으면 빈 배열을 돌려준다', () => {
    const store = fakeStore({ [`${STORAGE_PREFIX}importedItems`]: '{깨진 값' })
    expect(loadImportedItems(store)).toEqual([])
  })

  it('문제 모양이 아닌 것이 섞여 있으면 그것만 버린다', () => {
    const good = builtinItems[0]
    const stored = [null, 3, '글', [], { id: 7, type: 'card' }, { id: 'x', type: '모름' }, good]
    const store = fakeStore({ [`${STORAGE_PREFIX}importedItems`]: JSON.stringify(stored) })
    expect(loadImportedItems(store)).toEqual([good])
  })

  it('지우면 빈 배열이 된다', () => {
    const store = fakeStore()
    saveImportedItems(builtinItems.slice(0, 1), store)
    clearImportedItems(store)
    expect(loadImportedItems(store)).toEqual([])
  })

  it('저장에 실패하면 false를 돌려준다', () => {
    const store = fakeStore()
    store.setItem = () => {
      throw new Error('용량 초과')
    }
    expect(saveImportedItems(builtinItems, store)).toBe(false)
  })
})

describe('학습 기록 저장', () => {
  it('아무것도 없으면 빈 기록을 돌려준다', () => {
    expect(loadProgress(fakeStore())).toEqual(EMPTY_PROGRESS)
  })

  it('저장한 것을 그대로 읽는다', () => {
    const store = fakeStore()
    const progress = {
      bookmarks: ['a'],
      wrongIds: ['b', 'c'],
      confusedCardIds: [],
      readConceptIds: ['cpt-1'],
      conceptReviews: { 'cpt-1': { stage: 1, dueOn: '2027-01-04', reviewedOn: '2027-01-01' } },
      roadmapDoneOn: { 1: '2027-01-01' },
    }
    saveProgress(progress, store)
    expect(loadProgress(store)).toEqual(progress)
  })

  it('빠진 항목은 빈 목록으로 채운다', () => {
    const store = fakeStore({ [`${STORAGE_PREFIX}progress`]: JSON.stringify({ bookmarks: ['a'] }) })
    expect(loadProgress(store)).toEqual({
      bookmarks: ['a'],
      wrongIds: [],
      confusedCardIds: [],
      readConceptIds: [],
      conceptReviews: {},
      roadmapDoneOn: {},
    })
  })

  it('복습 상태에 손상된 값이 섞여 있으면 그것만 버린다', () => {
    const good = { stage: 0, dueOn: '2027-01-02', reviewedOn: '' }
    const finished = { stage: 4, dueOn: '', reviewedOn: '2027-01-01' }
    const conceptReviews = {
      good,
      finished,
      // 마지막으로 되살린 날짜만 이상하면 그 칸만 비운다
      oddReviewedOn: { ...good, reviewedOn: 3 },
      text: '글',
      empty: null,
      list: [],
      negative: { ...good, stage: -1 },
      fraction: { ...good, stage: 0.5 },
      textStage: { ...good, stage: '0' },
      noDue: { stage: 0, reviewedOn: '' },
      oddDue: { ...good, dueOn: '2027/01/02' },
    }
    const store = fakeStore({ [`${STORAGE_PREFIX}progress`]: JSON.stringify({ conceptReviews }) })
    expect(loadProgress(store).conceptReviews).toEqual({ good, finished, oddReviewedOn: good })
  })

  it('끝낸 날에 손상된 값이 섞여 있으면 그것만 버린다', () => {
    const roadmapDoneOn = {
      1: '2027-01-01',
      12: '2027-01-12',
      0: '2027-01-01',
      '03': '2027-01-01',
      첫날: '2027-01-01',
      4: '어제',
      5: 20270101,
      6: null,
    }
    const store = fakeStore({ [`${STORAGE_PREFIX}progress`]: JSON.stringify({ roadmapDoneOn }) })
    expect(loadProgress(store).roadmapDoneOn).toEqual({ 1: '2027-01-01', 12: '2027-01-12' })
  })

  it('두 칸이 객체가 아니면 빈 기록으로 본다', () => {
    for (const value of [null, 1, '글', ['a']]) {
      const stored = { bookmarks: ['a'], conceptReviews: value, roadmapDoneOn: value }
      const store = fakeStore({ [`${STORAGE_PREFIX}progress`]: JSON.stringify(stored) })
      expect(loadProgress(store)).toEqual({ ...EMPTY_PROGRESS, bookmarks: ['a'] })
    }
  })

  it('기록을 지워도 임포트한 문제는 남는다', () => {
    const store = fakeStore()
    saveImportedItems(builtinItems.slice(0, 1), store)
    saveProgress({ ...EMPTY_PROGRESS, bookmarks: ['a'] }, store)
    clearProgress(store)
    expect(loadProgress(store)).toEqual(EMPTY_PROGRESS)
    expect(loadImportedItems(store)).toHaveLength(1)
  })
})

describe('toggleId', () => {
  it('없으면 넣고 있으면 뺀다', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b'])
  })
})
