import { useId } from 'react'
import type { Ref } from 'react'
import { RichText } from '../../components/RichText'
import { Surface } from '../../components/Surface'
import { Tag } from '../../components/Tag'
import type { ConceptStep } from '../../lib/types'
import { StepCode } from './StepCode'
import { StepItems } from './StepItems'
import { StepNote } from './StepNote'

interface StepPageProps {
  step: ConceptStep
  /** 단계 종류의 꼬리표 */
  label: string
  headingRef: Ref<HTMLHeadingElement>
}

/** 개념 글의 한 단계. 한 줄이 너무 길지 않게 글의 폭을 제한한다 */
export function StepPage({ step, label, headingRef }: StepPageProps) {
  const titleId = useId()

  return (
    <Surface as="article" aria-labelledby={titleId}>
      <Tag tone="accent">{label}</Tag>
      <h3
        id={titleId}
        ref={headingRef}
        tabIndex={-1}
        className="mt-3 text-2xl leading-snug font-bold text-balance outline-none"
      >
        {step.title}
      </h3>
      <div className="mt-4 grid max-w-[65ch] grid-cols-1 gap-6 leading-[1.75]">
        {step.body.length > 0 && (
          <div className="grid grid-cols-1 gap-4">
            {step.body.map((paragraph, i) => (
              <p key={i} className="whitespace-pre-wrap">
                <RichText text={paragraph} />
              </p>
            ))}
          </div>
        )}
        {step.items && <StepItems items={step.items} ordered={step.ordered === true} />}
        {step.code !== undefined && <StepCode code={step.code} label={`${step.title} 코드`} />}
        {step.note && <StepNote note={step.note} />}
      </div>
    </Surface>
  )
}
