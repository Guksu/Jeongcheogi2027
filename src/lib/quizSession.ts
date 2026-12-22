import { filterItems, type ItemFilter } from './questionBank'
import { timeLimitSeconds, type AnswerSheet } from './scoring'
import type { Progress } from './storage'
import type { ExamConfig, WrittenQuestion } from './types'

/**
 * 필기 CBT 한 판(세션)의 상태와 규칙.
 * 화면과 분리된 순수 함수만 둔다. 모든 함수는 받은 값을 바꾸지 않고 새 값을 돌려준다.
 * 현재 시각이 필요한 함수는 now(밀리초, Date.now() 값)를 인자로 받는다.
 */

/** 연습: 고르면 바로 채점·해설 / 모의고사: 다 풀고 제출한 뒤 채점, 제한 시간 있음 */
export type QuizMode = 'practice' | 'mock'

/** 풀 범위: 필터에 맞는 전체 / 틀린 문제만 / 북마크한 문제만 */
export type QuizScope = 'all' | 'wrong' | 'bookmarked'

export interface QuizSession {
  mode: QuizMode
  /** 출제 순서대로 */
  questions: WrittenQuestion[]
  /** 문제 id → 고른 선지 번호(1~4) */
  answers: AnswerSheet
  /** 지금 보고 있는 문제의 위치 (0부터) */
  currentIndex: number
  /** 시작 시각 (밀리초) */
  startedAt: number
  /** 제한 시간(초). 연습 모드는 null */
  timeLimitSec: number | null
  /** 끝낸 시각 (밀리초). 아직 푸는 중이면 null */
  finishedAt: number | null
}

/** 이 문제에 답했는가. 문제 id가 'constructor' 같은 말이어도 헷갈리지 않게 직접 넣은 답만 본다 */
function isAnswered(session: QuizSession, questionId: string): boolean {
  return Object.hasOwn(session.answers, questionId)
}

/**
 * 풀 문제를 고른다. 순서는 all의 순서를 유지한다.
 * 1) filter(출처·과목·2027 제외 숨기기)를 적용하고
 * 2) scope가 'wrong'이면 progress.wrongIds에 있는 것만,
 *    'bookmarked'이면 progress.bookmarks에 있는 것만 남긴다.
 */
export function selectQuestions(
  all: WrittenQuestion[],
  filter: ItemFilter,
  scope: QuizScope,
  progress: Progress,
): WrittenQuestion[] {
  const filtered = filterItems(all, filter)
  if (scope === 'all') return filtered
  const ids = new Set(scope === 'wrong' ? progress.wrongIds : progress.bookmarks)
  return filtered.filter((q) => ids.has(q.id))
}

/**
 * 새 세션을 만든다. answers는 비어 있고 currentIndex는 0, finishedAt은 null.
 * timeLimitSec는 모의고사면 scoring.ts의 timeLimitSeconds(문제 수, config), 연습이면 null.
 */
export function startSession(
  questions: WrittenQuestion[],
  mode: QuizMode,
  config: ExamConfig,
  now: number,
): QuizSession {
  return {
    mode,
    questions,
    answers: {},
    currentIndex: 0,
    startedAt: now,
    timeLimitSec: mode === 'mock' ? timeLimitSeconds(questions.length, config) : null,
    finishedAt: null,
  }
}

/**
 * 답을 고른다.
 * - 끝난 세션, 세션에 없는 문제 id, 1~4가 아닌 choice는 무시한다(받은 세션을 그대로 돌려준다).
 * - 연습: 이미 답한 문제는 바꿀 수 없다(무시).
 * - 모의고사: 끝내기 전까지 바꿀 수 있다.
 */
export function answerQuestion(
  session: QuizSession,
  questionId: string,
  choice: number,
): QuizSession {
  if (session.finishedAt !== null) return session
  if (!Number.isInteger(choice) || choice < 1 || choice > 4) return session
  if (!session.questions.some((q) => q.id === questionId)) return session
  if (session.mode === 'practice' && isAnswered(session, questionId)) return session
  // 같은 답을 다시 고르면 달라질 것이 없다
  if (session.answers[questionId] === choice) return session
  return { ...session, answers: { ...session.answers, [questionId]: choice } }
}

/** 보고 있는 문제를 옮긴다. index는 0 ~ (문제 수 - 1) 범위로 맞춘다. 문제가 없으면 0 */
export function goTo(session: QuizSession, index: number): QuizSession {
  const lastIndex = Math.max(0, session.questions.length - 1)
  const currentIndex = Math.min(Math.max(0, index), lastIndex)
  return currentIndex === session.currentIndex ? session : { ...session, currentIndex }
}

/**
 * 세션을 끝낸다. 이미 끝났으면 그대로 돌려준다.
 * 제한 시간이 있으면 finishedAt은 (startedAt + 제한 시간)을 넘지 않는다.
 */
export function finishSession(session: QuizSession, now: number): QuizSession {
  if (session.finishedAt !== null) return session
  const finishedAt =
    session.timeLimitSec === null
      ? now
      : Math.min(now, session.startedAt + session.timeLimitSec * 1000)
  return { ...session, finishedAt }
}

/** 지난 시간(초, 내림, 0 이상). 끝난 세션은 finishedAt까지만 센다 */
export function elapsedSeconds(session: QuizSession, now: number): number {
  const end = session.finishedAt ?? now
  return Math.max(0, Math.floor((end - session.startedAt) / 1000))
}

/** 남은 시간(초, 0 이상). 제한 시간이 없으면 null */
export function remainingSeconds(session: QuizSession, now: number): number | null {
  if (session.timeLimitSec === null) return null
  return Math.max(0, session.timeLimitSec - elapsedSeconds(session, now))
}

/** 제한 시간이 있고, 아직 끝내지 않았는데 남은 시간이 0이면 true */
export function isTimeUp(session: QuizSession, now: number): boolean {
  return session.finishedAt === null && remainingSeconds(session, now) === 0
}

/**
 * 이 문제의 정답과 해설을 보여도 되는가.
 * - 끝난 세션: 항상 true
 * - 연습: 그 문제에 답했으면 true
 * - 모의고사(푸는 중): 항상 false
 */
export function isRevealed(session: QuizSession, questionId: string): boolean {
  if (session.finishedAt !== null) return true
  return session.mode === 'practice' && isAnswered(session, questionId)
}

/** 아직 답하지 않은 문제 수 */
export function unansweredCount(session: QuizSession): number {
  return session.questions.filter((q) => !isAnswered(session, q.id)).length
}

/**
 * 채점에 넣을 문제.
 * - 모의고사: 전체 (안 푼 문제는 틀린 것으로 센다)
 * - 연습: 답한 문제만 (중간에 끝내도 안 푼 문제가 점수를 깎지 않게)
 */
export function scoredQuestions(session: QuizSession): WrittenQuestion[] {
  if (session.mode === 'mock') return session.questions
  return session.questions.filter((q) => isAnswered(session, q.id))
}

/** scoredQuestions 가운데 틀린 문제(안 푼 문제 포함). 출제 순서대로 */
export function wrongQuestions(session: QuizSession): WrittenQuestion[] {
  return scoredQuestions(session).filter((q) => session.answers[q.id] !== q.answer)
}

/**
 * 세션 결과를 학습 기록에 반영한다.
 * - wrongQuestions에 든 문제 id는 wrongIds에 넣는다(겹치지 않게, 기존 순서 뒤에).
 * - scoredQuestions 가운데 맞힌 문제 id는 wrongIds에서 뺀다.
 * - 채점에 들지 않은 문제와 bookmarks, confusedCardIds는 그대로 둔다.
 */
export function applyResultToProgress(progress: Progress, session: QuizSession): Progress {
  const wrongIds = new Set(progress.wrongIds)
  for (const q of scoredQuestions(session)) {
    if (session.answers[q.id] === q.answer) wrongIds.delete(q.id)
    else wrongIds.add(q.id)
  }
  return { ...progress, wrongIds: [...wrongIds] }
}

/** 초 → 시계 글자. 1시간 미만은 "MM:SS"(예: "05:09"), 그 이상은 "H:MM:SS"(예: "1:05:09") */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(whole / 3600)
  const mm = String(Math.floor((whole % 3600) / 60)).padStart(2, '0')
  const ss = String(whole % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}
