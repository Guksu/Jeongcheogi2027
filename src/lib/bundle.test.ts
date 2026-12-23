import { describe, expect, it } from 'vitest'

/** src 아래 모든 코드 파일의 글. 키는 이 파일에서 본 상대 경로('../App.tsx', './concepts.ts') */
const raw = import.meta.glob<string>('../**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** 'features/concept' + '../../lib/x' → 'lib/x' */
function join(dir: string, target: string): string {
  const parts = dir === '' ? [] : dir.split('/')
  for (const part of target.split('/')) {
    if (part === '..') parts.pop()
    else if (part !== '.') parts.push(part)
  }
  return parts.join('/')
}

/** src 기준 경로 → 파일 글 */
const sources = new Map(Object.entries(raw).map(([path, text]) => [join('lib', path), text]))

/** 파일에 적힌 불러오기 가운데 처음부터 함께 받는 것. 타입만 불러오는 줄과 import()는 뺀다 */
function staticImports(file: string): string[] {
  const dir = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : ''
  const pattern = /^(?:import|export)\s+(?!type\s)(?:[^'"]*?\sfrom\s+)?['"](\.[^'"]+)['"]/gm
  const found: string[] = []
  for (const match of (sources.get(file) ?? '').matchAll(pattern)) {
    const base = join(dir, match[1])
    if (base.endsWith('.json')) found.push(base)
    else {
      const hit = [`${base}.ts`, `${base}.tsx`].find((path) => sources.has(path))
      if (hit) found.push(hit)
    }
  }
  return found
}

/** entry에서 시작해 처음부터 함께 받는 파일을 모두 모은다 (src 기준 경로) */
function eagerFiles(entry: string): Set<string> {
  const seen = new Set<string>()
  const queue = [entry]
  while (queue.length > 0) {
    const file = queue.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    queue.push(...staticImports(file))
  }
  return seen
}

describe('첫 화면 묶음', () => {
  const eager = eagerFiles('main.tsx')

  it('첫 화면에 필요한 것은 처음부터 받는다', () => {
    expect(eager).toContain('App.tsx')
    expect(eager).toContain('features/concept/ConceptTab.tsx')
    expect(eager).toContain('data/concepts.json')
    expect(eager).toContain('data/written_questions.json')
  })

  it('카드·코드 문제 데이터와 다른 탭은 처음부터 받지 않는다', () => {
    const late = [
      'data/practical_cards.json',
      'data/practical_code.json',
      'lib/builtinItems.ts',
      'hooks/useStudyItems.ts',
      'features/concept/ConceptReadScreen.tsx',
      'features/written/WrittenTab.tsx',
      'features/code/CodeTab.tsx',
      'features/card/CardTab.tsx',
      'features/import/ImportTab.tsx',
    ]
    expect(late.filter((file) => eager.has(file))).toEqual([])
  })
})
