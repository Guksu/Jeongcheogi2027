import { describe, expect, it } from 'vitest'
import { examConfig } from './examConfig'
import {
  applyImport,
  BACKUP_FORMAT,
  BACKUP_VERSION,
  buildBackup,
  countByType,
  exportFileName,
  parseBackup,
  previewImport,
  pruneProgress,
  removeImportedItems,
  serializeBackup,
  serializeItems,
  type ImportPreview,
} from './importExport'
import { builtinItems } from './questionBank'
import { EMPTY_PROGRESS, type Progress } from './storage'
import type { CodeProblem, Flashcard, StudyItem, WrittenQuestion } from './types'
import { validateJsonText } from './validate'

const base = {
  sourceType: 'expected',
  examYear: null,
  subject: 'db',
  topic: '주제',
  deletedIn2027: false,
} as const

function card(id: string, overrides: Partial<Flashcard> = {}): Flashcard {
  return {
    ...base,
    id,
    type: 'card',
    cardKind: 'theory',
    question: '질문',
    answer: '정답',
    keywords: ['키워드'],
    chosungHint: 'ㅈㄷ',
    analogy: '비유',
    ...overrides,
  }
}

function written(id: string): WrittenQuestion {
  return {
    ...base,
    id,
    type: 'written',
    question: '질문',
    choices: [{ text: '가' }, ...['나', '다', '라'].map((text) => ({ text, why: '틀린 이유' }))],
    answer: 1,
    explanation: '해설',
  }
}

function code(id: string): CodeProblem {
  return {
    ...base,
    id,
    type: 'code',
    language: 'Python',
    prompt: '출력은?',
    code: ['x = 1', 'print(x)'],
    expectedOutput: '1',
    explanation: '해설',
    steps: [{ line: 1, variables: { x: 1 }, note: 'x에 1을 넣는다' }],
  }
}

/** 새 것으로 바뀌었는지 알아보려고 정답을 다르게 적은 카드 */
function changed(id: string): Flashcard {
  return card(id, { answer: '바뀐 정답' })
}

function progress(overrides: Partial<Progress> = {}): Progress {
  return { ...EMPTY_PROGRESS, ...overrides }
}

function ids(items: StudyItem[]): string[] {
  return items.map((item) => item.id)
}

/** 안쪽까지 얼려서, 함수가 원본을 바꾸려 하면 오류가 나게 한다 */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

/** 수만 겹으로 중첩된 배열의 JSON 글 */
const DEEP_JSON = '['.repeat(50_000) + ']'.repeat(50_000)

const ODD_TEXTS = ['', '  \n', '1', 'null', 'true', '"글"', '{}', '[]', '[null, 1, []]', '{', DEEP_JSON]

describe('previewImport', () => {
  const imported = freeze([card('mine'), card('both')])
  const builtin = freeze([card('basic'), card('both')])
  const preview = (value: unknown): ImportPreview =>
    previewImport(JSON.stringify(value), imported, builtin, examConfig)

  it('새 문제, 추가한 문제와 겹침, 기본 문제와 겹침으로 나눈다', () => {
    const result = preview([card('new'), card('basic'), card('mine')])
    expect(result.newIds).toEqual(['new'])
    expect(result.duplicateIds).toEqual(['mine'])
    expect(result.builtinConflictIds).toEqual(['basic'])
  })

  it('추가한 문제와 기본 문제 양쪽에 있는 id는 추가한 문제와 겹침에만 넣는다', () => {
    const result = preview([card('both')])
    expect(result.duplicateIds).toEqual(['both'])
    expect(result.newIds).toEqual([])
    expect(result.builtinConflictIds).toEqual([])
  })

  it('valid는 붙여 넣은 순서이고, 모든 항목이 세 묶음 가운데 하나에만 들어간다', () => {
    const pasted = ['basic', 'n2', 'both', 'mine', 'n1']
    const result = preview(pasted.map((id) => card(id)))
    expect(ids(result.valid)).toEqual(pasted)
    const grouped = [...result.newIds, ...result.duplicateIds, ...result.builtinConflictIds]
    expect(grouped).toHaveLength(pasted.length)
    expect(new Set(grouped)).toEqual(new Set(pasted))
    expect(result.newIds).toEqual(['n2', 'n1'])
  })

  it('검증에 걸린 문제가 섞이면 통과한 것만 valid에 두고 묶음과 개수에서도 뺀다', () => {
    const pasted = [card('ok'), card('mine', { answer: '' }), written('w'), 3, card('ok')]
    const result = preview(pasted)
    expect(ids(result.valid)).toEqual(['ok', 'w'])
    expect(result.newIds).toEqual(['ok', 'w'])
    expect(result.duplicateIds).toEqual([])
    expect(result.countByType).toEqual({ written: 1, code: 0, card: 1 })
    expect(result.errors).toEqual(validateJsonText(JSON.stringify(pasted), examConfig).errors)
    expect(result.errors.map((e) => e.index)).toEqual([1, 3, 4])
  })

  it('통과한 문제를 종류별로 센다', () => {
    const result = preview([card('a'), code('b'), written('c'), card('d')])
    expect(result.countByType).toEqual({ written: 1, code: 1, card: 2 })
  })

  it('비었거나 이상한 글이어도 예외 없이 빈 결과를 돌려준다', () => {
    for (const text of ODD_TEXTS) {
      const result = previewImport(text, imported, builtin, examConfig)
      expect(result.valid).toEqual([])
      expect(result.countByType).toEqual({ written: 0, code: 0, card: 0 })
      if (text !== '[]') expect(result.errors.length).toBeGreaterThan(0)
    }
  })

  it('id가 __proto__나 constructor여도 새 문제로 본다', () => {
    const result = preview([card('__proto__'), card('constructor')])
    expect(result.newIds).toEqual(['__proto__', 'constructor'])
  })
})

describe('applyImport', () => {
  const imported = freeze([card('a'), card('both'), card('c')])
  const builtin = freeze([card('basic'), card('both')])
  const incoming = freeze([changed('n1'), changed('c'), changed('basic'), changed('both'), changed('n2')])

  it('덮어쓰기: 있던 문제는 그 자리에서 바꾸고 나머지는 뒤에 붙인다', () => {
    const result = applyImport(imported, incoming, builtin, 'overwrite')
    expect(result.importedItems).toEqual([
      card('a'),
      changed('both'),
      changed('c'),
      changed('n1'),
      changed('basic'),
      changed('n2'),
    ])
    expect(result.added).toEqual(['n1', 'n2'])
    expect(result.updated).toEqual(['c', 'basic', 'both'])
    expect(result.skipped).toEqual([])
  })

  it('건너뛰기: 새 id만 뒤에 붙이고 추가한 문제·기본 문제와 겹치는 것은 건너뛴다', () => {
    const result = applyImport(imported, incoming, builtin, 'skip')
    expect(result.importedItems).toEqual([...imported, changed('n1'), changed('n2')])
    expect(result.added).toEqual(['n1', 'n2'])
    expect(result.updated).toEqual([])
    expect(result.skipped).toEqual(['c', 'basic', 'both'])
  })

  it('달라질 것이 없으면 받은 배열을 그대로 돌려준다', () => {
    const skipped = applyImport(imported, [changed('a'), changed('basic')], builtin, 'skip')
    expect(skipped.importedItems).toBe(imported)
    expect(skipped.skipped).toEqual(['a', 'basic'])
    expect(applyImport(imported, [], builtin, 'skip').importedItems).toBe(imported)
    expect(applyImport(imported, [], builtin, 'overwrite').importedItems).toBe(imported)
  })

  it('같은 id가 두 번 와도 한 번만 넣고 뒤의 것이 이긴다', () => {
    const twice = [card('n'), card('a'), card('basic'), changed('n'), changed('a'), changed('basic')]
    const over = applyImport(imported, twice, builtin, 'overwrite')
    expect(over.importedItems).toEqual([
      changed('a'),
      card('both'),
      card('c'),
      changed('n'),
      changed('basic'),
    ])
    expect(over.added).toEqual(['n'])
    expect(over.updated).toEqual(['a', 'basic'])

    const skip = applyImport(imported, twice, builtin, 'skip')
    expect(skip.importedItems).toEqual([...imported, changed('n')])
    expect(skip.added).toEqual(['n'])
    expect(skip.skipped).toEqual(['a', 'basic'])
  })

  it('미리보기의 묶음과 적용 결과가 맞아떨어진다', () => {
    const preview = previewImport(JSON.stringify(incoming), imported, builtin, examConfig)
    const result = applyImport(imported, preview.valid, builtin, 'overwrite')
    expect(result.added).toEqual(preview.newIds)
    expect(new Set(result.updated)).toEqual(
      new Set([...preview.duplicateIds, ...preview.builtinConflictIds]),
    )
  })

  it('id가 __proto__나 constructor여도 새 문제로 넣는다', () => {
    const result = applyImport([], [card('__proto__'), card('constructor')], builtin, 'skip')
    expect(result.added).toEqual(['__proto__', 'constructor'])
    expect(ids(result.importedItems)).toEqual(['__proto__', 'constructor'])
  })
})

describe('countByType', () => {
  it('종류별로 세고 없는 종류는 0이다', () => {
    expect(countByType([])).toEqual({ written: 0, code: 0, card: 0 })
    expect(countByType(freeze([card('a'), written('b'), card('c')]))).toEqual({
      written: 1,
      code: 0,
      card: 2,
    })
  })
})

describe('removeImportedItems', () => {
  const imported = freeze([card('a'), card('b'), card('c'), card('d')])

  it('ids에 있는 문제를 빼고 순서를 유지한다', () => {
    expect(ids(removeImportedItems(imported, freeze(['c', 'a', '없는-id'])))).toEqual(['b', 'd'])
  })

  it('빠지는 것이 없으면 받은 배열을 그대로 돌려준다', () => {
    expect(removeImportedItems(imported, [])).toBe(imported)
    expect(removeImportedItems(imported, ['없는-id', 'constructor'])).toBe(imported)
  })
})

describe('pruneProgress', () => {
  const items = freeze([card('a'), card('b'), card('c')])

  it('문제 id 목록은 지금 있는 문제만 남기고, 읽은 개념 기록은 그대로 둔다', () => {
    const before = freeze(
      progress({
        bookmarks: ['c', 'gone', 'a'],
        wrongIds: ['gone', 'b', 'a'],
        confusedCardIds: ['b', 'constructor'],
        readConceptIds: ['cpt-1', 'gone'],
        conceptReviews: { 'cpt-1': { stage: 2, dueOn: '2027-01-08', reviewedOn: '2027-01-01' } },
        roadmapDoneOn: { 1: '2027-01-01' },
      }),
    )
    expect(pruneProgress(before, items)).toEqual({
      bookmarks: ['c', 'a'],
      wrongIds: ['b', 'a'],
      confusedCardIds: ['b'],
      readConceptIds: ['cpt-1', 'gone'],
      conceptReviews: { 'cpt-1': { stage: 2, dueOn: '2027-01-08', reviewedOn: '2027-01-01' } },
      roadmapDoneOn: { 1: '2027-01-01' },
    })
  })

  it('한 목록에서만 빠져도 새 기록을 돌려준다', () => {
    for (const key of ['bookmarks', 'wrongIds', 'confusedCardIds'] as const) {
      const before = freeze(progress({ [key]: ['a', 'gone'] }))
      expect(pruneProgress(before, items)).toEqual(progress({ [key]: ['a'] }))
    }
  })

  it('달라질 것이 없으면 받은 기록을 그대로 돌려준다', () => {
    const same = freeze(progress({ bookmarks: ['c', 'a'], wrongIds: ['b'] }))
    expect(pruneProgress(same, items)).toBe(same)
    expect(pruneProgress(EMPTY_PROGRESS, [])).toBe(EMPTY_PROGRESS)
  })
})

describe('serializeItems', () => {
  it('들여쓰기 2칸이고 줄바꿈 하나로 끝난다', () => {
    const items = freeze([card('a')])
    expect(serializeItems(items)).toBe(`${JSON.stringify(items, null, 2)}\n`)
    expect(serializeItems([])).toBe('[]\n')
  })

  it('기본 문제 전체를 다시 붙여 넣으면 모두 같은 문제로 통과한다', () => {
    const result = previewImport(serializeItems(builtinItems), [], builtinItems, examConfig)
    expect(result.errors).toEqual([])
    expect(result.valid).toEqual(builtinItems)
    expect(result.builtinConflictIds).toEqual(ids(builtinItems))
  })

  it('모르는 필드가 지나치게 깊게 중첩돼 있어도 예외 없이 정해진 필드를 모두 남긴다', () => {
    const text = `[${JSON.stringify(code('deep')).slice(0, -1)},"extra":${DEEP_JSON}}]`
    const { valid } = previewImport(text, [], [], examConfig)
    expect(ids(valid)).toEqual(['deep'])
    const again = previewImport(serializeItems(valid), [], [], examConfig)
    expect(again.errors).toEqual([])
    expect(again.valid[0]).toMatchObject(code('deep'))
  })
})

describe('buildBackup, serializeBackup', () => {
  const now = new Date('2026-12-22T03:04:05.678Z')
  const items = freeze([card('a')])
  const record = freeze(progress({ bookmarks: ['a'] }))

  it('형식, 버전, 만든 시각과 함께 문제와 기록을 담는다', () => {
    expect(buildBackup(items, record, now)).toEqual({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: '2026-12-22T03:04:05.678Z',
      importedItems: items,
      progress: record,
    })
  })

  it('잘못된 날짜가 와도 예외 없이 시각만 비워 둔다', () => {
    expect(buildBackup(items, record, new Date(NaN)).exportedAt).toBe('')
  })

  it('들여쓰기 2칸이고 줄바꿈 하나로 끝난다', () => {
    const backup = freeze(buildBackup(items, record, now))
    expect(serializeBackup(backup)).toBe(`${JSON.stringify(backup, null, 2)}\n`)
  })

  it('기본 문제 전체를 담은 백업을 다시 읽으면 같은 내용이 나온다', () => {
    const all = ids(builtinItems)
    const backup = buildBackup(
      builtinItems,
      {
        bookmarks: all,
        wrongIds: all.slice(0, 2),
        confusedCardIds: all.slice(-2),
        readConceptIds: ['cpt-1', 'cpt-2'],
        conceptReviews: {
          'cpt-1': { stage: 2, dueOn: '2027-01-08', reviewedOn: '2027-01-01' },
          'cpt-2': { stage: 4, dueOn: '', reviewedOn: '2027-01-01' },
        },
        roadmapDoneOn: { 1: '2026-12-31', 2: '2027-01-01' },
      },
      now,
    )
    expect(parseBackup(serializeBackup(backup), examConfig)).toEqual({
      ok: true,
      backup,
      droppedItems: [],
    })
  })
})

describe('parseBackup', () => {
  /** 올바른 백업에서 일부만 바꾼 글. undefined로 바꾸면 그 필드가 빠진다 */
  const backupText = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: '2026-12-22T00:00:00.000Z',
      importedItems: [card('a')],
      progress: progress({ bookmarks: ['a'] }),
      ...overrides,
    })

  function messageOf(text: string): string {
    const result = parseBackup(text, examConfig)
    if (result.ok) throw new Error('실패해야 하는 백업이 통과했습니다.')
    return result.message
  }

  function read(text: string) {
    const result = parseBackup(text, examConfig)
    if (!result.ok) throw new Error(result.message)
    return result
  }

  it('JSON 문법이 틀리면 내용을 읽을 수 없다고 알려 준다', () => {
    for (const text of ['', '  ', '{', backupText().slice(0, -5)]) {
      expect(messageOf(text)).toContain('읽을 수 없습니다')
    }
  })

  it('문제 배열을 넣으면 문제 추가로 안내한다', () => {
    const expected = '백업 파일이 아니라 문제 목록입니다. 위의 문제 추가에 붙여 넣으세요.'
    expect(messageOf(serializeItems([card('a')]))).toBe(expected)
    expect(messageOf('[]')).toBe(expected)
  })

  it('객체가 아니거나 형식 이름이 다르면 이 앱의 백업이 아니라고 알려 준다', () => {
    const wrong = ['1', 'null', 'true', '"글"', '{}', backupText({ format: 'other' }), backupText({ format: undefined })]
    for (const text of wrong) expect(messageOf(text)).toContain('이 앱의 백업 파일이 아닙니다')
  })

  it('버전이 숫자가 아니면 버전을 알 수 없다고 알려 준다', () => {
    for (const version of ['1', null, undefined]) {
      expect(messageOf(backupText({ version }))).toContain('버전을 알 수 없습니다')
    }
  })

  it('버전이 더 높으면 앱을 최신으로 바꾸라고 알려 준다', () => {
    expect(messageOf(backupText({ version: BACKUP_VERSION + 1 }))).toContain('더 새로운 앱')
  })

  it('문제 목록이 배열이 아니면 목록이 없다고 알려 준다', () => {
    for (const importedItems of [undefined, null, {}, '글']) {
      expect(messageOf(backupText({ importedItems }))).toContain('문제 목록이 없습니다')
    }
  })

  it('실패 문장은 서로 다르고, 할 일을 알려 주며 끝난다', () => {
    const messages = [
      '{',
      '[]',
      '{}',
      backupText({ version: 'x' }),
      backupText({ version: 99 }),
      backupText({ importedItems: 1 }),
    ].map(messageOf)
    expect(new Set(messages).size).toBe(messages.length)
    for (const message of messages) {
      expect(message).toMatch(/세요\.$/)
      expect(message).not.toContain('!')
    }
  })

  it('검증에 걸린 문제는 빼고 걸린 내용을 droppedItems에 담는다', () => {
    const result = read(backupText({ importedItems: [card('a'), card('bad', { answer: '' }), card('b')] }))
    expect(result.backup.importedItems).toEqual([card('a'), card('b')])
    expect(result.droppedItems).toHaveLength(1)
    expect(result.droppedItems[0]).toMatchObject({ index: 1, id: 'bad', field: 'answer' })
  })

  it('기록에서 문자열이 아닌 값을 빼고, 겹치는 값은 첫 번째 것만 남긴다', () => {
    const list = ['b', 1, 'a', null, 'b', { id: 'c' }, 'a', '__proto__']
    const result = read(
      backupText({
        progress: {
          bookmarks: list,
          wrongIds: list,
          confusedCardIds: list,
          readConceptIds: list,
        },
      }),
    )
    const cleaned = ['b', 'a', '__proto__']
    expect(result.backup.progress).toEqual({
      bookmarks: cleaned,
      wrongIds: cleaned,
      confusedCardIds: cleaned,
      readConceptIds: cleaned,
      conceptReviews: {},
      roadmapDoneOn: {},
    })
  })

  it('복습 상태와 끝낸 날에서 모양이 틀린 값만 뺀다', () => {
    const good = { stage: 0, dueOn: '2027-01-02', reviewedOn: '' }
    const result = read(
      backupText({
        progress: {
          conceptReviews: { ok: good, bad: { stage: -1, dueOn: '2027-01-02' }, none: null },
          roadmapDoneOn: { 1: '2027-01-01', 0: '2027-01-01', 2: '어제' },
        },
      }),
    )
    expect(result.backup.progress).toEqual(
      progress({ conceptReviews: { ok: good }, roadmapDoneOn: { 1: '2027-01-01' } }),
    )
  })

  it('로드맵이 생기기 전의 백업은 두 칸을 빈 기록으로 읽는다', () => {
    const old = { bookmarks: ['a'], wrongIds: [], confusedCardIds: [], readConceptIds: ['cpt-1'] }
    expect(read(backupText({ progress: old })).backup.progress).toEqual({
      ...old,
      conceptReviews: {},
      roadmapDoneOn: {},
    })
  })

  it('기록 목록이 없거나 배열이 아니면 빈 목록으로 본다', () => {
    const result = read(backupText({ progress: { bookmarks: ['a'], wrongIds: 'a' } }))
    expect(result.backup.progress).toEqual(progress({ bookmarks: ['a'] }))
  })

  it('기록 자체가 없거나 객체가 아니면 빈 기록으로 본다', () => {
    for (const value of [undefined, null, 1, '글', ['a']]) {
      expect(read(backupText({ progress: value })).backup.progress).toEqual(EMPTY_PROGRESS)
    }
  })

  it('만든 시각이 문자열이 아니면 빈 문자열로 둔다', () => {
    for (const exportedAt of [undefined, null, 20261222]) {
      expect(read(backupText({ exportedAt })).backup.exportedAt).toBe('')
    }
  })

  it('정의에 없는 필드는 옮기지 않는다', () => {
    const result = read(backupText({ extra: 1, progress: { ...EMPTY_PROGRESS, extra: ['a'] } }))
    expect(Object.keys(result.backup).sort()).toEqual([
      'exportedAt',
      'format',
      'importedItems',
      'progress',
      'version',
    ])
    expect(result.backup.progress).toEqual(EMPTY_PROGRESS)
  })

  it('이상한 글이 와도 예외를 던지지 않고 실패로 돌려준다', () => {
    for (const text of ODD_TEXTS) expect(parseBackup(text, examConfig).ok).toBe(false)
  })
})

describe('exportFileName', () => {
  it('종류와 날짜를 붙인다', () => {
    const now = new Date(2026, 11, 22)
    expect(exportFileName('items', now)).toBe('jcg2027-items-20261222.json')
    expect(exportFileName('backup', now)).toBe('jcg2027-backup-20261222.json')
  })

  it('월과 일을 두 자리로 채운다', () => {
    expect(exportFileName('items', new Date(2027, 0, 5))).toBe('jcg2027-items-20270105.json')
  })

  it('하루의 처음과 끝에도 현지 날짜를 쓴다', () => {
    expect(exportFileName('items', new Date(2027, 2, 1, 0, 0))).toBe('jcg2027-items-20270301.json')
    expect(exportFileName('items', new Date(2027, 2, 1, 23, 59))).toBe('jcg2027-items-20270301.json')
  })
})
