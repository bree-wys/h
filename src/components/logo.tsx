export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0d9488" />
      <path
        d="M11 19.5 20 12l9 7.5V28a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 11 28z"
        fill="#fff"
      />
      <path d="M17.5 29.5v-6h5v6" fill="#0d9488" />
      <path
        d="M30.5 8.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"
        fill="#99f6e4"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-lg font-bold tracking-tight text-ink">
        Home<span className="text-brand-600">Care</span>
      </span>
    </span>
  );
}
