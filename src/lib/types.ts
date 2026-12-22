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

/** 개념 글의 용어 풀이 한 줄 */
export interface ConceptTerm {
  term: string
  meaning: string
}

/** 개념 탭의 글 하나 */
export interface Concept {
  id: string
  /** exam_config.json의 과목 id */
  subject: string
  /** 그 과목의 주요항목 이름 (exam_config.json의 units 가운데 하나) */
  unit: string
  title: string
  /** 한 줄 요약 */
  summary: string
  /** 쉬운 설명. 문단 하나가 배열의 한 칸 */
  body: string[]
  /** 용어 풀이 (없으면 빈 배열) */
  terms: ConceptTerm[]
  /** 일상에 빗댄 예시나 비유 */
  example: string
  /** 시험에서 묻는 방식이나 외우는 요령 */
  examTip: string
  /** 이 개념과 이어지는 문제의 topic (글자가 정확히 같아야 한다) */
  topics: string[]
}

export interface SubjectConfig {
  id: string
  name: string
  questionCount: number
  /** 출제기준의 주요항목 이름 (출제기준에 적힌 순서) */
  units: string[]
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
