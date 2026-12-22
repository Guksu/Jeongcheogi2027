/**
 * 개념 글에 쓰는 작은 꾸밈. 두 가지 태그만 알아본다: <b>굵게</b>, <code>코드</code>.
 * 그 밖의 꺾쇠(a < b, #include <stdio.h>, <i> 등)는 모두 글자 그대로 둔다.
 * 화면은 이 결과를 React 요소로 그린다(dangerouslySetInnerHTML을 쓰지 않는다).
 */

/** 글자 그대로인 조각이거나, 태그 하나로 감싼 조각 */
export type RichNode = string | { tag: 'b' | 'code'; text: string }

/** 꾸밈 태그 하나 (여는 것이든 닫는 것이든) */
const ANY_TAG = /<\/?(?:b|code)>/

/** 여는 태그부터 같은 이름의 첫 닫는 태그까지 */
const TAG_PAIR = /<(b|code)>([\s\S]*?)<\/\1>/g

/** 바르게 쓴 태그: 짝이 맞고, 비어 있지 않고, 안에 다른 꾸밈 태그가 없다 */
const CLEAN_PAIR = /<(b|code)>(?:(?!<\/?(?:b|code)>)[\s\S])+<\/\1>/g

/**
 * 글을 조각으로 나눈다.
 * - "<b>결합도</b>는 약할수록 좋아요" → [{ tag: 'b', text: '결합도' }, '는 약할수록 좋아요']
 * - 태그는 겹쳐 쓰지 않는다. 여는 태그 뒤에 같은 이름의 닫는 태그가 나오기 전까지가 한 조각이고, 그 안의 글자는 모두 그대로 둔다
 *   (<code> 안의 <b>도 글자다).
 * - 짝이 없는 여는 태그나 닫는 태그는 글자 그대로 남긴다. 빈 태그(<b></b>)는 조각을 만들지 않는다.
 * - 이어지는 글자 조각은 하나로 합친다. 빈 문자열이면 빈 배열.
 */
export function parseRich(text: string): RichNode[] {
  const nodes: RichNode[] = []
  let plain = ''
  let end = 0
  for (const match of text.matchAll(TAG_PAIR)) {
    plain += text.slice(end, match.index)
    end = match.index + match[0].length
    // 빈 태그는 건너뛰어, 앞뒤 글자가 한 조각으로 이어지게 한다
    if (match[2] === '') continue
    if (plain !== '') nodes.push(plain)
    plain = ''
    nodes.push({ tag: match[1] === 'b' ? 'b' : 'code', text: match[2] })
  }
  plain += text.slice(end)
  if (plain !== '') nodes.push(plain)
  return nodes
}

/** 꾸밈 태그를 걷어 낸 글자만 돌려준다(화면 읽기 이름이나 길이를 셀 때). parseRich 결과의 글자를 이은 것과 같다 */
export function stripRich(text: string): string {
  return parseRich(text)
    .map((node) => (typeof node === 'string' ? node : node.text))
    .join('')
}

/** 꾸밈 태그가 하나라도 있는가. 짝이 맞는지는 보지 않는다(태그를 쓰지 않기로 한 칸을 점검할 때) */
export function hasRichTag(text: string): boolean {
  return ANY_TAG.test(text)
}

/**
 * 꾸밈 태그가 잘못 쓰였는가. 짝이 없는 <b>·</b>·<code>·</code>가 남거나, 빈 태그이거나, 태그 안에 다른 꾸밈 태그가 들어 있으면 true.
 * 그 밖의 꺾쇠는 문제 삼지 않는다.
 */
export function hasBrokenTags(text: string): boolean {
  // 빈칸으로 바꿔, 앞뒤 글자가 붙어 없던 태그가 생기지 않게 한다
  return hasRichTag(text.replace(CLEAN_PAIR, ' '))
}
