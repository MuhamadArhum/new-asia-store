import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Image as ImageIcon,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import {
  CAMERA_PRESETS,
  CAMERA_PRESET_ORDER,
  CameraPresetId,
} from '../three/showroomConfig';
import { CareeraColorId, formatPKR } from '../utils/dealership';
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
  const { vehicles, dealershipSettings } = useFirebase();
  const canvasRef = useRef<Showroom3DHandle | null>(null);

  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [exploded3D, setExploded3D] = useState(false);
  const [autoSpin3D, setAutoSpin3D] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [dockExpanded, setDockExpanded] = useState(true);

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
        setDockExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
    setExploded3D(false);
    canvasRef.current?.resetView();
  };

  return (
    <section
      id="top"
      data-testid="hero-showroom-stage"
      data-exploded={exploded3D ? 'true' : 'false'}
      data-active-vehicle={activeVehicle.id}
      className="relative overflow-hidden border-b border-slate-800 bg-[#070B14] text-white lg:min-h-[700px]"
    >
      {dealershipSettings.showroomNotice && (
        <div className="relative z-20 border-b border-amber-500/25 bg-amber-950/90 px-4 py-1.5 text-center text-xs font-semibold text-amber-200">
          {dealershipSettings.showroomNotice}
        </div>
      )}

      {/* Full-Bleed WebGL 3D Pavilion on Desktop, Dedicated Clean Stage on Mobile */}
      <div className="relative h-[320px] w-full border-b border-slate-800/80 bg-[#070b14] sm:h-[380px] lg:absolute lg:inset-0 lg:z-0 lg:h-full lg:border-b-0">
        {viewMode === '3d' ? (
          <Showroom3DCanvas
            ref={canvasRef}
            vehicleId={activeVehicle.id}
            careeraColor={selectedCareeraColor}
            vehicleLabel={activeVehicle.shortTitle}
            exploded={exploded3D}
            autoSpin={autoSpin3D}
            wideHeroOffset
            paused={paused3D}
            onWebGLUnsupported={() => setViewMode('photo')}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#070B14] px-4 py-6 lg:justify-end lg:pr-16">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl">
              <VehicleImage
                slotId={displaySlotId}
                src={displaySrc}
                alt={displayAlt}
                fit={activeVehicle.imageFit ?? 'cover'}
              />
            </div>
          </div>
        )}
      </div>

      {/* Desktop Left Readability Scrim (never blocks pointer events to the 3D canvas) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block lg:absolute lg:inset-y-0 lg:left-0 lg:z-[4] lg:w-[52%] lg:bg-gradient-to-r lg:from-[#070B14] lg:via-[#070B14]/88 lg:to-transparent"
      />

      {/* Editorial Foreground Content + Active Model Telemetry */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-6 pb-6 sm:px-6 lg:pointer-events-none lg:px-8 lg:pt-10 lg:pb-36">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:pointer-events-auto lg:max-w-[500px]"
        >
          <p className="text-xs font-bold tracking-[0.18em] text-[#F59E0B] uppercase">
            Unveiling a Spectrum of Innovation · 3D Pavilion
          </p>

          <h1
            className="mt-2.5 font-display font-bold uppercase tracking-tight text-white"
            style={{
              fontSize: 'clamp(1.95rem, 3.2vw, 2.95rem)',
              lineHeight: 1.06,
              textWrap: 'balance',
            }}
          >
            Powering Pakistan&apos;s Roads — From Commercial Mobility to Extreme
            Adventure.
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            Drag to orbit, explode engineering assemblies, switch finishes, and
            inspect all 8 New Asia &amp; Ramza vehicles with live PKR
            installment planning.
          </p>

          {/* Compact Active Model Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeVehicle.id}-${activeVariant?.id ?? 'std'}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="mt-4 rounded-xl border border-slate-700/80 bg-[#0B1221]/92 p-3.5 shadow-lg"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#F59E0B] uppercase">
                    {activeVehicle.categoryLabel} · {activeVehicle.badgeText}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold tracking-wide uppercase text-white">
                    {activeVehicle.shortTitle}
                  </h2>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    {activeVehicle.priceNote}
                  </p>
                  <p className="font-mono text-base font-semibold text-white tabular-nums">
                    {formatPKR(activeVehicle.pricePkr)}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-slate-800 pt-2.5">
                {activeVehicle.heroMetrics.map((metric) => (
                  <div key={metric.label} className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 truncate">
                      {metric.label}
                    </p>
                    <p className="text-xs font-semibold text-slate-100 truncate">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <a
              href="#vehicles"
              className="inline-flex items-center gap-2 rounded-lg bg-[#D32F2F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B71C1C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
            >
              <span>Explore 3D Lineup</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <a
              href="#installment-plan"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-slate-400 hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
            >
              <Calculator className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>PKR Calculator</span>
            </a>

            <button
              type="button"
              onClick={() => onInspectVehicle(activeVehicle)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
            >
              <span>Full Specs</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Unified Collapsible Bottom 3D Control Dock (per threejs/SKILL.md §5) */}
      <div className="relative z-20 mx-auto max-w-[940px] px-3 pb-4 lg:absolute lg:bottom-4 lg:left-1/2 lg:w-[min(940px,94vw)] lg:-translate-x-1/2 lg:px-0 lg:pb-0">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockExpanded((prev) => !prev)}
            aria-expanded={dockExpanded}
            aria-label={dockExpanded ? 'Hide 3D controls' : 'Show 3D controls'}
            className="inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-700 bg-[#090F1D]/95 px-3.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B]"
          >
            {dockExpanded ? (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Hide Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Show 3D Controls</span>
              </>
            )}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {dockExpanded && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-slate-700/90 bg-[#090F1D]/95 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.65)] sm:p-3"
            >
              {/* Row 1: Flagships, All-8 Model Selector & 3D/Photo Switch */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Flagship showroom vehicles"
                  className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-900 p-1 ring-1 ring-white/10"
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
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B] ${
                          isActive
                            ? 'bg-[#D32F2F] text-white shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {tabLabel}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="hero-all-model-select" className="sr-only">
                    Switch 3D showroom model
                  </label>
                  <select
                    id="hero-all-model-select"
                    value={activeVehicle.id}
                    onChange={(e) => onSelectHeroVehicle(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#F59E0B] focus:outline-none"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        3D: {v.shortTitle}
                      </option>
                    ))}
                  </select>

                  <div
                    role="group"
                    aria-label="Showroom view mode"
                    className="inline-flex items-center rounded-lg bg-slate-900 p-0.5 ring-1 ring-white/10 shrink-0"
                  >
                    <button
                      type="button"
                      aria-pressed={viewMode === '3d'}
                      onClick={() => setViewMode('3d')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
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
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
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
              </div>

              {/* Row 2: Camera Presets, Exploded 3D, Auto-Spin, Reset & Careera Swatches */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="3D camera viewpoints"
                    className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-900 p-1"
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
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors disabled:opacity-45 ${
                            active
                              ? 'bg-[#D32F2F] text-white'
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    aria-pressed={exploded3D}
                    disabled={viewMode !== '3d'}
                    onClick={() => setExploded3D((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-45 ${
                      exploded3D
                        ? 'border-[#F59E0B] bg-[#F59E0B] text-slate-950'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{exploded3D ? 'Assembled' : 'Exploded 3D'}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={autoSpin3D}
                    disabled={viewMode !== '3d'}
                    onClick={() => setAutoSpin3D((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-45"
                  >
                    {autoSpin3D ? (
                      <>
                        <Pause className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                        <span>Pause Spin</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        <span>Auto-Spin</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={viewMode !== '3d'}
                    onClick={handleResetView}
                    aria-label="Reset 3D camera and view"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-slate-500 disabled:opacity-45"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Live Careera Finish Swatches */}
                {activeVehicle.colorVariants && (
                  <div
                    role="group"
                    aria-label="Hero 3D color selector"
                    className="flex items-center gap-2 rounded-lg bg-slate-900 px-2.5 py-1 ring-1 ring-white/10"
                  >
                    <span className="text-[11px] font-semibold text-slate-400">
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
                              ? 'scale-110 border-white ring-2 ring-[#F59E0B]/60'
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
