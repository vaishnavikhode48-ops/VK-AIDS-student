interface WordmarkProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function Wordmark({ variant = 'dark', compact = false }: WordmarkProps) {
  const isLight = variant === 'light';
  return (
    <span className="inline-flex items-center gap-2.5 select-none shrink-0">
      <span
        className={`flex items-center justify-center rounded-2xl shrink-0 ${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        } ${
          isLight
            ? 'bg-white/18 text-white ring-1 ring-white/25'
            : 'bg-[#4C7594] text-white shadow-sm'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className={compact ? 'w-5 h-5' : 'w-6 h-6'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" fill={isLight ? '#F8C1AE' : '#E07A5F'} stroke="none" />
        </svg>
      </span>
      <span
        className={`flex flex-col leading-[1.02] tracking-tight font-bold ${
          compact ? 'text-[15px]' : 'text-[20px]'
        } ${isLight ? 'text-white' : 'text-[#1C2A36]'}`}
      >
        <span className="whitespace-nowrap">
          Lost <span className={isLight ? 'text-[#FAD0C2]' : 'text-[#E07A5F]'}>&amp;</span>
        </span>
        <span className="whitespace-nowrap">Found</span>
      </span>
    </span>
  );
}
