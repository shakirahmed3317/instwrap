import { useId } from 'react';

/** Our own mark: a looping "year ring". Deliberately not Instagram's logo. */
export function Mark({ size = 28 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FFB35C" />
          <stop offset=".45" stopColor="#FF3D8B" />
          <stop offset=".8" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#3D7BFF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="9" fill={`url(#${id})`} />
      <circle cx="16" cy="16" r="6.2" fill="none" stroke="#08060F" strokeWidth="2.6" strokeDasharray="30 9" strokeLinecap="round" transform="rotate(-60 16 16)" />
      <circle cx="23.2" cy="8.8" r="1.7" fill="#08060F" />
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark />
      <span className="headline text-[19px] tracking-tight">Instagram&nbsp;Wrapped</span>
    </span>
  );
}
