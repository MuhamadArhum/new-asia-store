import { useState } from 'react';
import { ArrowRight, Calculator, ChevronRight } from 'lucide-react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import { CareeraColorId, formatPKR } from '../utils/dealership';
import { VehicleImage } from './VehicleImage';

interface HeroShowroomProps {
  selectedCareeraColor: CareeraColorId;
  onInspectVehicle: (vehicle: ShowroomVehicle) => void;
}

const FLAGSHIP_ORDER = ['careera-250', 'ramza-zs200zk', 'six-seater-euro2'];

export function HeroShowroom({
  selectedCareeraColor,
  onInspectVehicle,
}: HeroShowroomProps) {
  const { vehicles, dealershipSettings } = useFirebase();
  const [activeHeroId, setActiveHeroId] = useState<string>('careera-250');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const flagshipModels = FLAGSHIP_ORDER.map(
    (id) => vehicles.find((v) => v.id === id) ?? vehicles[0],
  );

  const activeVehicle =
    flagshipModels.find((v) => v.id === activeHeroId) ?? flagshipModels[0];

  const activeVariant =
    activeVehicle.id === 'careera-250'
      ? activeVehicle.colorVariants?.find((c) => c.id === selectedCareeraColor) ??
        activeVehicle.colorVariants?.[0]
      : undefined;

  const displaySrc = activeVariant?.imageSrc ?? activeVehicle.imageSrc;
  const displayAlt = activeVariant?.imageAlt ?? activeVehicle.imageAlt;
  const displaySlotId = `hero-${activeVariant?.imageSlotId ?? activeVehicle.imageSlotId}`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-yPct * 5).toFixed(2)),
      ry: Number((xPct * 6).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-slate-200 bg-[#F8FAFC]"
    >
      {dealershipSettings.showroomNotice && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-950">
          {dealershipSettings.showroomNotice}
        </div>
      )}

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-12">
        {/* Left Column: Showroom Headline & Primary CTAs */}
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-xs font-bold tracking-[0.18em] text-[#D32F2F] uppercase">
            Unveiling a Spectrum of Innovation · Official Pakistan Showroom
          </p>

          <h1
            className="mt-3 font-display font-bold uppercase tracking-tight text-[#0F172A]"
            style={{
              fontSize: 'clamp(2.1rem, 3.8vw, 3.4rem)',
              lineHeight: 1.06,
              textWrap: 'balance',
            }}
          >
            Powering Pakistan&apos;s Roads — From Commercial Mobility to Extreme
            Adventure.
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Engineered for Pakistani highways, city routes, and northern passes.
            Discover Euro-2 passenger rickshaws, zero-emission electric fleet
            solutions, and 250CC adventure touring motorcycles with transparent
            PKR installment options.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#vehicles"
              className="inline-flex items-center gap-2 rounded-lg bg-[#D32F2F] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B71C1C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
            >
              <span>Explore Full Lineup</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <a
              href="#installment-plan"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
            >
              <Calculator className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>PKR Installment Estimator</span>
            </a>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-200 pt-5 sm:gap-4">
            <div>
              <p className="font-display text-xl font-bold text-[#0F172A] tabular-nums whitespace-nowrap sm:text-2xl">
                3 Flagships
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Commercial, EV &amp; Touring
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#0F172A] tabular-nums whitespace-nowrap sm:text-2xl">
                20%–70%
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Flexible Down Payment
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#0F172A] tabular-nums whitespace-nowrap sm:text-2xl">
                6–36 Mo
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Dealership Tenure Plans
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive 3D Showroom Stage Card */}
        <div className="showroom-3d-stage flex flex-col justify-center lg:col-span-6">
          <div
            data-testid="hero-showroom-stage"
            onMouseMove={handleMouseMove}
            onMouseLeave={resetTilt}
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            className="showroom-3d-card relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] p-5 text-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.4)] sm:p-6"
          >
            {/* Stage Flagship Selector Tabs */}
            <div
              role="tablist"
              aria-label="Flagship showroom vehicles"
              className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-900/90 p-1.5 ring-1 ring-white/10"
            >
              {flagshipModels.map((model) => {
                const isActive = model.id === activeVehicle.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveHeroId(model.id)}
                    className={`rounded-lg px-2.5 py-2 text-center text-xs font-semibold transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ${
                      isActive
                        ? 'bg-[#D32F2F] text-white shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {model.shortTitle}
                  </button>
                );
              })}
            </div>

            {/* Showroom Pedestal Display */}
            <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white">
              <VehicleImage
                slotId={displaySlotId}
                src={displaySrc}
                alt={displayAlt}
                fit="cover"
              />
            </div>

            {/* Active Flagship Metadata & Spec Badges */}
            <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
                  <span>{activeVehicle.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeVehicle.badgeText}</span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-wide uppercase text-white">
                  {activeVehicle.shortTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  {activeVehicle.tagline}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {activeVehicle.priceNote}
                </p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">
                  {formatPKR(activeVehicle.pricePkr)}
                </p>
              </div>
            </div>

            {/* 3 Animated Spec Highlights */}
            <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-white/10 pt-4">
              {activeVehicle.heroMetrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-lg bg-slate-800/70 px-3 py-2.5 ring-1 ring-white/5"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {metric.label}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white sm:text-sm">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
              <span className="text-xs text-slate-300">
                {activeVariant
                  ? `Showing: ${activeVariant.name}`
                  : 'Ready for nationwide dealership delivery'}
              </span>
              <button
                type="button"
                onClick={() => onInspectVehicle(activeVehicle)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
              >
                <span>Inspect Full Specs</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
