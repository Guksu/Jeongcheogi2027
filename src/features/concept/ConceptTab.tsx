import { useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { useStudyItems } from '../../hooks/useStudyItems'
import {
  applyCheckAnswer,
  builtinConcepts,
  findConcept,
  setConceptRead,
} from '../../lib/concepts'
import { ConceptListScreen } from './ConceptListScreen'
import { ConceptReadScreen } from './ConceptReadScreen'

/** 개념 탭. 고른 개념이 없으면 목록, 있으면 읽기 화면을 보여 준다 */
export function ConceptTab() {
  const { items } = useStudyItems()
  const { progress, saveFailed, updateProgress } = useProgress()

  const [subjectId, setSubjectId] = useState('all')
  const [openId, setOpenId] = useState<string | null>(null)
  /** 마지막으로 읽은 개념. 목록으로 돌아가면 이 줄로 포커스를 옮긴다 */
  const [lastOpenId, setLastOpenId] = useState<string | null>(null)

  const concept = openId === null ? null : findConcept(builtinConcepts, openId)

  function open(id: string) {
    setOpenId(id)
    setLastOpenId(id)
  }

  return (
    <>
      {saveFailed && (
        <p role="alert" className="mb-6 font-semibold text-red-700">
          학습 기록을 저장하지 못했습니다. 이 창을 닫으면 기록이 사라집니다. 브라우저의 저장 공간이나
          사생활 보호 모드를 확인하세요.
        </p>
      )}
      {concept === null ? (
        <ConceptListScreen
          concepts={builtinConcepts}
          readIds={progress.readConceptIds}
          subjectId={subjectId}
          onSubjectChange={setSubjectId}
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
          isRead={progress.readConceptIds.includes(concept.id)}
          onReadChange={(read) =>
            updateProgress((current) => setConceptRead(current, concept.id, read))
          }
          onAnswer={(question, choice) =>
            updateProgress((current) => applyCheckAnswer(current, question, choice))
          }
          onOpen={open}
          onBack={() => setOpenId(null)}
        />
      )}
    </>
  )
}
