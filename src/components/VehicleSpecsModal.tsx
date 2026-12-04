import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ShowroomVehicle } from '../contexts/FirebaseContext';
import { CareeraColorId } from '../utils/dealership';
import { InstallmentCalculatorPanel } from './InstallmentCalculatorPanel';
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

  useEffect(() => {
    if (!vehicle) return;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="text-xs font-semibold text-[#D32F2F] uppercase">
              {vehicle.categoryLabel} · {vehicle.badgeText}
            </p>
            <h2
              id="specs-modal-title"
              className="font-display text-2xl font-bold uppercase text-[#0F172A]"
            >
              {vehicle.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close specifications modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
          {/* Left: Vehicle Photo, Color Switcher & Specs Table */}
          <div className="space-y-5 lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <VehicleImage
                slotId={displaySlotId}
                src={displaySrc}
                alt={displayAlt}
                fit="cover"
              />
            </div>

            {vehicle.colorVariants && vehicle.colorVariants.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Select Body Finish
                  </span>
                  <span className="text-xs font-semibold text-[#0F172A]">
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
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                          isSelected
                            ? 'border-[#0F172A] bg-[#0F172A] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
                  <p className="mt-2 text-xs text-slate-600">
                    {activeVariant.forkNote}
                  </p>
                )}
              </div>
            )}

            {/* Full Technical Specifications Table */}
            <div>
              <h3 className="font-display text-lg font-bold tracking-wide uppercase text-[#0F172A]">
                Technical Specifications
              </h3>
              <dl className="mt-2.5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {vehicle.specs.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-1 px-4 py-2 sm:grid-cols-12 sm:gap-4"
                  >
                    <dt className="text-xs font-semibold text-slate-500 sm:col-span-5">
                      {row.label}
                    </dt>
                    <dd className="text-xs font-semibold text-[#0F172A] sm:col-span-7">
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
