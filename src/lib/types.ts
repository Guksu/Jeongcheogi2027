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

/**
 * 개념 글의 단계가 하는 일. 화면에는 꼬리표로 보인다.
 * meaning 뜻 · why 까닭 · kinds 종류 · how 방법(순서·동작) · compare 구분(헷갈리는 짝) · example 예시 · tip 시험 요령
 */
export type ConceptStepKind = 'meaning' | 'why' | 'kinds' | 'how' | 'compare' | 'example' | 'tip'

/** 단계 안의 목록 한 줄 (용어와 풀이) */
export interface ConceptStepItem {
  term: string
  meaning: string
}

/** 단계 본문에 덧붙이는 한마디. note는 참고, caution은 주의 */
export interface ConceptStepNote {
  kind: 'note' | 'caution'
  text: string
}

/**
 * 개념 글의 한 단계. 한 화면에 한 단계만 보인다.
 * 글(title을 뺀 body·items·note)에는 꾸밈 태그 두 가지만 쓸 수 있다: <b>굵게</b>, <code>코드</code>.
 * 그 밖의 꺾쇠는 글자 그대로 보인다(src/lib/richText.ts).
 */
export interface ConceptStep {
  kind: ConceptStepKind
  /** 이 단계의 요점을 말하는 짧은 제목. 꾸밈 태그를 쓰지 않는다 */
  title: string
  /** 문단 하나가 배열의 한 칸. items나 code가 있으면 비어도 된다 */
  body: string[]
  /** 용어나 종류를 늘어놓는 목록 */
  items?: ConceptStepItem[]
  /** items의 순서에 뜻이 있으면 true (번호를 붙여 보여 준다) */
  ordered?: boolean
  /** 번호 목록이 앞 단계에서 이어질 때의 시작 번호 (2 이상의 정수). ordered가 true일 때만 쓴다 */
  start?: number
  /** 코드나 SQL. 줄바꿈과 들여쓰기를 그대로, 고정폭으로 보여 준다. 꾸밈 태그를 해석하지 않는다 */
  code?: string
  note?: ConceptStepNote
}

/** 개념 탭의 글 하나 */
export interface Concept {
  id: string
  /** exam_config.json의 과목 id */
  subject: string
  /** 그 과목의 주요항목 이름 (exam_config.json의 units 가운데 하나) */
  unit: string
  title: string
  /** 한 줄 요약. 목록과 읽기 화면의 머리에 보인다. 꾸밈 태그를 쓰지 않는다 */
  summary: string
  /** 읽는 순서대로. 마지막 단계는 kind가 tip이다 */
  steps: ConceptStep[]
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
  roadmap: RoadmapConfig
}

/** 하루 공부 로드맵의 숫자들. 규칙은 src/lib/roadmap.ts */
export interface RoadmapConfig {
  /** 날마다 조금씩 넣는 과목의 id (그 밖의 과목은 '이론'으로 묶어 순서대로 읽는다) */
  dailySubject: string
  /** 배우는 날에 읽는 이론 개념 수 */
  theoryPerDay: number
  /** 배우는 날에 읽는 dailySubject 개념 수 */
  dailyPerDay: number
  /** 이 숫자의 배수인 날은 새 개념 없이 정리하는 날 */
  recapEvery: number
  /** 복습 간격(일). 읽은 뒤 첫 복습까지, 그다음 복습까지 … 순서대로 */
  reviewGapsDays: number[]
  /** 하루에 복습하는 개념 수의 위 한계 */
  maxReviewsPerDay: number
  /** 배우는 날의 오늘의 문제 수 */
  quizSize: number
  /** 정리하는 날의 문제 수 */
  recapQuizSize: number
  /** 걸리는 시간 어림(분): 복습 하나, 새 개념 하나, 문제 하나 */
  minutesPer: { review: number; concept: number; question: number }
}
