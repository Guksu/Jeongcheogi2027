import { itemsOfType, mergeItems, type MergeMode } from './questionBank'
import { doneOnMap, reviewMap, type Progress } from './storage'
import type { ExamConfig, ItemType, StudyItem } from './types'
import { validateItems, validateJsonText, type ValidationError } from './validate'

/**
 * 문제 추가(임포트), 내려받기, 백업·복원의 규칙.
 * 화면과 분리된 순수 함수만 둔다. 모든 함수는 받은 값을 바꾸지 않고 새 값을 돌려준다.
 * 파일을 읽거나 내려받게 하는 일, localStorage에 쓰는 일은 화면과 훅이 맡는다.
 *
 * 말뜻
 * - 기본 문제: 앱에 들어 있는 문제 (questionBank.builtinItems)
 * - 추가한 문제: 사용자가 이 탭으로 넣어 localStorage에 있는 문제 (useStudyItems().importedItems)
 * - 같은 id면 추가한 문제가 기본 문제를 가린다 (questionBank.combineItems).
 */

function idSet(items: StudyItem[]): Set<string> {
  return new Set(items.map((item) => item.id))
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 문자열만 남기고 겹치는 값은 첫 번째 것만 남긴다. 배열이 아니면 빈 목록 */
function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((v): v is string => typeof v === 'string'))]
}

/** 문제와 백업의 정해진 필드는 모두 이 깊이 안에 있다 */
const MAX_JSON_DEPTH = 20

/** depth보다 깊은 값을 잘라 낸 복사본 */
function cutDeep(value: unknown, depth: number): unknown {
  if (typeof value !== 'object' || value === null) return value
  if (depth === 0) return undefined
  if (Array.isArray(value)) return value.map((v) => cutDeep(v, depth - 1))
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cutDeep(v, depth - 1)]))
}

/** 들여쓰기 2칸, 끝에 줄바꿈 하나인 JSON 글 */
function toJsonText(value: unknown): string {
  try {
    return `${JSON.stringify(value, null, 2)}\n`
  } catch {
    // 검증은 모르는 필드를 그냥 두므로, 그 안이 수천 겹이면 stringify가 예외를 던진다
    return `${JSON.stringify(cutDeep(value, MAX_JSON_DEPTH), null, 2)}\n`
  }
}

/** 붙여 넣은 글을 검사한 결과. 아직 저장하기 전이다 */
export interface ImportPreview {
  /** 검증을 통과한 문제. 붙여 넣은 순서대로 */
  valid: StudyItem[]
  /** 검증에서 걸린 내용 (validate.ts가 돌려준 그대로) */
  errors: ValidationError[]
  /**
   * valid의 id를 셋으로 나눈 것. 모든 valid 항목은 셋 가운데 정확히 하나에 들어간다.
   * - newIds: 추가한 문제에도 기본 문제에도 없는 id
   * - duplicateIds: 추가한 문제에 이미 있는 id (기본 문제에도 있더라도 여기에 넣는다)
   * - builtinConflictIds: 추가한 문제에는 없고 기본 문제에만 있는 id
   */
  newIds: string[]
  duplicateIds: string[]
  builtinConflictIds: string[]
  /** valid를 종류별로 센 수 */
  countByType: Record<ItemType, number>
}

/**
 * 붙여 넣은 JSON 글을 validateJsonText로 검사하고, 통과한 문제를 지금 있는 문제와 견준다.
 * 글이 비었거나 공백뿐이어도 예외를 던지지 않는다(validateJsonText의 오류가 errors에 담긴다).
 */
export function previewImport(
  text: string,
  importedItems: StudyItem[],
  builtin: StudyItem[],
  config: ExamConfig,
): ImportPreview {
  const { items: valid, errors } = validateJsonText(text, config)
  const importedIds = idSet(importedItems)
  const builtinIds = idSet(builtin)
  const ids = valid.map((item) => item.id)
  return {
    valid,
    errors,
    newIds: ids.filter((id) => !importedIds.has(id) && !builtinIds.has(id)),
    duplicateIds: ids.filter((id) => importedIds.has(id)),
    builtinConflictIds: ids.filter((id) => !importedIds.has(id) && builtinIds.has(id)),
    countByType: countByType(valid),
  }
}

/** 문제 추가를 적용한 결과 */
export interface ImportOutcome {
  /** 새로 저장할 '추가한 문제' 전체 */
  importedItems: StudyItem[]
  /** 새로 들어간 id (ImportPreview의 newIds에 해당) */
  added: string[]
  /** 기존 것을 바꾼 id (추가한 문제를 덮어쓴 것 + 기본 문제를 가리게 된 것) */
  updated: string[]
  /** 건너뛴 id */
  skipped: string[]
}

/**
 * 검증을 통과한 문제(valid)를 추가한 문제에 합친다.
 * - 새 id는 mode와 상관없이 뒤에 붙인다.
 * - 'overwrite': 추가한 문제에 이미 있는 id는 그 자리에서 새 것으로 바꾼다.
 *   기본 문제에만 있는 id는 추가한 문제 뒤에 붙인다(그래서 기본 문제를 가린다). 둘 다 updated에 넣는다.
 * - 'skip': 추가한 문제에 이미 있는 id와 기본 문제에만 있는 id를 모두 건너뛴다(skipped).
 * - 기존 '추가한 문제'의 순서는 유지한다.
 * - 달라질 것이 없으면(added와 updated가 모두 비면) importedItems는 받은 배열을 같은 참조로 돌려준다.
 * - valid 안에 같은 id가 두 번 나오는 일은 검증에서 걸러지므로 따로 다루지 않아도 되지만,
 *   그런 입력이 와도 결과에 같은 id가 두 번 들어가면 안 된다(뒤의 것이 이긴다).
 */
export function applyImport(
  importedItems: StudyItem[],
  valid: StudyItem[],
  builtin: StudyItem[],
  mode: MergeMode,
): ImportOutcome {
  // 같은 id가 두 번 오면 처음 자리에 뒤의 것을 둔다
  const incoming = [...new Map(valid.map((item) => [item.id, item])).values()]
  const existingIds = idSet([...importedItems, ...builtin])
  const isNew = (item: StudyItem) => !existingIds.has(item.id)

  const added = incoming.filter(isNew).map((item) => item.id)
  const existing = incoming.filter((item) => !isNew(item)).map((item) => item.id)
  const toMerge = mode === 'overwrite' ? incoming : incoming.filter(isNew)
  return {
    importedItems:
      toMerge.length === 0 ? importedItems : mergeItems(importedItems, toMerge, mode).merged,
    added,
    updated: mode === 'overwrite' ? existing : [],
    skipped: mode === 'overwrite' ? [] : existing,
  }
}

/** 종류별 개수. 없는 종류는 0 */
export function countByType(items: StudyItem[]): Record<ItemType, number> {
  return {
    written: itemsOfType(items, 'written').length,
    code: itemsOfType(items, 'code').length,
    card: itemsOfType(items, 'card').length,
  }
}

/**
 * 추가한 문제에서 ids에 있는 것을 뺀다. 순서는 유지한다.
 * 빠지는 것이 없으면 받은 배열을 같은 참조로 돌려준다.
 */
export function removeImportedItems(importedItems: StudyItem[], ids: string[]): StudyItem[] {
  const removing = new Set(ids)
  const left = importedItems.filter((item) => !removing.has(item.id))
  return left.length === importedItems.length ? importedItems : left
}

/**
 * 학습 기록에서 지금 없는 문제의 id를 지운다 (문제를 지운 뒤 그 문제의 기록도 함께 지우려고 쓴다).
 * items는 지운 뒤에 남은 전체 문제(기본 + 추가)다. 문제 id를 담은 세 목록은 items에 있는 id만 남기고 순서는 유지한다.
 * readConceptIds·conceptReviews(개념 id)와 roadmapDoneOn(날 번호)은 문제의 기록이 아니라서 건드리지 않는다.
 * 달라질 것이 없으면 받은 progress를 같은 참조로 돌려준다.
 */
export function pruneProgress(progress: Progress, items: StudyItem[]): Progress {
  const known = idSet(items)
  const keepKnown = (ids: string[]) => ids.filter((id) => known.has(id))
  const pruned: Progress = {
    bookmarks: keepKnown(progress.bookmarks),
    wrongIds: keepKnown(progress.wrongIds),
    confusedCardIds: keepKnown(progress.confusedCardIds),
    readConceptIds: progress.readConceptIds,
    conceptReviews: progress.conceptReviews,
    roadmapDoneOn: progress.roadmapDoneOn,
  }
  const unchanged =
    pruned.bookmarks.length === progress.bookmarks.length &&
    pruned.wrongIds.length === progress.wrongIds.length &&
    pruned.confusedCardIds.length === progress.confusedCardIds.length
  return unchanged ? progress : pruned
}

/**
 * 문제 배열을 내려받을 JSON 글로 만든다. 들여쓰기 2칸, 끝에 줄바꿈 하나.
 * 이 글을 그대로 다시 붙여 넣으면 같은 문제가 검증을 통과해야 한다.
 */
export function serializeItems(items: StudyItem[]): string {
  return toJsonText(items)
}

export const BACKUP_FORMAT = 'jcg2027-backup'
export const BACKUP_VERSION = 1

/** 백업 파일의 내용: 추가한 문제 전체와 학습 기록 */
export interface Backup {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  /** 만든 시각 (ISO 8601) */
  exportedAt: string
  importedItems: StudyItem[]
  progress: Progress
}

/** 백업 내용을 만든다. exportedAt은 now.toISOString() */
export function buildBackup(importedItems: StudyItem[], progress: Progress, now: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    // 잘못된 날짜면 toISOString이 예외를 던지므로 빈 문자열로 둔다
    exportedAt: Number.isNaN(now.getTime()) ? '' : now.toISOString(),
    importedItems,
    progress,
  }
}

/** 백업을 내려받을 JSON 글로 만든다. 들여쓰기 2칸, 끝에 줄바꿈 하나 */
export function serializeBackup(backup: Backup): string {
  return toJsonText(backup)
}

export type BackupParseResult =
  | {
      ok: true
      backup: Backup
      /** 백업 안의 문제 가운데 검증에서 걸려 뺀 것 (없으면 빈 배열) */
      droppedItems: ValidationError[]
    }
  | {
      ok: false
      /** 사용자에게 보여 줄 쉬운 한국어 문장 */
      message: string
    }

function fail(message: string): BackupParseResult {
  return { ok: false, message }
}

/**
 * 백업 파일의 글을 읽는다. 예외를 던지지 않는다.
 * ok: false가 되는 경우 (각각 다른 문장으로 알려 준다)
 * - JSON 문법이 틀림
 * - 객체가 아니거나 format이 BACKUP_FORMAT이 아님 (문제 배열을 넣은 경우에는
 *   "백업 파일이 아니라 문제 목록입니다. 위의 문제 추가에 붙여 넣으세요."처럼 갈 곳을 알려 준다)
 * - version이 숫자가 아니거나 BACKUP_VERSION보다 큼 (더 새 앱에서 만든 백업)
 * - importedItems가 배열이 아님
 * ok: true일 때
 * - importedItems는 validateItems로 검사해 통과한 것만 backup.importedItems에 담고, 걸린 내용은 droppedItems에 담는다.
 * - progress의 id 목록은 문자열만 남기고 겹치는 값은 하나로 줄인다(첫 번째 것을 남김). 목록이 없거나 배열이 아니면 빈 목록.
 *   conceptReviews와 roadmapDoneOn은 모양이 맞는 값만 남긴다(storage의 reviewMap, doneOnMap). 없으면 빈 객체.
 *   progress 자체가 없어도 실패가 아니라 빈 기록으로 본다.
 * - exportedAt이 문자열이 아니면 빈 문자열로 둔다.
 * - backup에는 위에 정의한 필드만 담는다(파일에 다른 필드가 있어도 옮기지 않는다).
 */
export function parseBackup(text: string, config: ExamConfig): BackupParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return fail(
      '파일 내용이 비었거나 깨져서 읽을 수 없습니다. 이 앱에서 내려받은 백업 파일을 고치지 말고 그대로 넣으세요.',
    )
  }

  if (Array.isArray(parsed)) {
    return fail('백업 파일이 아니라 문제 목록입니다. 위의 문제 추가에 붙여 넣으세요.')
  }
  if (!isObject(parsed) || parsed.format !== BACKUP_FORMAT) {
    return fail('이 앱의 백업 파일이 아닙니다. 이 앱에서 내려받은 백업 파일을 골라 넣으세요.')
  }
  if (typeof parsed.version !== 'number') {
    return fail('백업 파일의 버전을 알 수 없습니다. 백업을 다시 내려받아 그 파일을 넣으세요.')
  }
  if (parsed.version > BACKUP_VERSION) {
    return fail('더 새로운 앱에서 만든 백업 파일입니다. 이 앱을 최신으로 바꾼 뒤 다시 넣으세요.')
  }
  if (!Array.isArray(parsed.importedItems)) {
    return fail('백업 파일에 문제 목록이 없습니다. 백업을 다시 내려받아 그 파일을 넣으세요.')
  }

  const { items, errors } = validateItems(parsed.importedItems, config)
  const progress = isObject(parsed.progress) ? parsed.progress : {}
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
      importedItems: items,
      progress: {
        bookmarks: uniqueStrings(progress.bookmarks),
        wrongIds: uniqueStrings(progress.wrongIds),
        confusedCardIds: uniqueStrings(progress.confusedCardIds),
        // 개념 탭이 생기기 전의 백업에는 이 칸이 없다. 그때는 빈 목록이 된다
        readConceptIds: uniqueStrings(progress.readConceptIds),
        // 로드맵이 생기기 전의 백업에는 아래 두 칸이 없다. 그때는 빈 기록이 된다
        conceptReviews: reviewMap(progress.conceptReviews),
        roadmapDoneOn: doneOnMap(progress.roadmapDoneOn),
      },
    },
    droppedItems: errors,
  }
}

/**
 * 내려받을 파일 이름. 날짜는 now의 '현지' 날짜를 쓴다.
 * - 'items'  → jcg2027-items-20261222.json
 * - 'backup' → jcg2027-backup-20261222.json
 */
export function exportFileName(kind: 'items' | 'backup', now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `jcg2027-${kind}-${now.getFullYear()}${month}${day}.json`
}
