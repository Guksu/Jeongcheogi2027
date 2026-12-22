import { describe, expect, it } from 'vitest'
import {
  applyCheckAnswer,
  builtinConcepts,
  checkConcepts,
  findConcept,
  groupConcepts,
  neighborConcepts,
  orderConcepts,
  relatedItems,
  setConceptRead,
  uncoveredTopics,
} from './concepts'
import { examConfig } from './examConfig'
import { builtinItems } from './questionBank'
import { EMPTY_PROGRESS, type Progress } from './storage'
import type { CodeProblem, Concept, ExamConfig, Flashcard, WrittenQuestion } from './types'

/** 안쪽까지 얼려서, 함수가 원본을 바꾸려 하면 오류가 나게 한다 */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

/** 과목 2개짜리 가짜 설정. '공통'은 두 과목에 모두 있는 주요항목 이름이다 */
const config: ExamConfig = freeze({
  version: 'test',
  appliesFrom: '',
  appliesTo: '',
  verified: false,
  note: '',
  written: {
    subjects: [
      { id: 's1', name: '첫 과목', questionCount: 1, units: ['가', '나', '공통'] },
      { id: 's2', name: '둘째 과목', questionCount: 1, units: ['다', '공통'] },
    ],
    durationMinutes: 1,
    subjectFailBelowPercent: 40,
    passAveragePercent: 60,
    minQuestionsForVerdict: 1,
  },
  practical: { subjectName: '실기', durationMinutes: 1, passPercent: 60 },
})

function concept(id: string, overrides: Partial<Concept> = {}): Concept {
  return {
    id,
    subject: 's1',
    unit: '가',
    title: '제목',
    summary: '요약',
    body: ['설명'],
    terms: [],
    example: '예시',
    examTip: '요령',
    topics: [],
    ...overrides,
  }
}

const base = {
  sourceType: 'expected',
  examYear: null,
  subject: 's1',
  topic: '주제',
  deletedIn2027: false,
} as const

function written(id: string, overrides: Partial<WrittenQuestion> = {}): WrittenQuestion {
  return {
    ...base,
    id,
    type: 'written',
    question: '질문',
    choices: ['가', '나', '다', '라'].map((text) => ({ text, why: '이유' })),
    answer: 2,
    explanation: '해설',
    ...overrides,
  }
}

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

function code(id: string, overrides: Partial<CodeProblem> = {}): CodeProblem {
  return {
    ...base,
    id,
    type: 'code',
    language: 'Python',
    prompt: '출력은?',
    code: ['print(1)'],
    expectedOutput: '1',
    explanation: '해설',
    steps: [{ line: 1, variables: {}, note: '출력한다' }],
    ...overrides,
  }
}

function progress(overrides: Partial<Progress> = {}): Progress {
  return freeze({ ...EMPTY_PROGRESS, ...overrides })
}

function ids(list: { id: string }[]): string[] {
  return list.map((v) => v.id)
}

/** 객체의 기본 속성과 이름이 같아 헷갈리기 쉬운 말 */
const TRICKY_NAMES = ['__proto__', 'constructor', 'toString']

/** 일부러 순서를 뒤섞은 개념. 바른 순서는 a1, a2, b, c, d, e */
const mixed: Concept[] = freeze([
  concept('e', { subject: 's2', unit: '공통' }),
  concept('c', { unit: '공통' }),
  concept('a1'),
  concept('no-subject', { subject: '없는 과목' }),
  concept('d', { subject: 's2', unit: '다' }),
  concept('b', { unit: '나' }),
  concept('no-unit', { unit: '다' }),
  concept('a2'),
])

describe('orderConcepts', () => {
  it('설정의 과목·주요항목 순서로, 같은 주요항목 안에서는 받은 순서로 줄 세운다', () => {
    expect(ids(orderConcepts(mixed, config))).toEqual(['a1', 'a2', 'b', 'c', 'd', 'e'])
  })

  it('과목이나 주요항목이 설정에 없으면 뺀다', () => {
    const tricky = TRICKY_NAMES.flatMap((name) => [
      concept('x', { subject: name }),
      concept('y', { unit: name }),
    ])
    expect(orderConcepts(tricky, config)).toEqual([])
  })

  it('빈 배열이면 빈 배열이다', () => {
    expect(orderConcepts([], config)).toEqual([])
  })
})

describe('groupConcepts', () => {
  it('모든 과목을 과목 → 주요항목 → 개념으로 묶는다', () => {
    const groups = groupConcepts(mixed, config, [], 'all')
    expect(
      groups.map((g) => [g.subject.id, g.units.map((u) => [u.unit, ids(u.concepts)])]),
    ).toEqual([
      ['s1', [['가', ['a1', 'a2']], ['나', ['b']], ['공통', ['c']]]],
      ['s2', [['다', ['d']], ['공통', ['e']]]],
    ])
    expect(groups.map((g) => g.total)).toEqual([4, 2])
  })

  it('펼치면 orderConcepts와 같은 순서다', () => {
    const flat = groupConcepts(mixed, config, [], 'all').flatMap((g) =>
      g.units.flatMap((u) => u.concepts),
    )
    expect(flat).toEqual(orderConcepts(mixed, config))
  })

  it('과목을 고르면 그 과목만, 없는 과목이면 빈 배열이다', () => {
    expect(groupConcepts(mixed, config, [], 's2').map((g) => g.subject.id)).toEqual(['s2'])
    for (const name of ['없는 과목', ...TRICKY_NAMES]) {
      expect(groupConcepts(mixed, config, [], name)).toEqual([])
    }
  })

  it('개념이 없는 주요항목과 과목은 뺀다', () => {
    const groups = groupConcepts([concept('b', { unit: '나' })], config, [], 'all')
    expect(groups).toHaveLength(1)
    expect(groups[0].units.map((u) => u.unit)).toEqual(['나'])
    expect(groupConcepts([concept('a')], config, [], 's2')).toEqual([])
    expect(groupConcepts([], config, ['a'], 'all')).toEqual([])
  })

  it('read는 그 과목의 개념 가운데 읽은 수다. 겹친 기록과 없는 id는 세지 않는다', () => {
    const readIds = freeze(['a1', 'a1', 'c', 'e', 'no-unit', '없는-id'])
    expect(groupConcepts(mixed, config, readIds, 'all').map((g) => g.read)).toEqual([2, 1])
    expect(groupConcepts([concept('constructor')], config, [], 'all')[0].read).toBe(0)
  })
})

describe('findConcept', () => {
  it('id로 찾고, 없으면 null이다', () => {
    expect(findConcept(mixed, 'b')).toBe(mixed[5])
    expect(findConcept([], 'b')).toBeNull()
    for (const name of ['', '없는-id', ...TRICKY_NAMES]) expect(findConcept(mixed, name)).toBeNull()
  })

  it('id가 겹치면 먼저 나온 것을 찾는다', () => {
    const list = [concept('a', { title: '먼저' }), concept('a', { title: '나중' })]
    expect(findConcept(list, 'a')?.title).toBe('먼저')
  })
})

describe('neighborConcepts', () => {
  const around = (id: string) => {
    const { prev, next } = neighborConcepts(mixed, config, id)
    return [prev?.id ?? null, next?.id ?? null]
  }

  it('줄 세운 순서에서 앞뒤 개념을 찾는다', () => {
    expect(around('b')).toEqual(['a2', 'c'])
  })

  it('과목 경계를 넘어 이어진다', () => {
    expect(around('c')).toEqual(['b', 'd'])
    expect(around('d')).toEqual(['c', 'e'])
  })

  it('맨 처음은 prev가, 맨 끝은 next가 null이다', () => {
    expect(around('a1')).toEqual([null, 'a2'])
    expect(around('e')).toEqual(['d', null])
    expect(neighborConcepts([concept('a')], config, 'a')).toEqual({ prev: null, next: null })
  })

  it('없는 id이거나 순서에서 빠진 개념이면 둘 다 null이다', () => {
    for (const id of ['없는-id', 'no-subject', 'no-unit', ...TRICKY_NAMES]) {
      expect(around(id)).toEqual([null, null])
    }
    expect(neighborConcepts([], config, 'a')).toEqual({ prev: null, next: null })
  })
})

describe('relatedItems', () => {
  const target = freeze(concept('a', { topics: ['결합도', '응집도'] }))

  it('topic이 이어진 문제를 종류별로, 받은 순서대로 고른다', () => {
    const items = freeze([
      card('c1', { topic: '응집도' }),
      written('w1', { topic: '응집도' }),
      code('p1', { topic: '결합도' }),
      written('other'),
      written('w2', { topic: '결합도' }),
      card('c2', { topic: '결합도' }),
    ])
    const related = relatedItems(target, items)
    expect(ids(related.written)).toEqual(['w1', 'w2'])
    expect(ids(related.cards)).toEqual(['c1', 'c2'])
    expect(ids(related.code)).toEqual(['p1'])
  })

  it('글자가 정확히 같을 때만 이어진다', () => {
    const items = ['결합', '결합도 ', '결합도의 종류'].map((topic) => written(topic, { topic }))
    expect(relatedItems(target, items).written).toEqual([])
  })

  it('2027에서 빠진 것은 필기 문제만 뺀다', () => {
    const deleted = { topic: '결합도', deletedIn2027: true }
    const related = relatedItems(target, [written('w', deleted), card('c', deleted), code('p', deleted)])
    expect(related.written).toEqual([])
    expect(ids(related.cards)).toEqual(['c'])
    expect(ids(related.code)).toEqual(['p'])
  })

  it('topics나 문제가 없으면 모두 빈 배열이다', () => {
    const empty = { written: [], cards: [], code: [] }
    expect(relatedItems(target, [])).toEqual(empty)
    const tricky = TRICKY_NAMES.map((topic) => written(topic, { topic }))
    expect(relatedItems(concept('a'), tricky)).toEqual(empty)
  })

  it('topic이 객체의 기본 속성 이름이어도 이어진다', () => {
    for (const topic of TRICKY_NAMES) {
      const related = relatedItems(concept('a', { topics: [topic] }), [written('w', { topic })])
      expect(ids(related.written)).toEqual(['w'])
    }
  })
})

describe('setConceptRead', () => {
  const before = progress({
    bookmarks: ['a'],
    wrongIds: ['a'],
    confusedCardIds: ['a'],
    readConceptIds: ['x', 'y'],
  })

  it('읽었으면 맨 뒤에 넣고, 다른 기록은 그대로 둔다', () => {
    expect(setConceptRead(before, 'a', true)).toEqual({ ...before, readConceptIds: ['x', 'y', 'a'] })
  })

  it('표시를 지우면 빼고, 다른 기록은 그대로 둔다', () => {
    expect(setConceptRead(before, 'x', false)).toEqual({ ...before, readConceptIds: ['y'] })
  })

  it('저장된 기록에 같은 id가 겹쳐 있으면 모두 뺀다', () => {
    const doubled = progress({ readConceptIds: ['x', 'y', 'x'] })
    expect(setConceptRead(doubled, 'x', false).readConceptIds).toEqual(['y'])
  })

  it('달라질 것이 없으면 같은 참조를 돌려준다', () => {
    expect(setConceptRead(before, 'x', true)).toBe(before)
    for (const id of ['없는-id', ...TRICKY_NAMES]) {
      expect(setConceptRead(before, id, false)).toBe(before)
    }
  })

  it('EMPTY_PROGRESS를 바꾸지 않는다', () => {
    setConceptRead(EMPTY_PROGRESS, 'a', true)
    expect(EMPTY_PROGRESS.readConceptIds).toEqual([])
  })
})

describe('applyCheckAnswer', () => {
  const question = freeze(written('q', { answer: 2 }))
  const others = { bookmarks: ['q'], confusedCardIds: ['q'], readConceptIds: ['q'] }

  it('틀리면 wrongIds 맨 뒤에 넣고, 다른 기록은 그대로 둔다', () => {
    const before = progress({ ...others, wrongIds: ['x'] })
    for (const choice of [1, 3, 4]) {
      expect(applyCheckAnswer(before, question, choice)).toEqual({ ...before, wrongIds: ['x', 'q'] })
    }
  })

  it('맞히면 wrongIds에서 빼고, 다른 기록은 그대로 둔다', () => {
    const before = progress({ ...others, wrongIds: ['q', 'x'] })
    expect(applyCheckAnswer(before, question, 2)).toEqual({ ...before, wrongIds: ['x'] })
  })

  it('달라질 것이 없으면 같은 참조를 돌려준다', () => {
    const wrong = progress({ wrongIds: ['q', 'x'] })
    expect(applyCheckAnswer(wrong, question, 1)).toBe(wrong)
    const clean = progress({ wrongIds: ['x'] })
    expect(applyCheckAnswer(clean, question, 2)).toBe(clean)
  })

  it('choice가 1~4의 정수가 아니면 아무것도 하지 않는다', () => {
    const clean = progress()
    const wrong = progress({ wrongIds: ['q'] })
    for (const choice of [0, 5, -1, 1.5, NaN, Infinity]) {
      expect(applyCheckAnswer(clean, question, choice)).toBe(clean)
      expect(applyCheckAnswer(wrong, question, choice)).toBe(wrong)
    }
  })
})

describe('checkConcepts', () => {
  const items = freeze([written('w', { topic: '결합도' }), card('c', { topic: '응집도' })])
  const check = (value: unknown) => checkConcepts(value, config, items)
  /** 개념 a의 칸 하나를 바꿔 점검한다. undefined면 그 칸이 없는 것과 같다 */
  const checkField = (field: keyof Concept, value: unknown) =>
    check([{ ...concept('a'), [field]: value }])

  it('올바른 개념이면 빈 배열이다', () => {
    const good = concept('a', {
      terms: [{ term: '용어', meaning: '뜻' }],
      topics: ['결합도', '응집도'],
    })
    expect(check(freeze([good, concept('b', { subject: 's2', unit: '다' })]))).toEqual([])
    expect(check([])).toEqual([])
  })

  it('전체가 배열이 아니면 그 사실만 알린다', () => {
    for (const value of [null, undefined, {}, '글', 1]) {
      expect(check(value)).toEqual(['전체: 개념 배열([ ... ])이어야 합니다.'])
    }
  })

  it('객체가 아닌 항목은 몇 번째인지 알리고, 나머지는 계속 점검한다', () => {
    const problems = check([null, '글', [], concept('a', { title: '' })])
    expect(problems).toHaveLength(4)
    expect(problems.map((p) => p.split(':')[0])).toEqual([
      '1번째 개념',
      '2번째 개념',
      '3번째 개념',
      'a',
    ])
  })

  it('id를 읽을 수 없으면 몇 번째인지로 알린다', () => {
    for (const id of [undefined, '', '  ', 3]) {
      const problems = check([concept('a'), { ...concept('b'), id }])
      expect(problems).toHaveLength(1)
      expect(problems[0]).toMatch(/^2번째 개념: id /)
    }
  })

  it('id가 겹치면 뒤에 나온 것마다 알린다', () => {
    const problems = check([concept('a'), concept('b'), concept('a'), concept('a')])
    expect(problems).toHaveLength(2)
    expect(problems[0]).toMatch(/^a: id .*3번째/)
    expect(problems[1]).toMatch(/^a: id .*4번째/)
  })

  it('객체의 기본 속성 이름을 id로 써도 겹친 것으로 보지 않는다', () => {
    expect(check(TRICKY_NAMES.map((name) => concept(name)))).toEqual([])
  })

  it('설정에 없는 과목이면 과목만 알린다', () => {
    for (const subject of [undefined, '없는 과목', ...TRICKY_NAMES]) {
      const problems = checkField('subject', subject)
      expect(problems).toHaveLength(1)
      expect(problems[0]).toMatch(/^a: subject .*"s1"\(첫 과목\)/)
    }
  })

  it('과목이 틀려도 주요항목이 빈 값이면 함께 알린다', () => {
    const problems = check([concept('a', { subject: '없는 과목', unit: '' })])
    expect(problems.map((p) => p.split(' ')[1])).toEqual(['subject', 'unit'])
  })

  it('그 과목의 주요항목이 아니면 알린다', () => {
    // '다'는 둘째 과목에만 있다
    for (const unit of [undefined, '', '다', ...TRICKY_NAMES]) {
      const problems = checkField('unit', unit)
      expect(problems).toHaveLength(1)
      expect(problems[0]).toMatch(/^a: unit .*"가", "나", "공통"/)
    }
  })

  it.each(['title', 'summary', 'example', 'examTip'] as const)('%s가 빈 값이면 알린다', (field) => {
    for (const value of [undefined, null, '', ' \n', 1]) {
      expect(checkField(field, value)).toEqual([`a: ${field} - 빈 값이 아닌 문자열이어야 합니다.`])
    }
  })

  it('body는 빈 값이 아닌 문자열이 1개 이상이어야 한다', () => {
    for (const value of [undefined, '설명', [], [''], ['설명', ' '], ['설명', 1]]) {
      const problems = checkField('body', value)
      expect(problems).toHaveLength(1)
      expect(problems[0]).toMatch(/^a: body /)
    }
  })

  it('terms는 배열이고, 각 칸에 term과 meaning이 있어야 한다', () => {
    expect(checkField('terms', undefined)).toHaveLength(1)
    const problems = checkField('terms', [{ term: '용어', meaning: '뜻' }, null, { term: ' ' }])
    expect(problems.map((p) => p.split(' ')[1])).toEqual([
      'terms[1]',
      'terms[2].term',
      'terms[2].meaning',
    ])
  })

  it('topics는 문자열 배열이어야 한다', () => {
    expect(checkField('topics', undefined)).toHaveLength(1)
    expect(checkField('topics', '결합도')).toHaveLength(1)
    expect(checkField('topics', ['결합도', 1])).toEqual(['a: topics[1] - 문자열이어야 합니다.'])
  })

  it('한 개념 안에서 겹친 topic을 알린다. 다른 개념과 겹치는 것은 괜찮다', () => {
    expect(checkField('topics', ['결합도', '결합도'])).toEqual([
      'a: topics[1] - 같은 topic "결합도" 항목이 한 개념 안에 두 번 나옵니다.',
    ])
    const shared = { topics: ['결합도'] }
    expect(check([concept('a', shared), concept('b', shared)])).toEqual([])
  })

  it('이어질 문제가 없는 topic을 알린다', () => {
    for (const topic of ['', '결합', ...TRICKY_NAMES]) {
      expect(checkField('topics', [topic])).toEqual([
        `a: topics[0] - topic이 "${topic}"인 문제가 없습니다.`,
      ])
    }
  })

  it('2027에서 빠진 문제의 topic이어도 끊어진 연결이 아니다', () => {
    const deleted = [written('w', { topic: '빠진 주제', deletedIn2027: true })]
    expect(checkConcepts([concept('a', { topics: ['빠진 주제'] })], config, deleted)).toEqual([])
  })

  it('한 개념에 문제가 여럿이면 모두 알린다', () => {
    const problems = check([{}])
    expect(problems.map((p) => p.split(' ')[2])).toEqual([
      'id',
      'subject',
      'unit',
      'title',
      'summary',
      'example',
      'examTip',
      'body',
      'terms',
      'topics',
    ])
  })
})

describe('uncoveredTopics', () => {
  it('이어지지 않은 topic을 처음 나온 순서대로, 겹치지 않게 돌려준다', () => {
    const items = freeze([
      card('1', { topic: '나' }),
      written('2', { topic: '가' }),
      code('3', { topic: '나' }),
      written('4', { topic: '다' }),
    ])
    expect(uncoveredTopics([concept('a', { topics: ['가'] })], items)).toEqual(['나', '다'])
    expect(uncoveredTopics([], items)).toEqual(['나', '가', '다'])
    expect(uncoveredTopics([concept('a', { topics: ['가', '나'] }), concept('b', { topics: ['다'] })], items)).toEqual([])
  })

  it('2027에서 빠진 필기 문제는 세지 않지만, 카드와 코드 문제는 센다', () => {
    const items = [
      written('w', { topic: '필기', deletedIn2027: true }),
      card('c', { topic: '카드', deletedIn2027: true }),
      code('p', { topic: '코드', deletedIn2027: true }),
    ]
    expect(uncoveredTopics([], items)).toEqual(['카드', '코드'])
  })

  it('빠진 필기 문제와 같은 topic의 카드가 있으면 센다', () => {
    const items = [written('w', { deletedIn2027: true }), card('c')]
    expect(uncoveredTopics([], items)).toEqual(['주제'])
  })

  it('문제가 없으면 빈 배열이고, 객체의 기본 속성 이름도 그대로 다룬다', () => {
    expect(uncoveredTopics([concept('a')], [])).toEqual([])
    const items = TRICKY_NAMES.map((topic) => card(topic, { topic }))
    expect(uncoveredTopics([concept('a')], items)).toEqual(TRICKY_NAMES)
    expect(uncoveredTopics([concept('a', { topics: TRICKY_NAMES })], items)).toEqual([])
  })
})

describe('기본 개념 데이터', () => {
  it('점검을 모두 통과한다', () => {
    expect(checkConcepts(builtinConcepts, examConfig, builtinItems)).toEqual([])
  })

  it('기본 문제의 topic은 모두 어떤 개념과 이어져 있다', () => {
    expect(uncoveredTopics(builtinConcepts, builtinItems)).toEqual([])
  })

  it('과목마다 주요항목 모두에 개념이 하나 이상 있다', () => {
    for (const subject of examConfig.written.subjects) {
      const [group] = groupConcepts(builtinConcepts, examConfig, [], subject.id)
      expect(group?.units.map((u) => u.unit)).toEqual(subject.units)
    }
  })
})
