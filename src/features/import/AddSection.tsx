import { useId, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../../components/Button'
import { Surface } from '../../components/Surface'
import { useStudyItems } from '../../hooks/useStudyItems'
import { examConfig } from '../../lib/examConfig'
import { applyImport, previewImport } from '../../lib/importExport'
import type { ImportOutcome } from '../../lib/importExport'
import { builtinItems } from '../../lib/questionBank'
import type { MergeMode } from '../../lib/questionBank'
import { DisclosureButton } from '../../components/DisclosureButton'
import { ActionStatus } from './ActionStatus'
import { FileButton } from './FileButton'
import { FormatGuide } from './FormatGuide'
import { PreviewActions, PreviewSummary } from './ImportPreviewView'
import { useLatestNotice } from './latestNotice'

/** JSON을 붙여 넣어 검사하고 추가하는 구역 */
export function AddSection({ onAdded }: { onAdded: () => void }) {
  const { importedItems, saveFailed, updateImportedItems } = useStudyItems()
  const textId = useId()
  const guideId = useId()
  const statusRef = useRef<HTMLDivElement>(null)

  const { isLatest, markLatest } = useLatestNotice()
  const [guideOpen, setGuideOpen] = useState(false)
  const [text, setText] = useState('')
  /** 검사한 글. 글을 고치면 null이 되어 이전 결과로 추가할 수 없다 */
  const [checkedText, setCheckedText] = useState<string | null>(null)
  const [mode, setMode] = useState<MergeMode>('skip')
  const [message, setMessage] = useState<ReactNode>(null)
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null)

  // 검사한 뒤 추가한 문제를 지우거나 복원해도 견준 결과가 맞도록 그때그때 다시 계산한다
  const preview = useMemo(
    () =>
      checkedText === null
        ? null
        : previewImport(checkedText, importedItems, builtinItems, examConfig),
    [checkedText, importedItems],
  )
  const plan = useMemo(
    () => preview && applyImport(importedItems, preview.valid, builtinItems, mode),
    [preview, importedItems, mode],
  )

  function changeText(next: string, nextMessage: ReactNode = null) {
    setText(next)
    setCheckedText(null)
    setMode('skip')
    setMessage(nextMessage)
    setOutcome(null)
  }

  function check() {
    markLatest()
    setOutcome(null)
    if (text.trim() === '') {
      setMessage('붙여 넣은 내용이 없습니다. 위 칸에 JSON을 붙여 넣거나 파일을 불러오세요.')
      return
    }
    setMessage(null)
    setCheckedText(text)
  }

  function add() {
    if (!preview) return
    const applied: { outcome?: ImportOutcome } = {}
    updateImportedItems((current) => {
      applied.outcome = applyImport(current, preview.valid, builtinItems, mode)
      return applied.outcome.importedItems
    })
    // 추가 버튼이 사라지므로 결과 알림으로 포커스를 옮긴다
    flushSync(() => {
      markLatest()
      changeText('')
      setOutcome(applied.outcome ?? null)
      onAdded()
    })
    statusRef.current?.focus()
  }

  const result: ReactNode =
    isLatest && outcome ? (
      <p className="font-semibold">
        새로 추가 {outcome.added.length}개, 바꿈 {outcome.updated.length}개, 건너뜀{' '}
        {outcome.skipped.length}개
      </p>
    ) : isLatest && message ? (
      <p>{message}</p>
    ) : (
      preview && <PreviewSummary preview={preview} />
    )

  return (
    <section>
      <Surface>
        <h2 className="text-2xl font-bold">문제 추가</h2>
        <p className="mt-1 text-ink-sub">
          JSON으로 만든 문제를 붙여 넣고 검사한 뒤 추가합니다. 추가한 문제는 다른 탭에 바로 나옵니다.
        </p>

        <div className="mt-4">
          <DisclosureButton
            open={guideOpen}
            controls={guideId}
            onToggle={() => setGuideOpen(!guideOpen)}
          >
            형식 보기
          </DisclosureButton>
          {guideOpen && <FormatGuide id={guideId} />}
        </div>
      </Surface>

      <Surface className="mt-4">
        <label htmlFor={textId} className="block text-xl font-bold">
          문제 JSON
        </label>
        <textarea
          id={textId}
          value={text}
          onChange={(event) => changeText(event.target.value)}
          rows={10}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className="mt-3 block w-full resize-y rounded-xl border border-line bg-fill px-4 py-3 font-mono text-base hover:border-line-strong"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          {/* 검사가 끝나면 가장 중요한 버튼은 아래의 추가 버튼이다 */}
          <Button variant={preview ? 'secondary' : 'primary'} onClick={check}>
            검사하기
          </Button>
          <FileButton
            onText={(next, fileName) => {
              markLatest()
              changeText(next, `${fileName} 파일을 불러왔습니다. 검사하기를 누르세요.`)
            }}
            onError={(error) => {
              markLatest()
              setOutcome(null)
              setMessage(<span className="font-semibold text-bad">{error}</span>)
            }}
          >
            파일에서 불러오기
          </FileButton>
        </div>
      </Surface>

      {/* 스크린 리더가 바뀐 글을 읽도록 알릴 것이 없을 때도 자리는 두고, 흰 면만 보이지 않게 한다 */}
      <Surface className={result ? 'mt-4' : 'p-0!'}>
        <ActionStatus
          ref={statusRef}
          className=""
          saveFailed={isLatest && outcome !== null && saveFailed}
        >
          {result}
        </ActionStatus>

        {preview && plan && (
          <PreviewActions
            key={checkedText}
            preview={preview}
            plan={plan}
            mode={mode}
            onModeChange={setMode}
            onAdd={add}
          />
        )}
      </Surface>
    </section>
  )
}
