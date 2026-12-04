interface BrandLogoProps {
  variant?: 'navbar' | 'stacked';
  darkSurface?: boolean;
}

export function BrandLogo({
  variant = 'navbar',
  darkSurface = false,
}: BrandLogoProps) {
  const emblemSvg = (
    <svg
      viewBox="0 0 120 62"
      className={variant === 'stacked' ? 'h-12 w-24' : 'h-8 w-16 shrink-0'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Top 5-point Star */}
      <path
        d="M60 2L62.6 8.4L69.5 8.9L64.2 13.4L65.9 20.1L60 16.4L54.1 20.1L55.8 13.4L50.5 8.9L57.4 8.4L60 2Z"
        fill="#F59E0B"
      />

      {/* Left Red Wing */}
      <path
        d="M44 24L8 16L14 23L42 29L44 24Z"
        fill="#D32F2F"
      />
      <path
        d="M42 31L13 27L19 34L41 36L42 31Z"
        fill="#D32F2F"
      />
      <path
        d="M40 38L19 37L25 43L40 43L40 38Z"
        fill="#B71C1C"
      />

      {/* Right Red Wing */}
      <path
        d="M76 24L112 16L106 23L78 29L76 24Z"
        fill="#D32F2F"
      />
      <path
        d="M78 31L107 27L101 34L79 36L78 31Z"
        fill="#D32F2F"
      />
      <path
        d="M80 38L101 37L95 43L80 43L80 38Z"
        fill="#B71C1C"
      />

      {/* Center Emblem Shield */}
      <rect
        x="41"
        y="21"
        width="38"
        height="26"
        rx="4"
        fill={darkSurface ? '#1E293B' : '#0F172A'}
        stroke="#D32F2F"
        strokeWidth="1.5"
      />

      {/* Uppercase NA Monogram */}
      <text
        x="60"
        y="39.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Oswald, sans-serif"
        fontWeight="700"
        fontSize="18"
        letterSpacing="1.2"
      >
        NA
      </text>

      {/* Bottom Metallic Underline */}
      <path d="M26 52H94" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );

  if (variant === 'stacked') {
    return (
      <div className="inline-flex flex-col items-center gap-1.5">
        {emblemSvg}
        <span
          className={`font-display text-lg font-bold tracking-[0.14em] uppercase whitespace-nowrap ${
            darkSurface ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          NEW ASIA VEHICLE
        </span>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {emblemSvg}
      <span
        className={`font-display text-lg sm:text-xl font-bold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 ${
          darkSurface ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        NEW ASIA VEHICLE
      </span>
    </span>
  );
}
