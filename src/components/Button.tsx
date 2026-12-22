import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  /** 화면에서 가장 중요한 행동 하나에만 쓴다 */
  primary: 'bg-accent px-5 font-semibold text-white hover:bg-accent-strong',
  /** 흰 면과 회색 바탕 어느 쪽에서도 보이게 테두리를 두른다 */
  secondary: 'border border-line-strong bg-surface px-5 font-semibold text-ink hover:bg-fill',
  text: 'px-2 font-medium text-ink-sub underline underline-offset-4 hover:text-ink',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl py-1 text-body disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
