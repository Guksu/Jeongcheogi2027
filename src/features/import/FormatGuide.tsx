import { useState } from 'react'
import { OptionGroup } from '../../components/OptionGroup'
import { examConfig } from '../../lib/examConfig'
import { serializeItems } from '../../lib/importExport'
import { builtinItems } from '../../lib/questionBank'
import type { ItemType } from '../../lib/types'
import { ExampleBlock } from './ExampleBlock'
import { ITEM_TYPES, TYPE_LABEL } from './describe'

type Field = [name: string, description: string]

const COMMON_FIELDS: Field[] = [
  ['id', '문제마다 다른 이름표입니다. 다른 문제와 겹치면 안 됩니다.'],
  ['type', '"written"(필기), "code"(코드), "card"(카드) 가운데 하나입니다.'],
  ['sourceType', '실제 기출은 "past", 예상 문제는 "expected"입니다.'],
  ['examYear', '기출의 회차입니다. 예상 문제는 null로 둡니다.'],
  ['subject', '과목 id입니다. 쓸 수 있는 값은 아래에 있습니다.'],
  ['topic', '세부 주제입니다.'],
  ['deletedIn2027', '2027 개편에서 빠진 내용이면 true, 아니면 false입니다.'],
]

const TYPE_FIELDS: Record<ItemType, Field[]> = {
  written: [
    ['question', '문제 글입니다.'],
    ['code', '(선택) 문제에 딸린 코드·SQL·표입니다. 한 줄씩 배열로 적습니다.'],
    ['codeLabel', '(선택) 코드 상자 위에 붙는 이름입니다. 예: "C", "SQL"'],
    ['choices', '선지 4개입니다. 오답 선지에는 틀린 이유(why)를 적습니다.'],
    ['answer', '정답 번호입니다. 1부터 4까지 숫자로 적습니다.'],
    ['explanation', '해설입니다.'],
  ],
  code: [
    ['language', '"C", "Java", "Python" 가운데 하나입니다.'],
    ['prompt', '문제 글입니다.'],
    ['code', '코드를 한 줄씩 나눠 담은 목록입니다.'],
    ['expectedOutput', '코드가 출력하는 값입니다.'],
    ['explanation', '해설입니다.'],
    [
      'steps',
      '실행 순서입니다. 단계마다 줄 번호(line), 그때의 변수 값(variables), 설명(note)을 적습니다.',
    ],
  ],
  card: [
    ['cardKind', '이론은 "theory", SQL은 "sql"입니다.'],
    ['question', '문제 글입니다.'],
    ['answer', '정답입니다.'],
    ['keywords', '핵심 낱말 목록입니다. 1개 이상 적습니다.'],
    ['chosungHint', '초성 힌트입니다.'],
    ['analogy', '쉬운 비유입니다.'],
  ],
}

const INLINE_CODE = 'rounded-md bg-fill box-decoration-clone px-1.5 py-0.5 font-mono text-[0.9em]'

const TYPE_OPTIONS = ITEM_TYPES.map((type) => ({ value: type, label: TYPE_LABEL[type] }))

function FieldList({ fields }: { fields: Field[] }) {
  return (
    <dl className="mt-3 grid gap-3">
      {fields.map(([name, description]) => (
        <div key={name} className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="font-mono text-sub font-semibold">{name}</dt>
          <dd className="max-w-[44rem] text-sub text-ink-sub">{description}</dd>
        </div>
      ))}
    </dl>
  )
}

/** 붙여 넣을 JSON의 형식 안내. 예시는 기본 문제에서 종류별 첫 문제를 가져온다 */
export function FormatGuide({ id }: { id: string }) {
  const [type, setType] = useState<ItemType>('written')
  const example = builtinItems.find((item) => item.type === type)

  return (
    <div id={id} className="mt-6 border-t border-line pt-6">
      <p className="max-w-[44rem]">
        문제 하나를 {'{ }'} 안에 적고, 문제가 하나뿐이어도 전체를 {'[ ]'}로 감쌉니다. 다른 도구로
        문제를 옮길 때는 아래 예시를 함께 보여 주면 형식을 맞추기 쉽습니다.
      </p>

      <h4 className="mt-8 font-bold">실제 기출을 넣을 때</h4>
      <p className="mt-2 max-w-[44rem]">
        <code className={INLINE_CODE}>sourceType</code>을 <code className={INLINE_CODE}>"past"</code>로
        바꾸고 <code className={INLINE_CODE}>examYear</code>에 회차를 적어야 합니다. 2024년 1회라면{' '}
        <code className={INLINE_CODE}>{'{ "year": 2024, "round": 1 }'}</code>입니다.
      </p>

      <h4 className="mt-8 font-bold">모든 문제에 적는 필드</h4>
      <FieldList fields={COMMON_FIELDS} />

      <h4 className="mt-8 font-bold">subject에 쓸 수 있는 과목 id</h4>
      <FieldList fields={examConfig.written.subjects.map((s): Field => [s.id, s.name])} />

      <h4 className="mt-8 font-bold">종류별 필드와 예시</h4>
      <div className="mt-3">
        <OptionGroup label="종류" options={TYPE_OPTIONS} value={type} onChange={setType} />
      </div>
      <FieldList fields={TYPE_FIELDS[type]} />
      {example && (
        <ExampleBlock
          key={type}
          label={`${TYPE_LABEL[type]} 예시`}
          text={serializeItems([example])}
        />
      )}
    </div>
  )
}
