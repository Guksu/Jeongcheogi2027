import { useId } from 'react'
import type { Ref } from 'react'
import { RichText } from '../../components/RichText'
import { Surface } from '../../components/Surface'
import type { ConceptStep } from '../../lib/types'
import { StepCode } from './StepCode'
import { StepItems } from './StepItems'
import { StepNote } from './StepNote'

interface StepPageProps {
  step: ConceptStep
  /** 단계 종류의 꼬리표 */
  label: string
  /** 몇 번째 장인지. 예: "3 / 7" */
  position: string
  headingRef: Ref<HTMLHeadingElement>
}

/** 개념 글의 한 단계. 한 줄이 너무 길지 않게 글의 폭을 제한한다 */
export function StepPage({ step, label, position, headingRef }: StepPageProps) {
  const titleId = useId()

  return (
    <Surface as="article" aria-labelledby={titleId}>
      <p className="text-caption font-semibold text-accent tabular-nums">
        {position} · {label}
      </p>
      <h3
        id={titleId}
        ref={headingRef}
        tabIndex={-1}
        className="mt-2 text-title-3 font-bold text-balance outline-none lg:text-title-2"
      >
        {step.title}
      </h3>
      <div className="mt-3 grid max-w-[44rem] grid-cols-1 gap-6">
        {step.body.length > 0 && (
          <div className="grid grid-cols-1 gap-3 text-read">
            {step.body.map((paragraph, i) => (
              <p key={i} className="whitespace-pre-wrap">
                <RichText text={paragraph} />
              </p>
            ))}
          </div>
        )}
        {step.items && (
          <StepItems items={step.items} ordered={step.ordered === true} start={step.start} />
        )}
        {step.code !== undefined && <StepCode code={step.code} label={`${step.title} 코드`} />}
        {step.note && <StepNote note={step.note} />}
      </div>
    </Surface>
  )
}
