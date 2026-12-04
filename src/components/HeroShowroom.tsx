import { useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Check,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import { CareeraColorId, formatPKR } from '../utils/dealership';
import { Showroom3DCanvas } from './Showroom3DCanvas';
import { VehicleImage } from './VehicleImage';

interface HeroShowroomProps {
  activeHeroId: string;
  onSelectHeroVehicle: (vehicleId: string) => void;
  selectedCareeraColor: CareeraColorId;
  onSelectCareeraColor: (colorId: CareeraColorId) => void;
  paused3D?: boolean;
  onInspectVehicle: (vehicle: ShowroomVehicle) => void;
}

const FLAGSHIP_ORDER = [
  'careera-250',
  'ramza-ex3',
  'ramza-zs200zk',
  'six-seater-euro2',
];

export function HeroShowroom({
  activeHeroId,
  onSelectHeroVehicle,
  selectedCareeraColor,
  onSelectCareeraColor,
  paused3D = false,
  onInspectVehicle,
}: HeroShowroomProps) {
  const { vehicles, dealershipSettings } = useFirebase();
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');

  const flagshipModels = FLAGSHIP_ORDER.map(
    (id) => vehicles.find((v) => v.id === id) ?? vehicles[0],
  );

  const activeVehicle =
    vehicles.find((v) => v.id === activeHeroId) ?? flagshipModels[0];

  const activeVariant =
    activeVehicle.id === 'careera-250'
      ? activeVehicle.colorVariants?.find((c) => c.id === selectedCareeraColor) ??
        activeVehicle.colorVariants?.[0]
      : undefined;

  const displaySrc = activeVariant?.imageSrc ?? activeVehicle.imageSrc;
  const displayAlt = activeVariant?.imageAlt ?? activeVehicle.imageAlt;
  const displaySlotId = `hero-${activeVariant?.imageSlotId ?? activeVehicle.imageSlotId}`;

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
        {/* Left Column: Motion Entrance Headline & Primary CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-center lg:col-span-5"
        >
          <p className="text-xs font-bold tracking-[0.18em] text-[#D32F2F] uppercase">
            Unveiling a Spectrum of Innovation · Interactive 3D Showroom
          </p>

          <h1
            className="mt-3 font-display font-bold uppercase tracking-tight text-[#0F172A]"
            style={{
              fontSize: 'clamp(2.05rem, 3.6vw, 3.25rem)',
              lineHeight: 1.06,
              textWrap: 'balance',
            }}
          >
            Powering Pakistan&apos;s Roads — From Commercial Mobility to Extreme
            Adventure.
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Inspect our 8-model lineup in interactive 3D — from Euro-2 passenger
            rickshaws and Ramza electric scooters to the 250CC Careera adventure
            tourer with transparent PKR installment options.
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
                8 Models
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                360° Interactive 3D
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
        </motion.div>

        {/* Right Column: Live WebGL 3D Turntable Showroom Stage */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="showroom-3d-stage flex flex-col justify-center lg:col-span-7"
        >
          <div
            data-testid="hero-showroom-stage"
            className="showroom-3d-card relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] p-4 text-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.45)] sm:p-5"
          >
            {/* Stage Flagship Tabs + Mode Switch + All-Models Picker */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Flagship showroom vehicles"
                className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-slate-900/90 p-1 ring-1 ring-white/10 sm:grid-cols-4"
              >
                {flagshipModels.map((model) => {
                  const isActive = model.id === activeVehicle.id;
                  const tabLabel = model.shortTitle.replace(' Electric', '');
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onSelectHeroVehicle(model.id)}
                      className={`rounded-lg px-2 py-1.5 text-center text-xs font-semibold whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B] ${
                        isActive
                          ? 'bg-[#D32F2F] text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {tabLabel}
                    </button>
                  );
                })}
              </div>

              {/* 3D Model vs Studio Photo Switcher */}
              <div
                role="group"
                aria-label="Showroom view mode"
                className="inline-flex items-center rounded-xl bg-slate-900 p-1 ring-1 ring-white/10 shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === '3d'}
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B] ${
                    viewMode === '3d'
                      ? 'bg-[#F59E0B] text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3D Stage</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'photo'}
                  onClick={() => setViewMode('photo')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B] ${
                    viewMode === 'photo'
                      ? 'bg-white text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Photo</span>
                </button>
              </div>
            </div>

            {/* Real-Time 3D WebGL Turntable Stage OR Studio Photo */}
            <div className="relative mt-3 h-[290px] w-full overflow-hidden rounded-xl border border-white/10 bg-[#090f1d] sm:h-[340px]">
              {viewMode === '3d' ? (
                <Showroom3DCanvas
                  vehicleId={activeVehicle.id}
                  careeraColor={selectedCareeraColor}
                  vehicleLabel={activeVehicle.shortTitle}
                  paused={paused3D}
                  onWebGLUnsupported={() => setViewMode('photo')}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-white">
                  <VehicleImage
                    slotId={displaySlotId}
                    src={displaySrc}
                    alt={displayAlt}
                    fit={activeVehicle.imageFit ?? 'cover'}
                  />
                </div>
              )}

              {/* Live 3D Finish Swatches when CAREERA 250CC is active */}
              {activeVehicle.colorVariants && (
                <div
                  role="group"
                  aria-label="Hero 3D color selector"
                  className="absolute top-3 right-3 flex items-center gap-1.5 rounded-lg bg-slate-950/90 p-1.5 ring-1 ring-white/15"
                >
                  {activeVehicle.colorVariants.map((variant) => {
                    const isSelected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        aria-label={`Select 3D color ${variant.name}`}
                        aria-pressed={isSelected}
                        onClick={() => onSelectCareeraColor(variant.id)}
                        className={`flex h-6 w-6 items-center justify-center rounded-full border transition-transform ${
                          isSelected
                            ? 'scale-110 border-white ring-2 ring-[#F59E0B]/50'
                            : 'border-white/40 hover:scale-105'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${variant.swatchHex} 60%, ${variant.accentHex} 60%)`,
                        }}
                      >
                        {isSelected && (
                          <Check className="h-3 w-3 text-white drop-shadow" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Model Info + Animated Spec Highlights */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeVehicle.id}-${activeVariant?.id ?? 'std'}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
                      <span>{activeVehicle.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeVehicle.badgeText}</span>
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold tracking-wide uppercase text-white">
                      {activeVehicle.shortTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-300">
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

                {/* 3 Spec Highlights */}
                <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5">
                  {activeVehicle.heroMetrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-lg bg-slate-800/75 px-3 py-2 ring-1 ring-white/5"
                    >
                      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        {metric.label}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white sm:text-sm truncate">
                        {metric.value}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Stage Footer Controls */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
              <div className="flex items-center gap-2">
                <label htmlFor="hero-all-model-select" className="sr-only">
                  Switch 3D showroom model
                </label>
                <select
                  id="hero-all-model-select"
                  value={activeVehicle.id}
                  onChange={(e) => onSelectHeroVehicle(e.target.value)}
                  className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#F59E0B] focus:outline-none"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      3D: {v.shortTitle}
                    </option>
                  ))}
                </select>
                <span className="hidden sm:inline text-xs text-slate-400">
                  {activeVariant ? activeVariant.name : 'Live 360° Turntable'}
                </span>
              </div>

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
        </motion.div>
      </div>
    </section>
  );
}
