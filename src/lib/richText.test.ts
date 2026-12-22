import { describe, expect, it } from 'vitest'
import { hasBrokenTags, hasRichTag, parseRich, stripRich, type RichNode } from './richText'

const b = (text: string): RichNode => ({ tag: 'b', text })
const code = (text: string): RichNode => ({ tag: 'code', text })

/** [이름, 글, 나눈 조각, 잘못 쓰인 태그가 있는가] */
const CASES: [string, string, RichNode[], boolean][] = [
  ['빈 문자열', '', [], false],
  ['태그 없는 글', '그냥 글', ['그냥 글'], false],
  ['<b>', '<b>결합도</b>는 약할수록 좋아요', [b('결합도'), '는 약할수록 좋아요'], false],
  ['<code>', '값은 <code>x = 1</code>', ['값은 ', code('x = 1')], false],
  [
    '여러 개',
    '<b>가</b>와 <code>나</code><b>다</b>!',
    [b('가'), '와 ', code('나'), b('다'), '!'],
    false,
  ],
  ['줄바꿈이 든 태그', '<b>가\n나</b>', [b('가\n나')], false],
  ['부등호', 'a < b 이고 b > c', ['a < b 이고 b > c'], false],
  ['다른 꺾쇠', '#include <stdio.h> <i>글</i>', ['#include <stdio.h> <i>글</i>'], false],
  ['대문자나 속성이 붙은 태그', '<B>가</B><b class="x">', ['<B>가</B><b class="x">'], false],
  ['<code> 안의 다른 꺾쇠', '<code>List<String></code>', [code('List<String>')], false],
  ['<code> 안의 <b> 글자', '<code><b>글</b></code>', [code('<b>글</b>')], true],
  ['같은 태그를 겹침', '<b>가<b>나</b>다</b>', [b('가<b>나'), '다</b>'], true],
  ['어긋나게 겹침', '<b>가<code>나</b>다</code>', [b('가<code>나'), '다</code>'], true],
  ['짝 없는 여는 태그', '앞 <b>뒤', ['앞 <b>뒤'], true],
  ['짝 없는 닫는 태그', '앞</code> 뒤', ['앞</code> 뒤'], true],
  ['이름이 다른 짝', '<b>가</code>', ['<b>가</code>'], true],
  ['짝 없는 태그 뒤의 바른 태그', '<b>가 <code>나</code>', ['<b>가 ', code('나')], true],
  ['빈 태그만', '<b></b>', [], true],
  ['빈 태그 앞뒤의 글자는 합친다', '가<b></b>나<code></code>다', ['가나다'], true],
  ['바른 태그를 빼면 태그처럼 이어지는 글', '<<b>가</b>b>', ['<', b('가'), 'b>'], false],
]

describe.each(CASES)('%s', (_name, text, nodes, broken) => {
  it('조각으로 나눈다', () => {
    expect(parseRich(text)).toEqual(nodes)
  })

  it('stripRich는 조각의 글자를 이은 것과 같다', () => {
    expect(stripRich(text)).toBe(nodes.map((n) => (typeof n === 'string' ? n : n.text)).join(''))
  })

  it('잘못 쓰인 태그를 가린다', () => {
    expect(hasBrokenTags(text)).toBe(broken)
  })
})

describe('hasRichTag', () => {
  it('짝이 맞든 아니든 꾸밈 태그가 있으면 true다', () => {
    for (const text of ['<b>가</b>', '가<b>', '</b>', '<code>', '</code>']) {
      expect(hasRichTag(text)).toBe(true)
    }
  })

  it('다른 꺾쇠는 꾸밈 태그가 아니다', () => {
    for (const text of ['', 'a < b', '<stdio.h>', '<i>', '<body>']) {
      expect(hasRichTag(text)).toBe(false)
    }
  })
})
