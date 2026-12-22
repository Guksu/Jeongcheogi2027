import { describe, expect, it } from 'vitest'
import codeData from '../data/practical_code.json'
import {
  BEFORE_START,
  buildTraceTable,
  checkOutput,
  clampStep,
  currentLine,
  currentNote,
  DEFAULT_CODE_FILTER,
  filterCodeProblems,
  formatValue,
  isLastStep,
  nextStep,
  normalizeOutput,
  prevStep,
  type CodeFilter,
  type TraceCell,
  type TraceTable,
} from './codeTrace'
import type { CodeProblem, VariableValue } from './types'

type Variables = Record<string, VariableValue>

const baseProblems = codeData as CodeProblem[]

function problem(overrides: Partial<CodeProblem> = {}): CodeProblem {
  return {
    id: 'p',
    type: 'code',
    sourceType: 'expected',
    examYear: null,
    subject: 'prog-lang',
    topic: '주제',
    deletedIn2027: false,
    language: 'C',
    prompt: '질문',
    code: ['첫 줄', '둘째 줄', '셋째 줄'],
    expectedOutput: '1',
    explanation: '해설',
    steps: [],
    ...overrides,
  }
}

/** 단계별 변수만 적어 문제를 만든다. 줄 번호는 10, 11, 12…, 설명은 '설명 0', '설명 1'… */
function traced(...variables: Variables[]): CodeProblem {
  return problem({
    steps: variables.map((v, i) => ({ line: 10 + i, variables: v, note: `설명 ${i}` })),
  })
}

/** 단계가 3개인 문제 */
const three = traced({ a: 1 }, { a: 2 }, { a: 3 })
/** 단계가 없는 문제 */
const empty = traced()

function baseProblem(id: string): CodeProblem {
  const found = baseProblems.find((p) => p.id === id)
  if (!found) throw new Error(`기본 데이터에 ${id}가 없습니다.`)
  return found
}

/** 표에서 변수 하나의 칸만 위에서 아래로 뽑는다 */
function column(table: TraceTable, name: string): TraceCell[] {
  const index = table.columns.indexOf(name)
  if (index < 0) throw new Error(`표에 ${name}이 없습니다.`)
  return table.rows.map((row) => row.cells[index])
}

function changes(table: TraceTable, name: string): string[] {
  return column(table, name).map((cell) => cell.change)
}

/** 안쪽까지 얼려서, 함수가 원본을 바꾸려 하면 오류가 나게 한다 */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

describe('filterCodeProblems', () => {
  const past = { sourceType: 'past', examYear: { year: 2024, round: 1 } } as const
  const all = [
    problem({ id: 'java-past', language: 'Java', ...past }),
    problem({ id: 'c' }),
    problem({ id: 'python', language: 'Python' }),
    problem({ id: 'c-past', ...past }),
    problem({ id: 'java', language: 'Java' }),
  ]
  const pick = (filter: Partial<CodeFilter>) =>
    filterCodeProblems(all, { ...DEFAULT_CODE_FILTER, ...filter }).map((p) => p.id)

  it('기본 필터는 모두 순서대로 남긴다', () => {
    expect(pick({})).toEqual(['java-past', 'c', 'python', 'c-past', 'java'])
  })

  it('출처로 고른다', () => {
    expect(pick({ sourceType: 'past' })).toEqual(['java-past', 'c-past'])
    expect(pick({ sourceType: 'expected' })).toEqual(['c', 'python', 'java'])
  })

  it('언어로 고른다', () => {
    expect(pick({ language: 'C' })).toEqual(['c', 'c-past'])
    expect(pick({ language: 'Java' })).toEqual(['java-past', 'java'])
    expect(pick({ language: 'Python' })).toEqual(['python'])
  })

  it('출처와 언어를 함께 적용하고, 맞는 문제가 없으면 빈 배열이다', () => {
    expect(pick({ sourceType: 'past', language: 'Java' })).toEqual(['java-past'])
    expect(pick({ sourceType: 'past', language: 'Python' })).toEqual([])
  })
})

describe('clampStep', () => {
  it('범위 안의 번호는 그대로 둔다', () => {
    expect([-1, 0, 1, 2].map((i) => clampStep(three, i))).toEqual([-1, 0, 1, 2])
  })

  it('범위를 벗어나면 시작 전이나 마지막 단계로 맞춘다', () => {
    expect(clampStep(three, -5)).toBe(BEFORE_START)
    expect(clampStep(three, -Infinity)).toBe(BEFORE_START)
    expect(clampStep(three, 3)).toBe(2)
    expect(clampStep(three, Infinity)).toBe(2)
  })

  it('정수가 아니면 내림한다', () => {
    expect(clampStep(three, 1.9)).toBe(1)
    expect(clampStep(three, -0.5)).toBe(BEFORE_START)
  })

  it('NaN은 시작 전으로 본다', () => {
    expect(clampStep(three, NaN)).toBe(BEFORE_START)
  })

  it('단계가 없으면 항상 시작 전이다', () => {
    expect([-1, 0, 5].map((i) => clampStep(empty, i))).toEqual([-1, -1, -1])
  })
})

describe('nextStep과 prevStep', () => {
  it('다음 줄은 한 단계 앞으로 가고 마지막에서는 그대로다', () => {
    expect([-1, 0, 1, 2].map((i) => nextStep(three, i))).toEqual([0, 1, 2, 2])
  })

  it('이전 줄은 한 단계 뒤로 가고 시작 전에서는 그대로다', () => {
    expect([2, 1, 0, -1].map((i) => prevStep(three, i))).toEqual([1, 0, -1, -1])
  })

  it('범위를 벗어난 번호는 먼저 맞춘 뒤 움직인다', () => {
    expect(nextStep(three, -10)).toBe(0)
    expect(prevStep(three, 10)).toBe(1)
  })

  it('단계가 없으면 움직이지 않는다', () => {
    expect(nextStep(empty, BEFORE_START)).toBe(BEFORE_START)
    expect(prevStep(empty, BEFORE_START)).toBe(BEFORE_START)
  })
})

describe('isLastStep', () => {
  it('마지막 단계에서만 true다', () => {
    expect([-1, 0, 1, 2].map((i) => isLastStep(three, i))).toEqual([false, false, false, true])
  })

  it('마지막을 넘어선 번호는 마지막 단계로 본다', () => {
    expect(isLastStep(three, 10)).toBe(true)
  })

  it('단계가 없는 문제는 false다', () => {
    expect([-1, 0, 5].map((i) => isLastStep(empty, i))).toEqual([false, false, false])
  })
})

describe('currentLine과 currentNote', () => {
  it('지금 단계의 줄 번호와 설명을 돌려준다', () => {
    expect(currentLine(three, 0)).toBe(10)
    expect(currentNote(three, 0)).toBe('설명 0')
    expect(currentLine(three, 2)).toBe(12)
    expect(currentNote(three, 2)).toBe('설명 2')
  })

  it('시작 전이면 null이다', () => {
    expect(currentLine(three, BEFORE_START)).toBeNull()
    expect(currentNote(three, BEFORE_START)).toBeNull()
  })

  it('범위를 벗어난 번호는 맞춘 뒤 찾는다', () => {
    expect(currentLine(three, 10)).toBe(12)
    expect(currentNote(three, 10)).toBe('설명 2')
    expect(currentLine(three, -10)).toBeNull()
  })

  it('단계가 없으면 null이다', () => {
    expect(currentLine(empty, 0)).toBeNull()
    expect(currentNote(empty, 0)).toBeNull()
  })
})

describe('buildTraceTable', () => {
  it('시작 전이거나 단계가 없으면 빈 표다', () => {
    expect(buildTraceTable(three, BEFORE_START)).toEqual({ columns: [], rows: [] })
    expect(buildTraceTable(empty, 3)).toEqual({ columns: [], rows: [] })
  })

  it('한 단계가 한 줄이고, 칸은 앞 단계와 견준 변화를 담는다', () => {
    expect(buildTraceTable(traced({ a: 1 }, { a: 1, b: 5 }, { a: 2, b: 5 }), 2)).toEqual({
      columns: ['a', 'b'],
      rows: [
        {
          stepIndex: 0,
          line: 10,
          cells: [
            { value: 1, change: 'new' },
            { value: null, change: 'absent' },
          ],
        },
        {
          stepIndex: 1,
          line: 11,
          cells: [
            { value: 1, change: 'same' },
            { value: 5, change: 'new' },
          ],
        },
        {
          stepIndex: 2,
          line: 12,
          cells: [
            { value: 2, change: 'changed' },
            { value: 5, change: 'same' },
          ],
        },
      ],
    })
  })

  it('columns는 처음 나온 순서이고, 아직 안 나온 변수는 넣지 않는다', () => {
    const p = traced({ z: 1 }, { m: 1, z: 1 }, { a: 1, m: 1, z: 1 })
    expect(buildTraceTable(p, 0).columns).toEqual(['z'])
    expect(buildTraceTable(p, 1).columns).toEqual(['z', 'm'])
    expect(buildTraceTable(p, 2).columns).toEqual(['z', 'm', 'a'])
  })

  it('사라진 단계는 absent, 다시 나타난 단계는 값이 같아도 new다', () => {
    const table = buildTraceTable(traced({ n: 3 }, {}, { n: 3 }, { n: 3 }), 3)
    expect(column(table, 'n')).toEqual([
      { value: 3, change: 'new' },
      { value: null, change: 'absent' },
      { value: 3, change: 'new' },
      { value: 3, change: 'same' },
    ])
  })

  it('변수가 하나도 없는 단계도 한 줄로 넣는다', () => {
    expect(buildTraceTable(traced({}), 0)).toEqual({
      columns: [],
      rows: [{ stepIndex: 0, line: 10, cells: [] }],
    })
  })

  it('숫자 1과 글자 "1"은 다른 값이다', () => {
    expect(changes(buildTraceTable(traced({ a: 1 }, { a: '1' }), 1), 'a')).toEqual([
      'new',
      'changed',
    ])
  })

  it('0, false, 빈 글자도 있는 값으로 본다', () => {
    const table = buildTraceTable(traced({ a: 0 }, { a: false }, { a: '' }, { a: '' }), 3)
    expect(column(table, 'a')).toEqual([
      { value: 0, change: 'new' },
      { value: false, change: 'changed' },
      { value: '', change: 'changed' },
      { value: '', change: 'same' },
    ])
  })

  it("변수 이름이 'constructor'나 '__proto__'여도 틀리지 않는다", () => {
    // 임포트한 문제처럼 JSON.parse로 만들어야 __proto__가 진짜 변수 이름이 된다
    const named = JSON.parse('{ "constructor": 1, "__proto__": 2 }') as Variables
    const table = buildTraceTable(traced({}, named, named, {}), 3)
    expect(table.columns).toEqual(['constructor', '__proto__'])
    expect(changes(table, 'constructor')).toEqual(['absent', 'new', 'same', 'absent'])
    expect(changes(table, '__proto__')).toEqual(['absent', 'new', 'same', 'absent'])
    expect(table.rows[1].cells.map((cell) => cell.value)).toEqual([1, 2])
  })

  it('범위를 벗어난 번호는 맞춘 뒤 만든다', () => {
    expect(buildTraceTable(three, 10)).toEqual(buildTraceTable(three, 2))
    expect(buildTraceTable(three, -10)).toEqual({ columns: [], rows: [] })
  })
})

describe('formatValue', () => {
  it('숫자와 true/false를 글자로 바꾸고, 글자는 그대로 둔다', () => {
    expect(formatValue(0)).toBe('0')
    expect(formatValue(-1.5)).toBe('-1.5')
    expect(formatValue(true)).toBe('true')
    expect(formatValue(false)).toBe('false')
    expect(formatValue('[1, 2]')).toBe('[1, 2]')
    expect(formatValue('')).toBe('')
  })
})

describe('normalizeOutput', () => {
  it('줄바꿈을 \\n으로 통일한다', () => {
    expect(normalizeOutput('1\r\n2\r3\n4')).toBe('1\n2\n3\n4')
  })

  it('각 줄 끝의 공백을 지운다', () => {
    expect(normalizeOutput('1 \n2\t \r\n3  ')).toBe('1\n2\n3')
  })

  it('맨 앞과 맨 뒤의 빈 줄을 지운다 (공백만 있는 줄도 빈 줄이다)', () => {
    expect(normalizeOutput('\n  \n1\n2\n \n\n')).toBe('1\n2')
    expect(normalizeOutput(' \n ')).toBe('')
  })

  it('가운데 빈 줄, 줄 앞과 안쪽의 공백, 대소문자는 그대로 둔다', () => {
    expect(normalizeOutput('\n  *\n\n a  B')).toBe('  *\n\n a  B')
  })
})

describe('checkOutput', () => {
  it('정답과 답을 모두 다듬어 견준다', () => {
    const p = problem({ expectedOutput: '1 2\r\n3\n' })
    expect(checkOutput(p, '1 2\n3')).toBe(true)
    expect(checkOutput(p, '\n1 2  \n3 \n')).toBe(true)
  })

  it('안쪽 공백, 대소문자, 줄 나눔이 다르면 틀린 답이다', () => {
    const p = problem({ expectedOutput: 'A b\nc' })
    for (const answer of ['Ab\nc', 'A  b\nc', 'a b\nc', 'A b c', ' A b\nc', '']) {
      expect(checkOutput(p, answer)).toBe(false)
    }
  })
})

describe('원본 불변', () => {
  it('어떤 함수도 받은 문제와 배열을 바꾸지 않는다', () => {
    const frozen = freeze(traced({ a: 1 }, {}, { a: 2, b: 1 }))
    const problems = freeze([frozen])
    expect(() => {
      filterCodeProblems(problems, DEFAULT_CODE_FILTER)
      for (const move of [clampStep, nextStep, prevStep, isLastStep, currentLine, currentNote]) {
        move(frozen, 1)
      }
      buildTraceTable(frozen, 2)
      checkOutput(frozen, '1')
    }).not.toThrow()
  })
})

describe('기본 데이터', () => {
  it.each(baseProblems.map((p) => [p.id, p] as const))(
    '%s: 다음 줄로 끝까지 가며 표를 만들 수 있다',
    (_id, p) => {
      let step = BEFORE_START
      while (!isLastStep(p, step)) {
        const next = nextStep(p, step)
        expect(next).toBe(step + 1)
        step = next
      }
      const table = buildTraceTable(p, step)
      expect(table.rows.map((row) => row.line)).toEqual(p.steps.map((s) => s.line))
      // 칸에서 absent를 빼면 원래 단계의 변수와 같아야 한다
      table.rows.forEach((row, i) => {
        const present = row.cells.flatMap((cell, c) =>
          cell.change === 'absent' ? [] : [[table.columns[c], cell.value]],
        )
        expect(Object.fromEntries(present)).toEqual(p.steps[i].variables)
      })
    },
  )

  it.each(baseProblems.map((p) => [p.id, p] as const))(
    '%s: expectedOutput이 정답으로 통과한다',
    (_id, p) => {
      expect(checkOutput(p, p.expectedOutput)).toBe(true)
      expect(checkOutput(p, `${p.expectedOutput}\r\n`)).toBe(true)
    },
  )

  it('재귀 문제: 호출이 시작되면 변수가 나타나고 끝나면 사라진다', () => {
    const p = baseProblem('c-exp-002')
    const table = buildTraceTable(p, p.steps.length - 1)
    const absent = (count: number) => Array<string>(count).fill('absent')
    const same = (count: number) => Array<string>(count).fill('same')

    expect(table.columns).toEqual(['n (f(3))', 'n (f(2))', 'n (f(1))', 'result'])
    expect(changes(table, 'n (f(3))')).toEqual([...absent(1), 'new', ...same(9), ...absent(2)])
    expect(changes(table, 'n (f(2))')).toEqual([...absent(4), 'new', ...same(5), ...absent(3)])
    expect(changes(table, 'n (f(1))')).toEqual([...absent(7), 'new', ...same(1), ...absent(4)])
    expect(changes(table, 'result')).toEqual([...absent(11), 'new', ...same(1)])
    expect(column(table, 'n (f(1))')[9]).toEqual({ value: null, change: 'absent' })
  })

  it('재귀 문제: 아직 부르지 않은 호출의 변수는 미리 보여 주지 않는다', () => {
    const p = baseProblem('c-exp-002')
    expect(buildTraceTable(p, 0).columns).toEqual([])
    expect(buildTraceTable(p, 3).columns).toEqual(['n (f(3))'])
  })
})
