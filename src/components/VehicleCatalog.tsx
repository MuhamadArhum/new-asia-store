import { useState } from 'react';
import { Check, MessageCircle, SlidersHorizontal } from 'lucide-react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import {
  CareeraColorId,
  VehicleCategory,
  buildVehicleInquiryMessage,
  buildWhatsAppUrl,
  formatPKR,
} from '../utils/dealership';
import { InstallmentCalculatorPanel } from './InstallmentCalculatorPanel';
import { VehicleImage } from './VehicleImage';

interface VehicleCatalogProps {
  activeCategory: VehicleCategory;
  onCategoryChange: (category: VehicleCategory) => void;
  selectedCareeraColor: CareeraColorId;
  onSelectCareeraColor: (colorId: CareeraColorId) => void;
  whatsappNumber: string;
  onOpenSpecsModal: (vehicle: ShowroomVehicle) => void;
  onRequireAuth: () => void;
}

const FILTER_TABS: { id: VehicleCategory; label: string }[] = [
  { id: 'all', label: 'All Vehicles' },
  { id: 'commercial', label: 'Commercial Rickshaws' },
  { id: 'electric', label: 'Electric Mobility' },
  { id: 'adventure', label: 'Adventure Motorcycles' },
];

export function VehicleCatalog({
  activeCategory,
  onCategoryChange,
  selectedCareeraColor,
  onSelectCareeraColor,
  whatsappNumber,
  onOpenSpecsModal,
  onRequireAuth,
}: VehicleCatalogProps) {
  const { vehicles } = useFirebase();
  const [plannerVehicleId, setPlannerVehicleId] = useState<string>('careera-250');
  const [inlineDownPct, setInlineDownPct] = useState<number>(30);
  const [inlineTenure, setInlineTenure] = useState<number>(24);

  const visibleVehicles =
    activeCategory === 'all'
      ? vehicles
      : vehicles.filter((v) => v.category === activeCategory);

  const plannerVehicle =
    vehicles.find((v) => v.id === plannerVehicleId) ?? vehicles[0];

  const plannerVariant =
    plannerVehicle.id === 'careera-250'
      ? plannerVehicle.colorVariants?.find((c) => c.id === selectedCareeraColor) ??
        plannerVehicle.colorVariants?.[0]
      : undefined;

  return (
    <>
      <section id="vehicles" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-[#D32F2F] uppercase">
                2026 Official Showroom Lineup
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase text-[#0F172A] sm:text-4xl">
                Built for Commerce, Electric Efficiency &amp; Adventure
              </h2>
            </div>

            {/* Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter vehicles by category"
              className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onCategoryChange(tab.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                      isActive
                        ? 'bg-[#0F172A] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Vehicle Cards Grid */}
          <div
            data-testid="vehicle-catalog-grid"
            className={`mt-10 grid grid-cols-1 gap-7 ${
              visibleVehicles.length === 1
                ? 'mx-auto max-w-xl'
                : visibleVehicles.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {visibleVehicles.map((vehicle) => {
              const activeVariant =
                vehicle.colorVariants?.find(
                  (c) => c.id === selectedCareeraColor,
                ) ?? vehicle.colorVariants?.[0];

              const slotId = activeVariant?.imageSlotId ?? vehicle.imageSlotId;
              const imgSrc = activeVariant?.imageSrc ?? vehicle.imageSrc;
              const imgAlt = activeVariant?.imageAlt ?? vehicle.imageAlt;

              const inquiryMessage = buildVehicleInquiryMessage(
                vehicle.name,
                activeVariant?.name,
              );
              const inquiryUrl = buildWhatsAppUrl(whatsappNumber, inquiryMessage);

              const badgeColorClass =
                vehicle.badgeTone === 'crimson'
                  ? 'text-[#D32F2F]'
                  : vehicle.badgeTone === 'emerald'
                    ? 'text-emerald-700'
                    : 'text-amber-700';

              return (
                <article
                  key={vehicle.id}
                  data-testid={`vehicle-card-${vehicle.id}`}
                  className="showroom-card-lift flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_-14px_rgba(15,23,42,0.12)] hover:border-slate-300 hover:shadow-[0_20px_40px_-15px_rgba(15,23,42,0.18)]"
                >
                  {/* Image Slot Container (4:3) */}
                  <div className="border-b border-slate-100 bg-slate-50">
                    <VehicleImage
                      slotId={slotId}
                      src={imgSrc}
                      alt={imgAlt}
                      fit="cover"
                    />
                  </div>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col p-6">
                    {/* Unboxed Clean Typographic Metadata */}
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <div className="flex items-center gap-2 text-slate-500">
                        <span>{vehicle.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className={badgeColorClass}>{vehicle.badgeText}</span>
                      </div>
                      {!vehicle.inStock && (
                        <span className="text-xs font-semibold text-slate-500">
                          Booking Waitlist
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-bold tracking-tight uppercase text-[#0F172A]">
                      {vehicle.name}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-slate-600">
                      {vehicle.tagline}
                    </p>

                    <div className="mt-4 flex items-baseline justify-between border-y border-slate-100 py-3">
                      <span className="text-xs font-medium text-slate-500">
                        {vehicle.priceNote}
                      </span>
                      <span className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                        {formatPKR(vehicle.pricePkr)}
                      </span>
                    </div>

                    {/* Color Variant Switcher for CAREERA 250CC */}
                    {vehicle.colorVariants && vehicle.colorVariants.length > 0 && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700">
                            Color Finish:
                          </span>
                          <span className="text-xs font-medium text-slate-600">
                            {activeVariant?.name}
                          </span>
                        </div>
                        <div
                          role="group"
                          aria-label="Select CAREERA 250CC color variant"
                          className="mt-2 flex items-center gap-2.5"
                        >
                          {vehicle.colorVariants.map((variant) => {
                            const isSelected = variant.id === activeVariant?.id;
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                aria-label={`Select color ${variant.name}`}
                                aria-pressed={isSelected}
                                onClick={() => onSelectCareeraColor(variant.id)}
                                className={`group relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                                  isSelected
                                    ? 'scale-105 border-[#0F172A] ring-2 ring-[#D32F2F]/30'
                                    : 'border-slate-300 hover:scale-105'
                                }`}
                                style={{
                                  background: `linear-gradient(135deg, ${variant.swatchHex} 60%, ${variant.accentHex} 60%)`,
                                }}
                              >
                                {isSelected && (
                                  <Check
                                    className="h-4 w-4 text-white drop-shadow"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {activeVariant?.forkNote && (
                          <p className="mt-1.5 text-xs text-slate-500">
                            {activeVariant.forkNote}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Key Highlights */}
                    <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-700">
                      {vehicle.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D32F2F]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Card Action Buttons */}
                    <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => onOpenSpecsModal(vehicle)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Full Specs</span>
                      </button>

                      <a
                        href={inquiryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D32F2F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B71C1C] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inquire on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Inline PKR Installment Planner Section (#installment-plan) */}
      <section
        id="installment-plan"
        className="border-y border-slate-200 bg-[#F8FAFC] py-16 sm:py-20"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-[0.16em] text-[#D32F2F] uppercase">
              Dealership Financing Estimator
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase text-[#0F172A] sm:text-4xl">
              Plan Your Monthly PKR Installment
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Select a New Asia model below to calculate estimated monthly
              installments with 20% to 70% down payment across 6 to 36-month
              dealership tenures.
            </p>

            <div className="mt-6 space-y-2.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Choose Vehicle Model
              </span>
              {vehicles.map((v) => {
                const isSelected = v.id === plannerVehicle.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setPlannerVehicleId(v.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                      isSelected
                        ? 'border-[#D32F2F] bg-white shadow-sm ring-1 ring-[#D32F2F]/20'
                        : 'border-slate-200 bg-white/70 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-display text-base font-bold uppercase text-[#0F172A]">
                        {v.shortTitle}
                      </p>
                      <p className="text-xs text-slate-500">{v.categoryLabel}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                      {formatPKR(v.pricePkr)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <InstallmentCalculatorPanel
              vehicle={plannerVehicle}
              variantName={plannerVariant?.name}
              downPaymentPct={inlineDownPct}
              onDownPaymentChange={setInlineDownPct}
              tenureMonths={inlineTenure}
              onTenureChange={setInlineTenure}
              whatsappNumber={whatsappNumber}
              onRequireAuth={onRequireAuth}
            />
          </div>
        </div>
      </section>
    </>
  );
}
