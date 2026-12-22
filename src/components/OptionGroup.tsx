import { useId } from 'react'
import type { ReactNode } from 'react'

interface OptionGroupProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  /** 고른 값에 대한 짧은 설명 */
  children?: ReactNode
}

/** 여럿 가운데 하나를 고르는 라디오 묶음 */
export function OptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  children,
}: OptionGroupProps<T>) {
  const name = useId()

  return (
    <fieldset className="min-w-0">
      <legend className="font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-11 cursor-pointer items-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-zinc-600 hover:border-zinc-500 has-checked:border-zinc-900 has-checked:font-semibold has-checked:text-zinc-900 has-checked:inset-ring has-checked:inset-ring-zinc-900 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-zinc-900"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  )
}
