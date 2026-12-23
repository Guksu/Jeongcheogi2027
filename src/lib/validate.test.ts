import { describe, expect, it } from 'vitest'
import { examConfig } from './examConfig'
import { builtinItems } from './builtinItems'
import { validateItems, validateJsonText } from './validate'

const written = {
  id: 't-w-1',
  type: 'written',
  sourceType: 'expected',
  examYear: null,
  subject: 'db',
  topic: '정규화',
  deletedIn2027: false,
  question: '질문',
  choices: [
    { text: '가', why: '틀린 이유' },
    { text: '나' },
    { text: '다', why: '틀린 이유' },
    { text: '라', why: '틀린 이유' },
  ],
  answer: 2,
  explanation: '해설',
}

const code = {
  id: 't-c-1',
  type: 'code',
  sourceType: 'expected',
  examYear: null,
  subject: 'prog-lang',
  topic: '반복문',
  deletedIn2027: false,
  language: 'C',
  prompt: '출력 결과를 쓰시오.',
  code: ['int a = 1;', 'printf("%d", a);'],
  expectedOutput: '1',
  explanation: '해설',
  steps: [
    { line: 1, variables: { a: 1 }, note: 'a를 1로 만든다' },
    { line: 2, variables: { a: 1 }, note: '1을 출력한다' },
  ],
}

const card = {
  id: 't-k-1',
  type: 'card',
  sourceType: 'expected',
  examYear: null,
  subject: 'db',
  topic: '트랜잭션',
  deletedIn2027: false,
  cardKind: 'theory',
  question: '질문',
  answer: '정답',
  keywords: ['ACID'],
  chosungHint: 'ㅈㄷ',
  analogy: '비유',
}

function fieldsOf(input: unknown): string[] {
  return validateItems(input, examConfig).errors.map((e) => e.field)
}

describe('validateItems', () => {
  it('기본 데이터는 모두 통과한다', () => {
    const result = validateItems(builtinItems, examConfig)
    expect(result.errors).toEqual([])
    expect(result.items).toHaveLength(builtinItems.length)
  })

  it('기본 데이터에는 지어낸 기출이 없다', () => {
    expect(builtinItems.filter((item) => item.sourceType === 'past')).toEqual([])
  })

  it('세 종류의 올바른 항목을 통과시킨다', () => {
    const result = validateItems([written, code, card], examConfig)
    expect(result.errors).toEqual([])
    expect(result.items).toHaveLength(3)
  })

  it('배열이 아니면 전체 오류를 낸다', () => {
    const result = validateItems({ id: 'x' }, examConfig)
    expect(result.items).toEqual([])
    expect(result.errors[0].index).toBe(-1)
  })

  it('오류에는 몇 번째 항목의 어느 필드인지가 담긴다', () => {
    const result = validateItems([written, { ...card, analogy: '' }], examConfig)
    expect(result.items).toHaveLength(1)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({ index: 1, id: 't-k-1', field: 'analogy' })
  })

  it('설정에 없는 과목 id를 거른다', () => {
    expect(fieldsOf([{ ...written, subject: '데이터베이스' }])).toEqual(['subject'])
  })

  it('기출인데 회차가 없으면 거른다', () => {
    expect(fieldsOf([{ ...written, sourceType: 'past', examYear: null }])).toEqual(['examYear'])
  })

  it('기출에 회차가 있으면 통과시킨다', () => {
    const past = { ...written, sourceType: 'past', examYear: { year: 2024, round: 1 } }
    expect(fieldsOf([past])).toEqual([])
  })

  it('회차 형태가 틀리면 거른다', () => {
    expect(fieldsOf([{ ...written, examYear: '2024년 1회' }])).toEqual(['examYear'])
  })

  it('deletedIn2027이 true/false가 아니면 거른다', () => {
    expect(fieldsOf([{ ...written, deletedIn2027: 'no' }])).toEqual(['deletedIn2027'])
  })

  it('선지가 4개가 아니면 거른다', () => {
    expect(fieldsOf([{ ...written, choices: written.choices.slice(0, 3) }])).toEqual(['choices'])
  })

  it('정답 번호가 1~4를 벗어나면 거른다', () => {
    expect(fieldsOf([{ ...written, answer: 5 }])).toContain('answer')
    expect(fieldsOf([{ ...written, answer: 0 }])).toContain('answer')
  })

  it('필기 문제에 코드와 코드 이름을 붙일 수 있다', () => {
    const withCode = { ...written, code: ['SELECT 1;'], codeLabel: 'SQL' }
    expect(fieldsOf([withCode])).toEqual([])
  })

  it('필기 문제의 코드가 줄 배열이 아니거나 이름이 비면 거른다', () => {
    expect(fieldsOf([{ ...written, code: 'SELECT 1;' }])).toEqual(['code'])
    expect(fieldsOf([{ ...written, code: [] }])).toEqual(['code'])
    expect(fieldsOf([{ ...written, code: ['a'], codeLabel: ' ' }])).toEqual(['codeLabel'])
  })

  it('오답 선지에 이유가 없으면 거른다', () => {
    const choices = [{ text: '가' }, ...written.choices.slice(1)]
    expect(fieldsOf([{ ...written, choices }])).toEqual(['choices[0].why'])
  })

  it('실행 단계가 코드 줄 수를 벗어나면 거른다', () => {
    const steps = [{ line: 3, variables: {}, note: '없는 줄' }]
    expect(fieldsOf([{ ...code, steps }])).toEqual(['steps[0].line'])
  })

  it('지원하지 않는 언어를 거른다', () => {
    expect(fieldsOf([{ ...code, language: 'Kotlin' }])).toEqual(['language'])
  })

  it('변수 값에 객체가 들어 있으면 거른다', () => {
    const steps = [{ line: 1, variables: { a: [1, 2] }, note: '배열' }]
    expect(fieldsOf([{ ...code, steps }])).toEqual(['steps[0].variables.a'])
  })

  it('카드에 키워드가 없으면 거른다', () => {
    expect(fieldsOf([{ ...card, keywords: [] }])).toEqual(['keywords'])
  })

  it('붙여 넣은 내용 안에서 id가 겹치면 뒤의 것을 거른다', () => {
    const result = validateItems([card, { ...card }], examConfig)
    expect(result.items).toHaveLength(1)
    expect(result.errors[0]).toMatchObject({ index: 1, field: 'id' })
  })
})

describe('validateJsonText', () => {
  it('JSON 문법이 틀리면 전체 오류를 낸다', () => {
    const result = validateJsonText('[{ id: }]', examConfig)
    expect(result.items).toEqual([])
    expect(result.errors[0].index).toBe(-1)
  })

  it('올바른 JSON 글자를 검사해 돌려준다', () => {
    const result = validateJsonText(JSON.stringify([card]), examConfig)
    expect(result.errors).toEqual([])
    expect(result.items).toHaveLength(1)
  })
})
