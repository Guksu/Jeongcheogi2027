/** 문제 종류: 필기 4지선다 / 실기 코드 추적 / 실기 단답 카드 */
export type ItemType = 'written' | 'code' | 'card'

/** 출처: 실제 기출 / 예상 문제 */
export type SourceType = 'past' | 'expected'

/** 시험 회차. 예: 2024년 1회 → { year: 2024, round: 1 } */
export interface ExamYear {
  year: number
  round: number
}

/** 모든 문제가 함께 가지는 필드 */
export interface BaseItem {
  id: string
  type: ItemType
  sourceType: SourceType
  /** 기출이면 반드시 채운다. 예상 문제는 null */
  examYear: ExamYear | null
  /** exam_config.json의 과목 id */
  subject: string
  topic: string
  /** 2027 개편에서 빠진 항목이면 true */
  deletedIn2027: boolean
  /** 기출 당시의 과목명 (과목이 옮겨진 문제에만 적는다) */
  legacySubject?: string
}

export interface Choice {
  text: string
  /** 이 선지가 왜 맞는지/틀리는지. 오답 선지에는 반드시 적는다 */
  why?: string
}

export interface WrittenQuestion extends BaseItem {
  type: 'written'
  question: string
  /** 문제에 딸린 코드·SQL·표 (한 줄씩). 고정폭 상자로 보여 준다 */
  code?: string[]
  /** 코드 상자 위에 붙는 이름. 예: "C", "SQL", "주문 테이블" */
  codeLabel?: string
  /** 선지 4개 */
  choices: Choice[]
  /** 정답 번호 (1~4) */
  answer: number
  explanation: string
}

export type CodeLanguage = 'C' | 'Java' | 'Python'

export type VariableValue = string | number | boolean

export interface TraceStep {
  /** 지금 실행하는 줄 번호 (1부터) */
  line: number
  /** 이 줄을 실행한 뒤의 변수 값 */
  variables: Record<string, VariableValue>
  note: string
}

export interface CodeProblem extends BaseItem {
  type: 'code'
  language: CodeLanguage
  prompt: string
  /** 코드를 한 줄씩 담은 배열 */
  code: string[]
  expectedOutput: string
  explanation: string
  steps: TraceStep[]
}

export type CardKind = 'theory' | 'sql'

export interface Flashcard extends BaseItem {
  type: 'card'
  cardKind: CardKind
  question: string
  answer: string
  keywords: string[]
  chosungHint: string
  analogy: string
}

export type StudyItem = WrittenQuestion | CodeProblem | Flashcard

export interface SubjectConfig {
  id: string
  name: string
  questionCount: number
}

export interface ExamConfig {
  version: string
  appliesFrom: string
  appliesTo: string
  /** 큐넷 출제기준 원문과 대조했는지 */
  verified: boolean
  note: string
  written: {
    subjects: SubjectConfig[]
    durationMinutes: number
    /** 과목 정답률이 이 값 미만이면 과락 */
    subjectFailBelowPercent: number
    /** 전체 정답률이 이 값 이상이어야 합격 */
    passAveragePercent: number
    /** 과목 문제 수가 이 값보다 적으면 과락 판정을 보류한다 */
    minQuestionsForVerdict: number
  }
  practical: {
    subjectName: string
    durationMinutes: number
    passPercent: number
  }
}
