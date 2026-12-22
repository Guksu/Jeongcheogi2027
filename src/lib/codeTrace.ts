import type { CodeLanguage, CodeProblem, SourceType, TraceStep, VariableValue } from './types'

/**
 * 실기 코드 트레이서의 규칙.
 * 화면과 분리된 순수 함수만 둔다. 모든 함수는 받은 값을 바꾸지 않는다.
 *
 * 단계 번호(stepIndex)는 0부터 센다. -1은 '아직 시작 전'(강조된 줄도, 변수도 없음)이다.
 */

/** 시작 전을 뜻하는 단계 번호 */
export const BEFORE_START = -1

/** 코드 문제 목록 필터 */
export interface CodeFilter {
  /** 전체 / 실제 기출만 / 예상 문제만 */
  sourceType: 'all' | SourceType
  /** 전체 또는 언어 */
  language: 'all' | CodeLanguage
}

export const DEFAULT_CODE_FILTER: CodeFilter = { sourceType: 'all', language: 'all' }

/** 필터에 맞는 문제만 고른다. 순서는 유지한다 */
export function filterCodeProblems(problems: CodeProblem[], filter: CodeFilter): CodeProblem[] {
  return problems.filter(
    (p) =>
      (filter.sourceType === 'all' || p.sourceType === filter.sourceType) &&
      (filter.language === 'all' || p.language === filter.language),
  )
}

/** 단계 번호를 BEFORE_START(-1) ~ (단계 수 - 1) 범위로 맞춘다. 정수가 아니면 내림한다 */
export function clampStep(problem: CodeProblem, stepIndex: number): number {
  // NaN은 견줄 수 없으니 시작 전으로 본다
  if (Number.isNaN(stepIndex)) return BEFORE_START
  return Math.max(BEFORE_START, Math.min(Math.floor(stepIndex), problem.steps.length - 1))
}

/** 다음 줄: 한 단계 앞으로. 마지막 단계에서는 그대로 */
export function nextStep(problem: CodeProblem, stepIndex: number): number {
  return clampStep(problem, clampStep(problem, stepIndex) + 1)
}

/** 이전 줄: 한 단계 뒤로. 시작 전(-1)에서는 그대로 */
export function prevStep(problem: CodeProblem, stepIndex: number): number {
  return clampStep(problem, clampStep(problem, stepIndex) - 1)
}

/** 마지막 단계에 와 있는가 (단계가 없는 문제는 false) */
export function isLastStep(problem: CodeProblem, stepIndex: number): boolean {
  return problem.steps.length > 0 && clampStep(problem, stepIndex) === problem.steps.length - 1
}

/** 지금 단계. 시작 전이거나 단계가 없으면 undefined */
function stepAt(problem: CodeProblem, stepIndex: number): TraceStep | undefined {
  return problem.steps[clampStep(problem, stepIndex)]
}

/** 지금 단계가 실행하는 줄 번호(1부터). 시작 전이면 null */
export function currentLine(problem: CodeProblem, stepIndex: number): number | null {
  return stepAt(problem, stepIndex)?.line ?? null
}

/** 지금 단계의 설명 글. 시작 전이면 null */
export function currentNote(problem: CodeProblem, stepIndex: number): string | null {
  return stepAt(problem, stepIndex)?.note ?? null
}

/** 변수 표의 칸 하나 */
export interface TraceCell {
  /** 이 단계에 이 변수가 없으면 null */
  value: VariableValue | null
  /**
   * 바로 앞 단계와 견준 변화.
   * - new: 앞 단계에 없던 변수가 생김 (첫 단계의 변수는 모두 new)
   * - changed: 값이 바뀜
   * - same: 그대로
   * - absent: 이 단계에 이 변수가 없음 (value가 null)
   */
  change: 'new' | 'changed' | 'same' | 'absent'
}

/** 변수 표의 한 줄 = 실행 단계 하나 */
export interface TraceRow {
  /** 단계 번호 (0부터) */
  stepIndex: number
  /** 이 단계가 실행한 줄 번호 (1부터) */
  line: number
  /** columns와 같은 순서 */
  cells: TraceCell[]
}

export interface TraceTable {
  /** 변수 이름. 0단계부터 지금 단계까지 처음 나온 순서대로 (아직 안 나온 변수는 넣지 않는다) */
  columns: string[]
  /** 0단계부터 지금 단계까지. 시작 전이면 빈 배열 */
  rows: TraceRow[]
}

/** 칸 하나를 만든다. 변수 이름이 'constructor' 같은 말이어도 직접 적은 변수만 본다 */
function traceCell(name: string, step: TraceStep, previous: TraceStep | undefined): TraceCell {
  if (!Object.hasOwn(step.variables, name)) return { value: null, change: 'absent' }
  const value = step.variables[name]
  if (!previous || !Object.hasOwn(previous.variables, name)) return { value, change: 'new' }
  return { value, change: previous.variables[name] === value ? 'same' : 'changed' }
}

/**
 * 지금 단계까지의 변수 상태 변화 표를 만든다.
 * 손으로 디버깅 표를 그리듯, 한 줄이 한 단계이고 한 칸이 그 단계의 변수 값이다.
 * 시작 전이면 columns와 rows가 모두 빈 배열이다.
 */
export function buildTraceTable(problem: CodeProblem, stepIndex: number): TraceTable {
  const steps = problem.steps.slice(0, clampStep(problem, stepIndex) + 1)
  const columns = [...new Set(steps.flatMap((step) => Object.keys(step.variables)))]
  const rows = steps.map((step, index) => ({
    stepIndex: index,
    line: step.line,
    cells: columns.map((name) => traceCell(name, step, steps[index - 1])),
  }))
  return { columns, rows }
}

/** 변수 값을 화면에 보일 글자로 바꾼다. true/false는 "true"/"false", 숫자는 그대로 글자로 */
export function formatValue(value: VariableValue): string {
  return String(value)
}

/**
 * 출력 결과를 견주기 좋게 다듬는다.
 * - 줄바꿈을 \n으로 통일한다 (\r\n, \r → \n)
 * - 각 줄 끝의 공백을 지운다
 * - 맨 앞과 맨 뒤의 빈 줄을 지운다
 * 줄 안쪽의 공백과 대소문자는 그대로 둔다 (출력 문제에서는 그것도 답의 일부다).
 */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/^\n+|\n+$/g, '')
}

/** 내가 적은 출력이 정답(expectedOutput)과 같은가. 둘 다 normalizeOutput으로 다듬어 견준다 */
export function checkOutput(problem: CodeProblem, answer: string): boolean {
  return normalizeOutput(answer) === normalizeOutput(problem.expectedOutput)
}
