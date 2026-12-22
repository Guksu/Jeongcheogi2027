import type { Concept, ConceptStep } from './types'

/**
 * 개념 글 한 단계가 좁은 화면(375×812)에서 차지하는 높이를 어림한다.
 * "한 단계는 한 화면에 들어간다"는 규칙을 테스트로 지키려고 둔 것이라 화면에서는 쓰지 않는다.
 *
 * 2026-12-22에 실제 화면에서 단계 892개를 재어 맞췄다(724개가 2px 안이고, 가장 크게 틀려도 한 줄 남짓이다).
 * 글자 크기·줄 높이·여백은 StepPage·StepItems·StepNote·StepCode와 글꼴(Pretendard)의 값을 옮긴 것이다.
 * 그쪽을 바꾸면 여기도 함께 고친다.
 */

/** 카드 안쪽 글의 폭 (화면 375 - 좌우 여백 - 카드 안쪽 여백) */
const TEXT_WIDTH = 303
/** 번호 목록에서 번호 동그라미와 간격이 차지하는 폭 */
const NUMBER_WIDTH = 40
/** 읽기 화면 머리의 개념 제목이 쓰는 폭과 글자 크기. 폭은 실제로 두 줄이 된 제목에 맞춰 조금 좁게 잡았다 */
const HEADER_WIDTH = 330
const HEADER_FONT = 26

/** 단계 카드를 뺀 나머지(머리, 진행 막대, 아래 버튼 줄)를 빼고 남는 높이 */
const ROOM_FIRST = 497
const ROOM_REST = 556
/** 개념 제목이 두 줄이면 줄어드는 높이 */
const TWO_LINE_TITLE = 35

/** 글자 폭 (글자 크기에 대한 비율) */
const WIDTH = {
  hangul: 0.86,
  space: 0.25,
  digit: 0.58,
  lower: 0.51,
  lowerBold: 0.53,
  upper: 0.64,
  upperBold: 0.66,
  mark: 0.25,
  paren: 0.34,
  wide: 0.91,
  /** 글 속 코드: 고정폭이고 글자 크기가 0.92배다 */
  mono: 0.92 * 0.6,
}
/** 글 속 코드 조각의 좌우 여백 */
const CODE_PAD = 8

function charWidth(ch: string, font: number, bold: boolean): number {
  const code = ch.codePointAt(0) ?? 0
  const isHangul =
    (code >= 0x1100 && code <= 0x11ff) ||
    (code >= 0x3130 && code <= 0x318f) ||
    (code >= 0xac00 && code <= 0xd7a3)
  if (ch === ' ') return WIDTH.space * font
  if (isHangul) return WIDTH.hangul * font
  if (ch >= 'A' && ch <= 'Z') return (bold ? WIDTH.upperBold : WIDTH.upper) * font
  if (ch >= 'a' && ch <= 'z') return (bold ? WIDTH.lowerBold : WIDTH.lower) * font
  if (ch >= '0' && ch <= '9') return WIDTH.digit * font
  if (".,:;'\"!|[]{}`".includes(ch)) return WIDTH.mark * font
  if (ch === '(' || ch === ')') return WIDTH.paren * font
  if (code > 0x2000) return WIDTH.wide * font
  return WIDTH.digit * font
}

const RICH = /<code>(.*?)<\/code>|<b>(.*?)<\/b>/gs

/** 한 줄 글을 띄어쓰기로 끊은 낱말의 폭. 낱말 중간에서는 줄이 바뀌지 않는다(word-break: keep-all) */
function wordWidths(line: string, font: number, bold: boolean): number[] {
  const segments: { text: string; kind: 'plain' | 'bold' | 'code' }[] = []
  let at = 0
  for (const match of line.matchAll(RICH)) {
    segments.push({ text: line.slice(at, match.index), kind: 'plain' })
    if (match[1] !== undefined) segments.push({ text: match[1], kind: 'code' })
    else segments.push({ text: match[2] ?? '', kind: 'bold' })
    at = match.index + match[0].length
  }
  segments.push({ text: line.slice(at), kind: 'plain' })

  const widths: number[] = []
  let current = 0
  let started = false
  for (const { text, kind } of segments) {
    text.split(' ').forEach((part, i) => {
      if (i > 0) {
        if (started) widths.push(current)
        current = 0
        started = false
      }
      if (part === '') return
      current +=
        kind === 'code'
          ? [...part].length * font * WIDTH.mono
          : [...part].reduce((sum, ch) => sum + charWidth(ch, font, bold || kind === 'bold'), 0)
      started = true
    })
    if (kind === 'code' && text !== '') current += CODE_PAD
  }
  if (started) widths.push(current)
  return widths
}

/** 글이 주어진 폭에서 몇 줄이 되는지 */
export function lineCount(text: string, font: number, width: number, bold = false): number {
  const space = WIDTH.space * font
  let lines = 0
  for (const line of text.split('\n')) {
    let used = 0
    let count = 1
    for (let word of wordWidths(line, font, bold)) {
      if (used > 0 && used + space + word > width) {
        count += 1
        used = 0
      }
      while (word > width) {
        count += 1
        word -= width
      }
      used += (used > 0 ? space : 0) + word
    }
    lines += count
  }
  return lines
}

/** 단계 카드의 높이 (px) */
export function stepHeight(step: ConceptStep): number {
  // 카드 안쪽 여백 40 + 꼬리표 19.5 + 간격 8 + 제목(22px, 줄 높이 31) + 간격 12
  const head = 40 + 19.5 + 8 + 31 * lineCount(step.title, 22, TEXT_WIDTH, true) + 12

  const sections: number[] = []
  if (step.body.length > 0) {
    const lines = step.body.reduce((sum, text) => sum + lineCount(text, 19, TEXT_WIDTH), 0)
    sections.push(lines * 31 + 12 * (step.body.length - 1))
  }
  if (step.items) {
    const width = step.ordered ? TEXT_WIDTH - NUMBER_WIDTH : TEXT_WIDTH
    const height = step.items.reduce(
      (sum, { term, meaning }) =>
        sum + lineCount(term, 17, width, true) * 25.5 + 2 + lineCount(meaning, 17, width) * 27,
      0,
    )
    sections.push(height + 16 * (step.items.length - 1))
  }
  if (step.code !== undefined) sections.push(33.5 + 22.5 * step.code.split('\n').length)
  if (step.note) sections.push(32 + 19.5 + 4 + lineCount(step.note.text, 15, TEXT_WIDTH - 32) * 22.5)

  const gaps = 24 * Math.max(0, sections.length - 1)
  return Math.round(head + sections.reduce((sum, h) => sum + h, 0) + gaps)
}

/** 그 단계가 스크롤 없이 쓸 수 있는 높이 (px). 첫 단계는 한 줄 요약이 함께 보여 더 작다 */
export function stepRoom(concept: Concept, index: number): number {
  const room = index === 0 ? ROOM_FIRST : ROOM_REST
  const titleLines = lineCount(concept.title, HEADER_FONT, HEADER_WIDTH, true)
  return titleLines > 1 ? room - TWO_LINE_TITLE : room
}
