import type { StudyItem } from './types'

/** 키 앞에 붙는 이름. 저장 형태가 바뀌면 v 숫자를 올린다 */
export const STORAGE_PREFIX = 'jcg2027:v1:'

/** localStorage에서 실제로 쓰는 기능만 추린 것 (테스트에서 가짜로 바꿔 끼울 수 있다) */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** 학습 기록 */
export interface Progress {
  /** 북마크한 문제 id */
  bookmarks: string[]
  /** 틀린 필기 문제 id */
  wrongIds: string[]
  /** '헷갈림'으로 표시한 카드 id */
  confusedCardIds: string[]
  /** 읽었다고 표시한 개념 id */
  readConceptIds: string[]
  /** 개념 id → 복습 상태. 규칙은 src/lib/roadmap.ts */
  conceptReviews: Record<string, ConceptReview>
  /** 로드맵의 날 번호(1부터, 글자로 적은 키) → 그날 분량을 끝낸 날짜(YYYY-MM-DD, 현지 날짜) */
  roadmapDoneOn: Record<string, string>
}

/** 개념 하나의 복습 상태 */
export interface ConceptReview {
  /** 지금까지 '기억나요'로 넘긴 횟수. 복습 간격(reviewGapsDays)의 몇 번째를 쓸지 정한다 */
  stage: number
  /** 다음에 복습할 날짜(YYYY-MM-DD, 현지 날짜). 복습을 모두 마친 개념은 빈 문자열 */
  dueOn: string
  /** 마지막으로 복습한 날짜(YYYY-MM-DD). 아직 한 번도 복습하지 않았으면 빈 문자열 */
  reviewedOn: string
}

export const EMPTY_PROGRESS: Progress = {
  bookmarks: [],
  wrongIds: [],
  confusedCardIds: [],
  readConceptIds: [],
  conceptReviews: {},
  roadmapDoneOn: {},
}

const KEY_IMPORTED = `${STORAGE_PREFIX}importedItems`
const KEY_PROGRESS = `${STORAGE_PREFIX}progress`

function defaultStore(): KeyValueStore {
  return window.localStorage
}

function readJson<T>(store: KeyValueStore, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    // 저장된 값이 깨졌거나 저장소를 쓸 수 없으면 기본값으로 동작한다
    return fallback
  }
}

function writeJson(store: KeyValueStore, key: string, value: unknown): boolean {
  try {
    store.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // 용량 초과나 사생활 보호 모드에서는 저장에 실패할 수 있다
    return false
  }
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

/** 저장된 값에서 복습 상태 모양인 것만 남긴다 (손상된 값이 섞여도 화면이 멈추지 않게) */
export function reviewMap(value: unknown): Record<string, ConceptReview> {
  if (!isRecord(value)) return {}
  const out: Record<string, ConceptReview> = {}
  for (const [id, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue
    const { stage, dueOn, reviewedOn } = raw
    if (typeof stage !== 'number' || !Number.isInteger(stage) || stage < 0) continue
    if (typeof dueOn !== 'string' || (dueOn !== '' && !DATE_KEY.test(dueOn))) continue
    out[id] = {
      stage,
      dueOn,
      reviewedOn: typeof reviewedOn === 'string' && DATE_KEY.test(reviewedOn) ? reviewedOn : '',
    }
  }
  return out
}

/** 저장된 값에서 '날 번호 → 날짜' 모양인 것만 남긴다 */
export function doneOnMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}
  const out: Record<string, string> = {}
  for (const [day, date] of Object.entries(value)) {
    if (/^[1-9]\d*$/.test(day) && typeof date === 'string' && DATE_KEY.test(date)) out[day] = date
  }
  return out
}

const ITEM_TYPES = ['written', 'code', 'card']

function looksLikeItem(value: unknown): value is StudyItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as { id?: unknown; type?: unknown }
  return typeof item.id === 'string' && ITEM_TYPES.includes(item.type as string)
}

/** 임포트 탭으로 넣은 문제 */
export function loadImportedItems(store: KeyValueStore = defaultStore()): StudyItem[] {
  const value = readJson<unknown>(store, KEY_IMPORTED, [])
  // 저장된 값이 손상돼 문제 모양이 아닌 것이 섞여 있으면 그것만 버린다 (화면이 통째로 멈추지 않게)
  return Array.isArray(value) ? value.filter(looksLikeItem) : []
}

export function saveImportedItems(
  items: StudyItem[],
  store: KeyValueStore = defaultStore(),
): boolean {
  return writeJson(store, KEY_IMPORTED, items)
}

export function clearImportedItems(store: KeyValueStore = defaultStore()): void {
  store.removeItem(KEY_IMPORTED)
}

export function loadProgress(store: KeyValueStore = defaultStore()): Progress {
  const value = readJson<Partial<Progress> | null>(store, KEY_PROGRESS, null)
  return {
    bookmarks: stringList(value?.bookmarks),
    wrongIds: stringList(value?.wrongIds),
    confusedCardIds: stringList(value?.confusedCardIds),
    // 개념 탭이 생기기 전에 저장한 기록에는 이 칸이 없다. 그때는 빈 목록으로 본다
    readConceptIds: stringList(value?.readConceptIds),
    // 로드맵이 생기기 전에 저장한 기록에는 아래 두 칸이 없다. 그때는 빈 기록으로 본다
    conceptReviews: reviewMap(value?.conceptReviews),
    roadmapDoneOn: doneOnMap(value?.roadmapDoneOn),
  }
}

export function saveProgress(progress: Progress, store: KeyValueStore = defaultStore()): boolean {
  return writeJson(store, KEY_PROGRESS, progress)
}

export function clearProgress(store: KeyValueStore = defaultStore()): void {
  store.removeItem(KEY_PROGRESS)
}

/** 목록에 id가 있으면 빼고, 없으면 넣는다 (북마크 켜기/끄기 등에 쓴다) */
export function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((v) => v !== id) : [...list, id]
}
