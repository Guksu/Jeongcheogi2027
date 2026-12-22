import { useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import {
  applyCheckAnswer,
  builtinConcepts,
  findConcept,
  nextUnread,
  setConceptRead,
} from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import type { Concept } from '../../lib/types'
import { ConceptListScreen } from './ConceptListScreen'
import { ConceptReadScreen } from './ConceptReadScreen'
import { unitKey } from './unitKey'

/** 개념 탭. 고른 개념이 없으면 목록, 있으면 읽기 화면을 보여 준다 */
export function ConceptTab() {
  const { items } = useStudyItems()
  const { progress, saveFailed, updateProgress } = useProgress()
  const readIds = progress.readConceptIds

  const [subjectId, setSubjectId] = useState('all')
  const [openId, setOpenId] = useState<string | null>(null)
  /** 마지막으로 읽은 개념. 목록으로 돌아가면 이 줄로 포커스를 옮긴다 */
  const [lastOpenId, setLastOpenId] = useState<string | null>(null)
  /** 마지막으로 읽은 개념에서 보던 장 (0부터) */
  const [page, setPage] = useState(0)
  /** 펼쳐 둔 주요항목. 처음에는 이어서 읽을 개념이 든 것만 펼친다 */
  const [openUnits, setOpenUnits] = useState<string[]>(() => {
    const next = nextUnread(builtinConcepts, examConfig, readIds, 'all')
    return next ? [unitKey(next)] : []
  })

  const concept = openId === null ? null : findConcept(builtinConcepts, openId)

  function expandUnitOf(target: Concept | null) {
    if (!target) return
    const key = unitKey(target)
    setOpenUnits((current) => (current.includes(key) ? current : [...current, key]))
  }

  function toggleUnit(key: string) {
    setOpenUnits((current) =>
      current.includes(key) ? current.filter((v) => v !== key) : [...current, key],
    )
  }

  function changeSubject(id: string) {
    setSubjectId(id)
    // 고른 과목의 주요항목이 모두 접혀 있으면 어디를 볼 차례인지 알 수 없다
    expandUnitOf(nextUnread(builtinConcepts, examConfig, readIds, id))
  }

  function open(id: string) {
    // 읽다가 목록에 다녀온 개념은 보던 장에서 이어 읽는다
    if (id !== lastOpenId) setPage(0)
    setOpenId(id)
    setLastOpenId(id)
    // 돌아왔을 때 이 개념의 줄이 접혀 있으면 포커스를 옮길 수 없다
    expandUnitOf(findConcept(builtinConcepts, id))
  }

  function finish() {
    setPage(0)
    setOpenId(null)
  }

  return (
    <>
      {saveFailed && (
        <p role="alert" className="mb-6 font-semibold text-bad">
          학습 기록을 저장하지 못했어요. 이 창을 닫으면 기록이 사라져요. 브라우저의 저장 공간이나
          사생활 보호 모드를 확인해 주세요.
        </p>
      )}
      {concept === null ? (
        <ConceptListScreen
          concepts={builtinConcepts}
          readIds={readIds}
          subjectId={subjectId}
          onSubjectChange={changeSubject}
          openUnits={openUnits}
          onToggleUnit={toggleUnit}
          onOpen={open}
          returnToId={lastOpenId}
        />
      ) : (
        // key를 바꿔 개념마다 고른 답과 펼친 정답을 처음 상태로 시작한다
        <ConceptReadScreen
          key={concept.id}
          concept={concept}
          concepts={builtinConcepts}
          items={items}
          page={page}
          onPageChange={setPage}
          isRead={readIds.includes(concept.id)}
          onReadChange={(read) =>
            updateProgress((current) => setConceptRead(current, concept.id, read))
          }
          onAnswer={(question, choice) =>
            updateProgress((current) => applyCheckAnswer(current, question, choice))
          }
          onOpen={open}
          onBack={() => setOpenId(null)}
          onFinish={finish}
        />
      )}
    </>
  )
}
