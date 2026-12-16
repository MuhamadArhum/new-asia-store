interface BrandLogoProps {
  variant?: 'navbar' | 'stacked';
  darkSurface?: boolean;
}

const OFFICIAL_LOGO_SRC = '/assets/aistudio/main-logo_d6a97cf5.jpeg';

export function BrandLogo({
  variant = 'navbar',
  darkSurface = true,
}: BrandLogoProps) {
  if (variant === 'stacked') {
    return (
      <div className="inline-flex flex-col items-start gap-2.5">
        <div
          className={`inline-flex items-center gap-3 rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ${
            darkSurface ? 'ring-white/20' : 'ring-slate-200'
          }`}
        >
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="New Asia Auto Mobiles (Pvt) Ltd Logo"
            className="h-16 w-16 object-contain shrink-0"
          />
          <div className="border-l border-slate-200 pl-3">
            <p className="font-display text-lg font-bold tracking-[0.08em] uppercase text-[#0F172A] whitespace-nowrap">
              NEW ASIA VEHICLE
            </p>
            <p className="text-[11px] font-semibold tracking-wider uppercase text-[#D32F2F] whitespace-nowrap">
              Auto Mobiles (Pvt) Ltd
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-white p-0.5 shadow-xs ring-1 shrink-0 ${
          darkSurface ? 'ring-white/25' : 'ring-slate-200'
        }`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="New Asia Auto Mobiles (Pvt) Ltd Logo"
          className="h-full w-full object-contain"
        />
      </span>
      <span
        className={`font-display text-sm sm:text-xl font-bold tracking-[0.04em] sm:tracking-[0.08em] uppercase whitespace-nowrap shrink-0 ${
          darkSurface ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        NEW ASIA VEHICLE
      </span>
    </span>
  );
}
