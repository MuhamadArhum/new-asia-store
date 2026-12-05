import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Check,
  Disc,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  X,
} from 'lucide-react';
import { ShowroomVehicle } from '../contexts/FirebaseContext';
import {
  CAMERA_PRESETS,
  CAMERA_PRESET_ORDER,
  CameraPresetId,
} from '../three/showroomConfig';
import { CareeraColorId } from '../utils/dealership';
import { InstallmentCalculatorPanel } from './InstallmentCalculatorPanel';
import { Showroom3DCanvas, Showroom3DHandle } from './Showroom3DCanvas';
import { VehicleImage } from './VehicleImage';

interface VehicleSpecsModalProps {
  vehicle: ShowroomVehicle | null;
  selectedCareeraColor: CareeraColorId;
  onSelectCareeraColor: (colorId: CareeraColorId) => void;
  whatsappNumber: string;
  onRequireAuth: () => void;
  onClose: () => void;
}

export function VehicleSpecsModal({
  vehicle,
  selectedCareeraColor,
  onSelectCareeraColor,
  whatsappNumber,
  onRequireAuth,
  onClose,
}: VehicleSpecsModalProps) {
  const [downPaymentPct, setDownPaymentPct] = useState(30);
  const [tenureMonths, setTenureMonths] = useState(24);
  const [inspectMode, setInspectMode] = useState<'3d' | 'photo'>('3d');
  const [exploded3D, setExploded3D] = useState(false);
  const [headlightsOn, setHeadlightsOn] = useState(true);
  const [spinWheels, setSpinWheels] = useState(false);
  const [preset, setPreset] = useState<CameraPresetId>('hero');
  const modalCanvasRef = useRef<Showroom3DHandle | null>(null);

  useEffect(() => {
    if (!vehicle) return;
    setInspectMode('3d');
    setExploded3D(false);
    setHeadlightsOn(true);
    setSpinWheels(false);
    setPreset('hero');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [vehicle, onClose]);

  if (!vehicle) {
    return null;
  }

  const activeVariant =
    vehicle.colorVariants?.find((c) => c.id === selectedCareeraColor) ??
    vehicle.colorVariants?.[0];

  const displaySrc = activeVariant?.imageSrc ?? vehicle.imageSrc;
  const displayAlt = activeVariant?.imageAlt ?? vehicle.imageAlt;
  const displaySlotId = `modal-${activeVariant?.imageSlotId ?? vehicle.imageSlotId}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="specs-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/15 bg-[#080B10] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-[#05070B] px-6 py-4">
          <div>
            <p className="text-xs font-semibold text-[#F59E0B] uppercase">
              {vehicle.categoryLabel} · {vehicle.badgeText}
            </p>
            <h2
              id="specs-modal-title"
              className="font-display text-2xl font-bold uppercase text-white"
            >
              {vehicle.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close specifications modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
          {/* Left: Interactive 3D Stage / Studio Photo, Color Switcher & Specs Table */}
          <div className="space-y-5 lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-white/15 bg-[#05070B]">
              {/* Viewport Mode Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0A0D14] px-3 py-2">
                <div
                  role="group"
                  aria-label="Modal view mode"
                  className="inline-flex items-center rounded-lg bg-slate-900 p-0.5 ring-1 ring-white/10"
                >
                  <button
                    type="button"
                    aria-pressed={inspectMode === '3d'}
                    onClick={() => setInspectMode('3d')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      inspectMode === '3d'
                        ? 'bg-[#F59E0B] text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Box className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>3D Interactive</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={inspectMode === 'photo'}
                    onClick={() => setInspectMode('photo')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      inspectMode === 'photo'
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Studio Photo</span>
                  </button>
                </div>

                {inspectMode === '3d' && (
                  <div className="flex flex-wrap items-center gap-1">
                    {CAMERA_PRESET_ORDER.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={preset === id}
                        onClick={() => {
                          setPreset(id);
                          modalCanvasRef.current?.setPreset(id);
                        }}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                          preset === id
                            ? 'bg-[#D32F2F] text-white'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {CAMERA_PRESETS[id].label}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={headlightsOn}
                      onClick={() => setHeadlightsOn((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        headlightsOn
                          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <Lightbulb className="h-3 w-3" aria-hidden="true" />
                      <span>Lights</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={spinWheels}
                      onClick={() => setSpinWheels((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        spinWheels
                          ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      <Disc className="h-3 w-3" aria-hidden="true" />
                      <span>Wheels</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={exploded3D}
                      onClick={() => setExploded3D((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        exploded3D
                          ? 'border-[#F59E0B] bg-[#F59E0B] text-slate-950'
                          : 'border-slate-700 bg-slate-900 text-slate-200'
                      }`}
                    >
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      <span>Explode</span>
                    </button>
                  </div>
                )}
              </div>

              {inspectMode === '3d' ? (
                <div className="h-[280px] w-full sm:h-[310px]">
                  <Showroom3DCanvas
                    ref={modalCanvasRef}
                    vehicleId={vehicle.id}
                    careeraColor={selectedCareeraColor}
                    vehicleLabel={vehicle.shortTitle}
                    exploded={exploded3D}
                    autoSpin
                    headlightsOn={headlightsOn}
                    spinWheels={spinWheels}
                    wideHeroOffset={false}
                    onWebGLUnsupported={() => setInspectMode('photo')}
                  />
                </div>
              ) : (
                <div className="bg-slate-100">
                  <VehicleImage
                    slotId={displaySlotId}
                    src={displaySrc}
                    alt={displayAlt}
                    fit={vehicle.imageFit ?? 'cover'}
                  />
                </div>
              )}
            </div>

            {vehicle.colorVariants && vehicle.colorVariants.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Select Body Finish
                  </span>
                  <span className="text-xs font-semibold text-[#F59E0B]">
                    {activeVariant?.name}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {vehicle.colorVariants.map((variant) => {
                    const isSelected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectCareeraColor(variant.id)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ${
                          isSelected
                            ? 'border-[#F59E0B] bg-slate-800 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span
                          className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/50"
                          style={{
                            background: `linear-gradient(135deg, ${variant.swatchHex} 60%, ${variant.accentHex} 60%)`,
                          }}
                          aria-hidden="true"
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 text-white" />}
                        </span>
                        <span>{variant.name}</span>
                      </button>
                    );
                  })}
                </div>
                {activeVariant?.forkNote && (
                  <p className="mt-2 text-xs text-slate-400">
                    {activeVariant.forkNote}
                  </p>
                )}
              </div>
            )}

            {/* Full Technical Specifications Table */}
            <div>
              <h3 className="font-display text-lg font-bold tracking-wide uppercase text-white">
                Technical Specifications
              </h3>
              <dl className="mt-2.5 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#0F172A]">
                {vehicle.specs.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-1 px-4 py-2 sm:grid-cols-12 sm:gap-4"
                  >
                    <dt className="text-xs font-semibold text-slate-400 sm:col-span-5">
                      {row.label}
                    </dt>
                    <dd className="text-xs font-semibold text-slate-100 sm:col-span-7">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Right: Live PKR Installment Estimator */}
          <div className="lg:col-span-6">
            <InstallmentCalculatorPanel
              vehicle={vehicle}
              variantName={activeVariant?.name}
              downPaymentPct={downPaymentPct}
              onDownPaymentChange={setDownPaymentPct}
              tenureMonths={tenureMonths}
              onTenureChange={setTenureMonths}
              whatsappNumber={whatsappNumber}
              onRequireAuth={onRequireAuth}
              compact
            />
          </div>
        </div>
      </div>
    </div>
  );
}
