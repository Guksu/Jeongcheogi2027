import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  /** 화면에서 가장 중요한 행동 하나에만 쓴다 */
  primary: 'bg-accent px-5 font-semibold text-white hover:bg-accent-strong',
  /** 흰 면과 회색 바탕 어느 쪽에서도 보이게 두 바탕보다 짙은 회색을 쓴다 */
  secondary: 'bg-fill-strong px-5 font-semibold text-ink-sub hover:bg-line-strong/60 hover:text-ink',
  text: 'px-2 font-medium text-ink-sub underline underline-offset-4 hover:text-ink',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl py-1 text-base disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
