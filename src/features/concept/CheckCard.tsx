import { useId, useState } from 'react'
import { CardAnswer } from '../../components/CardAnswer'
import { DisclosureButton } from '../../components/DisclosureButton'
import { ItemMeta } from '../../components/ItemMeta'
import type { Flashcard } from '../../lib/types'

/** 확인 문제 장의 카드 하나. 정답을 펼쳐 보기만 하고 기록은 남기지 않는다 */
export function CheckCard({ card }: { card: Flashcard }) {
  const id = useId()
  const [open, setOpen] = useState(false)

  return (
    <>
      <ItemMeta item={card} />
      <h5 className="mt-2 text-title-4 font-semibold whitespace-pre-wrap">{card.question}</h5>
      <DisclosureButton
        open={open}
        controls={`${id}-answer`}
        onToggle={() => setOpen(!open)}
        className="mt-4"
      >
        정답 보기
      </DisclosureButton>
      {open && (
        <div id={`${id}-answer`} className="mt-4">
          <CardAnswer card={card} />
        </div>
      )}
    </>
  )
}
