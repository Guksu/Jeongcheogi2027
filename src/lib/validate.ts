import type { ExamConfig, StudyItem } from './types'

export interface ValidationError {
  /** 배열에서 몇 번째 항목인지 (0부터). 배열 자체의 문제면 -1 */
  index: number
  /** 항목의 id (읽을 수 있을 때만) */
  id?: string
  field: string
  message: string
}

export interface ValidationResult {
  /** 검증을 통과한 항목 */
  items: StudyItem[]
  errors: ValidationError[]
}

const ITEM_TYPES = ['written', 'code', 'card']
const SOURCE_TYPES = ['past', 'expected']
const LANGUAGES = ['C', 'Java', 'Python']
const CARD_KINDS = ['theory', 'sql']

type Obj = Record<string, unknown>
type Report = (field: string, message: string) => void

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function requireText(item: Obj, field: string, report: Report): void {
  if (!isText(item[field])) report(field, '빈 값이 아닌 문자열이어야 합니다.')
}

function checkBase(item: Obj, config: ExamConfig, report: Report): void {
  requireText(item, 'id', report)
  requireText(item, 'topic', report)

  if (!ITEM_TYPES.includes(item.type as string)) {
    report('type', `"written", "code", "card" 중 하나여야 합니다.`)
  }
  if (!SOURCE_TYPES.includes(item.sourceType as string)) {
    report('sourceType', `"past" 또는 "expected"여야 합니다.`)
  }

  const examYear = item.examYear
  if (examYear === null || examYear === undefined) {
    if (item.sourceType === 'past') {
      report('examYear', '기출(past)은 { "year": 2024, "round": 1 } 형태로 회차를 적어야 합니다.')
    }
  } else if (!isObject(examYear) || !isPositiveInt(examYear.year) || !isPositiveInt(examYear.round)) {
    report('examYear', '{ "year": 2024, "round": 1 } 형태이거나 null이어야 합니다.')
  }

  const subjects = config.written.subjects
  if (!subjects.some((s) => s.id === item.subject)) {
    const allowed = subjects.map((s) => `"${s.id}"(${s.name})`).join(', ')
    report('subject', `과목 id가 아닙니다. 쓸 수 있는 값: ${allowed}`)
  }

  if (typeof item.deletedIn2027 !== 'boolean') {
    report('deletedIn2027', 'true 또는 false여야 합니다.')
  }
  if (item.legacySubject !== undefined && !isText(item.legacySubject)) {
    report('legacySubject', '적는다면 빈 값이 아닌 문자열이어야 합니다.')
  }
}

function checkWritten(item: Obj, report: Report): void {
  requireText(item, 'question', report)
  requireText(item, 'explanation', report)

  const code = item.code
  if (code !== undefined) {
    const ok = Array.isArray(code) && code.length > 0 && code.every((l) => typeof l === 'string')
    if (!ok) report('code', '적는다면 코드를 한 줄씩 담은 문자열 배열이어야 합니다.')
  }
  if (item.codeLabel !== undefined && !isText(item.codeLabel)) {
    report('codeLabel', '적는다면 빈 값이 아닌 문자열이어야 합니다.')
  }
  const answer = item.answer
  const answerOk = isPositiveInt(answer) && answer <= 4
  if (!answerOk) report('answer', '정답 번호는 1~4의 정수여야 합니다.')

  const choices = item.choices
  if (!Array.isArray(choices) || choices.length !== 4) {
    report('choices', '선지는 정확히 4개여야 합니다.')
    return
  }
  choices.forEach((choice, i) => {
    const field = `choices[${i}]`
    if (!isObject(choice) || !isText(choice.text)) {
      report(`${field}.text`, '선지 글은 빈 값이 아닌 문자열이어야 합니다.')
      return
    }
    const isAnswer = answerOk && answer === i + 1
    if (!isAnswer && !isText(choice.why)) {
      report(`${field}.why`, '오답 선지에는 틀린 이유를 적어야 합니다.')
    }
    if (choice.why !== undefined && typeof choice.why !== 'string') {
      report(`${field}.why`, '문자열이어야 합니다.')
    }
  })
}

function checkCode(item: Obj, report: Report): void {
  requireText(item, 'prompt', report)
  requireText(item, 'explanation', report)

  if (!LANGUAGES.includes(item.language as string)) {
    report('language', '"C", "Java", "Python" 중 하나여야 합니다.')
  }
  if (typeof item.expectedOutput !== 'string') {
    report('expectedOutput', '문자열이어야 합니다.')
  }

  const code = item.code
  const codeOk = Array.isArray(code) && code.length > 0 && code.every((l) => typeof l === 'string')
  if (!codeOk) report('code', '코드를 한 줄씩 담은 문자열 배열이어야 합니다.')
  const lineCount = codeOk ? (code as string[]).length : 0

  const steps = item.steps
  if (!Array.isArray(steps) || steps.length === 0) {
    report('steps', '실행 단계가 1개 이상 있어야 합니다.')
    return
  }
  steps.forEach((step, i) => {
    const field = `steps[${i}]`
    if (!isObject(step)) {
      report(field, '{ line, variables, note } 형태여야 합니다.')
      return
    }
    if (!isPositiveInt(step.line)) {
      report(`${field}.line`, '1 이상의 정수여야 합니다.')
    } else if (codeOk && step.line > lineCount) {
      report(`${field}.line`, `코드는 ${lineCount}줄인데 ${step.line}번 줄을 가리킵니다.`)
    }
    if (!isText(step.note)) report(`${field}.note`, '빈 값이 아닌 문자열이어야 합니다.')

    const variables = step.variables
    if (!isObject(variables)) {
      report(`${field}.variables`, '{ "변수명": 값 } 형태여야 합니다.')
    } else {
      for (const [name, value] of Object.entries(variables)) {
        if (!['string', 'number', 'boolean'].includes(typeof value)) {
          report(`${field}.variables.${name}`, '값은 문자열, 숫자, true/false만 쓸 수 있습니다.')
        }
      }
    }
  })
}

function checkCard(item: Obj, report: Report): void {
  requireText(item, 'question', report)
  requireText(item, 'answer', report)
  requireText(item, 'chosungHint', report)
  requireText(item, 'analogy', report)

  if (!CARD_KINDS.includes(item.cardKind as string)) {
    report('cardKind', '"theory" 또는 "sql"이어야 합니다.')
  }
  const keywords = item.keywords
  if (!Array.isArray(keywords) || keywords.length === 0 || !keywords.every(isText)) {
    report('keywords', '키워드가 1개 이상 들어 있는 문자열 배열이어야 합니다.')
  }
}

/**
 * 붙여 넣은 JSON(이미 파싱된 값)이 문제 배열로 올바른지 검사한다.
 * 통과한 항목은 items에, 문제는 errors에 담아 돌려준다.
 */
export function validateItems(input: unknown, config: ExamConfig): ValidationResult {
  if (!Array.isArray(input)) {
    return {
      items: [],
      errors: [{ index: -1, field: '(전체)', message: '문제 배열([ ... ])이어야 합니다.' }],
    }
  }

  const items: StudyItem[] = []
  const errors: ValidationError[] = []
  const seenIds = new Set<string>()

  input.forEach((raw, index) => {
    if (!isObject(raw)) {
      errors.push({ index, field: '(항목)', message: '{ ... } 형태의 객체여야 합니다.' })
      return
    }
    const id = typeof raw.id === 'string' ? raw.id : undefined
    const before = errors.length
    const report: Report = (field, message) => errors.push({ index, id, field, message })

    checkBase(raw, config, report)
    if (raw.type === 'written') checkWritten(raw, report)
    else if (raw.type === 'code') checkCode(raw, report)
    else if (raw.type === 'card') checkCard(raw, report)

    if (id !== undefined && seenIds.has(id)) {
      report('id', `같은 id "${id}"가 붙여 넣은 내용 안에 두 번 나옵니다.`)
    }
    if (id !== undefined) seenIds.add(id)

    if (errors.length === before) items.push(raw as unknown as StudyItem)
  })

  return { items, errors }
}

/**
 * JSON 글자를 파싱해서 검사한다. JSON 문법이 틀리면 그 사실을 errors에 담는다.
 */
export function validateJsonText(text: string, config: ExamConfig): ValidationResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return {
      items: [],
      errors: [{ index: -1, field: '(전체)', message: `JSON 문법이 맞지 않습니다: ${detail}` }],
    }
  }
  return validateItems(parsed, config)
}
