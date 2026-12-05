import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Disc,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import {
  ASSEMBLY_STAGES,
  CAMERA_PRESETS,
  CAMERA_PRESET_ORDER,
  CameraPresetId,
  computeAssemblyState,
} from '../three/showroomConfig';
import {
  CareeraColorId,
  buildWhatsAppUrl,
  formatPKR,
} from '../utils/dealership';
import { Showroom3DCanvas, Showroom3DHandle } from './Showroom3DCanvas';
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
  const { vehicles, dealershipSettings, whatsappNumber } = useFirebase();
  const canvasRef = useRef<Showroom3DHandle | null>(null);
  const trackRef = useRef<HTMLElement | null>(null);

  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [assemblyProgress, setAssemblyProgress] = useState<number>(0);
  const [autoSpin3D, setAutoSpin3D] = useState(true);
  const [headlightsOn, setHeadlightsOn] = useState(true);
  const [spinWheels, setSpinWheels] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [studioDrawerOpen, setStudioDrawerOpen] = useState(false);

  // Smooth scroll-driven 3D assembly progress calculation on desktop sticky pavilion
  useEffect(() => {
    let rafId = 0;

    const updateProgressFromScroll = () => {
      rafId = 0;
      const track = trackRef.current;
      if (!track) return;

      // Mobile viewports (<1024px) use manual stage stepper rather than sticky scroll track
      if (window.innerWidth < 1024) return;

      const navbarHeight = 64;
      const rect = track.getBoundingClientRect();
      const totalTravel = Math.max(1, track.offsetHeight - (window.innerHeight - navbarHeight));
      const scrolledInTrack = Math.max(0, navbarHeight - rect.top);
      const nextProgress = Math.min(1, Math.max(0, scrolledInTrack / totalTravel));

      setAssemblyProgress((prev) =>
        Math.abs(prev - nextProgress) > 0.004 ? nextProgress : prev,
      );
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgressFromScroll);
      }
    };

    updateProgressFromScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setStudioDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const assembly = computeAssemblyState(assemblyProgress);

  const jumpToStage = useCallback((stageIndex: number) => {
    const clampedIdx = Math.min(
      ASSEMBLY_STAGES.length - 1,
      Math.max(0, stageIndex),
    );
    const targetProgress = ASSEMBLY_STAGES[clampedIdx].targetProgress;
    setAssemblyProgress(targetProgress);

    const track = trackRef.current;
    if (track && window.innerWidth >= 1024) {
      const navbarHeight = 64;
      const trackTopDoc = track.getBoundingClientRect().top + window.scrollY;
      const totalTravel = Math.max(
        0,
        track.offsetHeight - (window.innerHeight - navbarHeight),
      );
      const targetScrollY = Math.max(
        0,
        trackTopDoc - navbarHeight + totalTravel * targetProgress,
      );
      window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
    }
  }, []);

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

  const handleSelectPreset = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    canvasRef.current?.setPreset(presetId);
  };

  const handleResetView = () => {
    setActivePreset('hero');
    jumpToStage(3);
    canvasRef.current?.resetView();
  };

  const handleToggleExplodedShortcut = () => {
    if (assembly.explodedFactor > 0.25) {
      jumpToStage(3);
    } else {
      jumpToStage(0);
    }
  };

  const quickBookingUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Assalam-o-Alaikum NEW ASIA VEHICLE, I am interested in booking the ${activeVehicle.name}${activeVariant ? ` (${activeVariant.name})` : ''}.`,
  );

  return (
    <section
      id="top"
      ref={trackRef}
      data-testid="hero-showroom-stage"
      data-exploded={assembly.explodedFactor > 0.25 ? 'true' : 'false'}
      data-stage={assembly.stageIndex}
      data-active-vehicle={activeVehicle.id}
      className="relative border-b border-white/10 bg-[#05070B] text-white lg:h-[240vh]"
    >
      {/* Sticky Full-Viewport Automotive Studio Pavilion */}
      <div className="relative overflow-hidden bg-[#05070B] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:min-h-[600px]">
        {dealershipSettings.showroomNotice && (
          <div className="relative z-30 border-b border-amber-500/20 bg-amber-950/90 px-4 py-1.5 text-center text-xs font-semibold text-amber-200">
            {dealershipSettings.showroomNotice}
          </div>
        )}

        {/* Dynamic Studio Radial Halo Glow Behind Vehicle (Cyan during part-by-part convergence, neutral studio in stage 1/4) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
          style={{
            background: assembly.isCyanPhase
              ? 'radial-gradient(circle at 63% 54%, rgba(56, 189, 248, 0.20) 0%, rgba(17, 24, 39, 0.22) 34%, rgba(5, 7, 11, 0) 64%)'
              : assembly.stageIndex === 3
                ? 'radial-gradient(circle at 63% 54%, rgba(211, 47, 47, 0.14) 0%, rgba(255, 255, 255, 0.05) 28%, rgba(5, 7, 11, 0) 62%)'
                : 'radial-gradient(circle at 63% 54%, rgba(148, 163, 184, 0.12) 0%, rgba(5, 7, 11, 0) 60%)',
          }}
        />

        {/* Interactive 3D Stage Container */}
        <div className="relative h-[340px] w-full border-b border-white/10 bg-[#05070B] sm:h-[410px] lg:absolute lg:inset-0 lg:z-[1] lg:h-full lg:border-b-0">
          {viewMode === '3d' ? (
            <Showroom3DCanvas
              ref={canvasRef}
              vehicleId={activeVehicle.id}
              careeraColor={selectedCareeraColor}
              vehicleLabel={activeVehicle.shortTitle}
              explodeFactor={assembly.explodedFactor}
              assemblyGlowHex={assembly.stage.glowHex}
              assemblyGlowIntensity={assembly.glowIntensity}
              autoSpin={autoSpin3D}
              headlightsOn={headlightsOn}
              spinWheels={spinWheels}
              wideHeroOffset
              paused={paused3D}
              onWebGLUnsupported={() => setViewMode('photo')}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#05070B] px-4 py-6 lg:justify-end lg:pr-20">
              <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl">
                <VehicleImage
                  slotId={displaySlotId}
                  src={displaySrc}
                  alt={displayAlt}
                  fit={activeVehicle.imageFit ?? 'cover'}
                />
              </div>
            </div>
          )}

          {/* Floating Sample-Video Engineering Callout ("BUILT PART BY PART") */}
          <AnimatePresence>
            {viewMode === '3d' && assembly.stage.calloutBadge && (
              <motion.div
                key={assembly.stage.calloutBadge}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-none absolute top-5 left-1/2 z-20 -translate-x-1/2 lg:top-20 lg:left-[63%]"
              >
                <div className="flex flex-col items-center">
                  <div className="rounded-lg border border-sky-400/50 bg-[#0B101B]/90 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.2em] text-sky-200 uppercase shadow-[0_0_24px_rgba(56,189,248,0.28)]">
                    {assembly.stage.calloutBadge}
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-6 w-px bg-gradient-to-b from-sky-400/70 to-transparent"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Side Stage Navigation Arrows (< and > matching reference video) */}
          <button
            type="button"
            onClick={() => jumpToStage(assembly.stageIndex - 1)}
            disabled={assembly.stageIndex === 0}
            aria-label="Previous assembly stage"
            className="absolute top-1/2 left-3 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-30 sm:left-5 sm:h-10 sm:w-10"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => jumpToStage(assembly.stageIndex + 1)}
            disabled={assembly.stageIndex === ASSEMBLY_STAGES.length - 1}
            aria-label="Next assembly stage"
            className="absolute top-1/2 right-3 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-30 sm:right-5 sm:h-10 sm:w-10"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Left Desktop Editorial Scrim (never intercepts pointer drag on 3D canvas) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block lg:absolute lg:inset-y-0 lg:left-0 lg:z-[3] lg:w-[46%] lg:bg-gradient-to-r lg:from-[#05070B] lg:via-[#05070B]/88 lg:to-transparent"
        />

        {/* Editorial Headline & Monochrome Video-Style CTAs */}
        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-6 pb-20 sm:px-6 lg:pointer-events-none lg:flex lg:h-full lg:flex-col lg:justify-center lg:px-14 lg:pt-0 lg:pb-24">
          <div className="lg:pointer-events-auto lg:max-w-[430px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`stage-${assembly.stageIndex}`}
                initial={{ opacity: 0.4, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0.2, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                <p className="text-[11px] font-bold tracking-[0.2em] text-[#F59E0B] uppercase">
                  {assembly.stage.kicker}
                </p>

                <h1
                  className="mt-2.5 whitespace-pre-line font-display font-bold uppercase tracking-tight text-white"
                  style={{
                    fontSize: 'clamp(2.05rem, 3.6vw, 3.35rem)',
                    lineHeight: 0.98,
                  }}
                >
                  {assembly.stage.headline}
                </h1>

                <p className="mt-3.5 text-sm leading-relaxed text-zinc-300">
                  {assembly.stage.subline}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Clean Active Model Telemetry Line */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-white/10 py-3">
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Active Model
                </p>
                <p className="font-display text-lg font-bold tracking-wide text-white uppercase">
                  {activeVehicle.shortTitle}
                </p>
              </div>
              <div className="h-7 w-px bg-white/10" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                  {activeVehicle.priceNote}
                </p>
                <p className="font-mono text-base font-semibold text-white tabular-nums">
                  {formatPKR(activeVehicle.pricePkr)}
                </p>
              </div>
              {activeVehicle.heroMetrics[0] && (
                <>
                  <div className="hidden h-7 w-px bg-white/10 sm:block" aria-hidden="true" />
                  <div className="hidden sm:block">
                    <p className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                      {activeVehicle.heroMetrics[0].label}
                    </p>
                    <p className="text-xs font-semibold text-zinc-200">
                      {activeVehicle.heroMetrics[0].value}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Primary White Pill CTA with Dark Circular Arrow Icon (Matches Sample Video) */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href="#vehicles"
                className="inline-flex items-center gap-3 rounded-full bg-white py-1.5 pr-1.5 pl-5 text-sm font-bold text-slate-950 shadow-lg transition-transform hover:scale-[1.02] hover:bg-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explore Lineup</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-white">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>

              <button
                type="button"
                onClick={() => onInspectVehicle(activeVehicle)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <span>Full Specs</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <a
                href="#installment-plan"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-white/35 hover:text-white whitespace-nowrap shrink-0"
              >
                <Calculator className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>PKR Plan</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom HUD Bar: Flagship Switcher, Scroll Progress Dots & Studio Controls Toggle */}
        <div className="relative z-20 border-t border-white/10 bg-[#05070B]/95 px-4 py-3 lg:absolute lg:inset-x-0 lg:bottom-0 lg:border-t-0 lg:bg-transparent lg:px-8 lg:pb-4">
          {/* Expandable Studio Camera/Finish Drawer */}
          <AnimatePresence>
            {studioDrawerOpen && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.18 }}
                className="mx-auto mb-3 max-w-4xl rounded-2xl border border-white/15 bg-[#0A0D14]/95 p-3 shadow-2xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* All 8 Models Dropdown + 3D/Photo Toggle */}
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="hero-all-model-select" className="sr-only">
                      Switch 3D showroom model
                    </label>
                    <select
                      id="hero-all-model-select"
                      value={activeVehicle.id}
                      onChange={(e) => onSelectHeroVehicle(e.target.value)}
                      className="rounded-lg border border-white/15 bg-black px-2.5 py-1.5 text-xs font-semibold text-zinc-100 focus:border-white focus:outline-none"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.shortTitle}
                        </option>
                      ))}
                    </select>

                    <div
                      role="group"
                      aria-label="Showroom view mode"
                      className="inline-flex items-center rounded-lg bg-black p-0.5 ring-1 ring-white/15"
                    >
                      <button
                        type="button"
                        aria-pressed={viewMode === '3d'}
                        onClick={() => setViewMode('3d')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          viewMode === '3d'
                            ? 'bg-white text-black'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        <Box className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>3D Stage</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={viewMode === 'photo'}
                        onClick={() => setViewMode('photo')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          viewMode === 'photo'
                            ? 'bg-white text-black'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Photo</span>
                      </button>
                    </div>
                  </div>

                  {/* Careera Color Finish Swatches */}
                  {activeVehicle.colorVariants && (
                    <div
                      role="group"
                      aria-label="Hero 3D color selector"
                      className="flex items-center gap-2 rounded-lg bg-black px-2.5 py-1 ring-1 ring-white/15"
                    >
                      <span className="text-[11px] font-semibold text-zinc-400">
                        Finish:
                      </span>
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
                                ? 'scale-110 border-white ring-2 ring-white/50'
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

                {/* Camera Angles & Explode/Spin Controls */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <div
                    role="group"
                    aria-label="3D camera viewpoints"
                    className="flex flex-wrap items-center gap-1 rounded-lg bg-black p-1 ring-1 ring-white/10"
                  >
                    {CAMERA_PRESET_ORDER.map((presetId) => {
                      const preset = CAMERA_PRESETS[presetId];
                      const active = activePreset === presetId;
                      return (
                        <button
                          key={presetId}
                          type="button"
                          aria-pressed={active}
                          disabled={viewMode !== '3d'}
                          onClick={() => handleSelectPreset(presetId)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                            active
                              ? 'bg-[#D32F2F] text-white'
                              : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={assembly.explodedFactor > 0.25}
                      disabled={viewMode !== '3d'}
                      onClick={handleToggleExplodedShortcut}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                        assembly.explodedFactor > 0.25
                          ? 'border-sky-400 bg-sky-400 text-slate-950'
                          : 'border-white/20 bg-black text-zinc-200 hover:border-white/40'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {assembly.explodedFactor > 0.25 ? 'Assemble' : 'Explode'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={headlightsOn}
                      disabled={viewMode !== '3d'}
                      onClick={() => setHeadlightsOn((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                        headlightsOn
                          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                          : 'border-white/20 bg-black text-zinc-300 hover:border-white/40'
                      }`}
                    >
                      <Lightbulb className="h-3 w-3" aria-hidden="true" />
                      <span>{headlightsOn ? 'Lights ON' : 'Lights OFF'}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={spinWheels}
                      disabled={viewMode !== '3d'}
                      onClick={() => setSpinWheels((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                        spinWheels
                          ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-200'
                          : 'border-white/20 bg-black text-zinc-300 hover:border-white/40'
                      }`}
                    >
                      <Disc className="h-3 w-3" aria-hidden="true" />
                      <span>{spinWheels ? 'Wheels Active' : 'Spin Wheels'}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={autoSpin3D}
                      disabled={viewMode !== '3d'}
                      onClick={() => setAutoSpin3D((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/40 whitespace-nowrap disabled:opacity-40"
                    >
                      {autoSpin3D ? (
                        <>
                          <Pause className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                          <span>Pause Spin</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          <span>Spin</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={viewMode !== '3d'}
                      onClick={handleResetView}
                      aria-label="Reset 3D camera and view"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/40 whitespace-nowrap disabled:opacity-40"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Always-Clean Bottom Bar */}
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            {/* Left: Quick Model Tabs + Studio Controls Toggle */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="tablist"
                aria-label="Flagship showroom vehicles"
                className="flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1"
              >
                {flagshipModels.map((model) => {
                  const isActive = model.id === activeVehicle.id;
                  const tabLabel = model.shortTitle
                    .replace(' Electric', '')
                    .replace('New Asia ', '');
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onSelectHeroVehicle(model.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-black'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {tabLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-expanded={studioDrawerOpen}
                onClick={() => setStudioDrawerOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition-colors hover:border-white/40 hover:text-white whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                <span>{studioDrawerOpen ? 'Hide 3D Tools' : '3D Controls'}</span>
              </button>

              {viewMode === '3d' && (
                <button
                  type="button"
                  aria-pressed={headlightsOn}
                  onClick={() => setHeadlightsOn((prev) => !prev)}
                  className={`hidden md:inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    headlightsOn
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                      : 'border-white/15 bg-black/75 text-zinc-300 hover:border-white/35'
                  }`}
                >
                  <Lightbulb className="h-3 w-3" aria-hidden="true" />
                  <span>Lights</span>
                </button>
              )}
            </div>

            {/* Center: Video-Style Downward Scroll Cue & 4-Stage Progress Dots */}
            <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-black/85 px-3.5 py-1.5">
              <span className="hidden items-center gap-1 text-[11px] font-semibold tracking-wider text-zinc-200 uppercase xl:inline-flex">
                <ChevronDown className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>{assembly.stage.label}</span>
              </span>
              <span className="hidden h-3 w-px bg-white/15 xl:block" aria-hidden="true" />
              <div
                role="group"
                aria-label="Assembly stages"
                className="flex items-center gap-1.5"
              >
                {ASSEMBLY_STAGES.map((stageItem) => {
                  const active = assembly.stageIndex === stageItem.index;
                  return (
                    <button
                      key={stageItem.index}
                      type="button"
                      aria-label={`Jump to stage ${stageItem.index + 1}: ${stageItem.label}`}
                      aria-pressed={active}
                      onClick={() => jumpToStage(stageItem.index)}
                      className={`h-2 rounded-full transition-all ${
                        active
                          ? 'w-7 bg-white'
                          : 'w-2 bg-zinc-600 hover:bg-zinc-400'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Right: Video Bottom-Right Monochrome Book Now Action */}
            <a
              href={quickBookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/95 px-4 py-1.5 text-xs font-bold text-slate-950 shadow-md transition-colors hover:bg-white whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#D32F2F]" aria-hidden="true" />
              <span>Book Now</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
