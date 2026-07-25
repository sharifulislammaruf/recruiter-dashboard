'use client'

export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* R - Robot shape */}
      <rect x="4" y="4" width="32" height="32" rx="8" fill="url(#gradient)" />
      <path d="M12 10V30M12 10H20C22.5 10 24 11.5 24 14C24 16.5 22.5 18 20 18H12M20 18L26 30" 
        stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {/* AI Dot */}
      <circle cx="28" cy="8" r="3" fill="#22c55e" />
      <defs>
        <linearGradient id="gradient" x1="0" y1="0" x2="40" y2="40">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
    </svg>
  )
}