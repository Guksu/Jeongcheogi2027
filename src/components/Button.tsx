import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  /** 화면에서 가장 중요한 행동 하나에만 쓴다 */
  primary: 'bg-zinc-900 px-5 font-semibold text-white hover:bg-zinc-700',
  secondary: 'border border-zinc-300 bg-white px-5 font-medium text-zinc-900 hover:border-zinc-500',
  text: 'px-2 font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-lg text-base disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
