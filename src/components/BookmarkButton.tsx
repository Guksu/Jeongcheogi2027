interface BookmarkButtonProps {
  pressed: boolean
  onToggle: () => void
}

export function BookmarkButton({ pressed, onToggle }: BookmarkButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={`-mt-2 -mr-2 flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm hover:text-zinc-900 ${
        pressed ? 'font-semibold text-zinc-900' : 'text-zinc-600'
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill={pressed ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      >
        <path d="M6 4h12v16l-6-4.5L6 20z" />
      </svg>
      북마크
    </button>
  )
}
