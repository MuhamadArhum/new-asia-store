import { useState } from 'react';
import { Box, Check, MessageCircle, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import {
  CareeraColorId,
  VehicleCategory,
  buildVehicleInquiryMessage,
  buildWhatsAppUrl,
  formatPKR,
} from '../utils/dealership';
import { InstallmentCalculatorPanel } from './InstallmentCalculatorPanel';
import { Tilt3DCard } from './Tilt3DCard';
import { VehicleImage } from './VehicleImage';

interface VehicleCatalogProps {
  activeCategory: VehicleCategory;
  onCategoryChange: (category: VehicleCategory) => void;
  selectedCareeraColor: CareeraColorId;
  onSelectCareeraColor: (colorId: CareeraColorId) => void;
  whatsappNumber: string;
  onOpenSpecsModal: (vehicle: ShowroomVehicle) => void;
  onViewIn3D: (vehicleId: string) => void;
  onRequireAuth: () => void;
}

const FILTER_TABS: { id: VehicleCategory; label: string }[] = [
  { id: 'all', label: 'All Vehicles' },
  { id: 'scooter', label: 'Electric Scooters' },
  { id: 'commercial', label: 'Commercial Rickshaws' },
  { id: 'electric', label: 'Electric Mobility' },
  { id: 'adventure', label: 'Adventure Bikes' },
];

export function VehicleCatalog({
  activeCategory,
  onCategoryChange,
  selectedCareeraColor,
  onSelectCareeraColor,
  whatsappNumber,
  onOpenSpecsModal,
  onViewIn3D,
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
      <section
        id="vehicles"
        className="relative overflow-hidden border-b border-slate-200 bg-white py-16 text-[#0F172A] sm:py-20"
      >
        {/* Subtle 3D Perspective Floor Grid Transition */}
        <div
          aria-hidden="true"
          className="showroom-floor-perspective pointer-events-none absolute inset-x-0 top-0 h-28 opacity-55"
        >
          <div className="showroom-floor-grid h-40 w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-8 xl:flex-row xl:items-end">
            <motion.div
              initial={{ opacity: 0.96, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.02 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-xs font-bold tracking-[0.16em] text-[#D32F2F] uppercase">
                2026 Official 3D Showroom Lineup
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase text-[#0F172A] sm:text-4xl">
                Built for Commerce, Electric Efficiency &amp; Adventure
              </h2>
            </motion.div>

            {/* Category Filter Tabs with Sliding Active Pill */}
            <div
              role="tablist"
              aria-label="Filter vehicles by category"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1.5 xl:shrink-0"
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
                    className={`relative rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                      isActive ? 'text-white' : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="catalog-category-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#D32F2F] shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive 3D Spatial Cards Grid */}
          <div
            data-testid="vehicle-catalog-grid"
            className={`showroom-card-perspective mt-10 grid grid-cols-1 gap-7 ${
              visibleVehicles.length === 1
                ? 'mx-auto max-w-xl'
                : visibleVehicles.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {visibleVehicles.map((vehicle, index) => {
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
                <motion.div
                  key={vehicle.id}
                  initial={{ opacity: 0.96, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(index * 0.03, 0.12),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="showroom-card-perspective h-full"
                >
                  <Tilt3DCard
                    as="article"
                    data-testid={`vehicle-card-${vehicle.id}`}
                    maxTilt={6}
                    className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_14px_34px_-16px_rgba(15,23,42,0.16)] transition-colors hover:border-slate-300"
                  >
                    {/* Elevated 3D Image Pedestal */}
                    <div className="spatial-depth-md relative border-b border-slate-200 bg-[#F8FAFC]">
                      <VehicleImage
                        slotId={slotId}
                        src={imgSrc}
                        alt={imgAlt}
                        fit={vehicle.imageFit ?? 'cover'}
                      />
                      <button
                        type="button"
                        onClick={() => onViewIn3D(vehicle.id)}
                        aria-label={`Inspect ${vehicle.shortTitle} in 3D showroom`}
                        className="spatial-depth-lg absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#0F172A]/90 px-3 py-1.5 text-[11px] font-semibold text-white shadow-md ring-1 ring-white/25 transition-colors hover:bg-[#D32F2F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
                      >
                        <Box className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                        <span>3D View</span>
                      </button>
                    </div>

                    {/* Card Content */}
                    <div className="spatial-depth-sm flex flex-1 flex-col p-6">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <div className="flex items-center gap-2 text-slate-500">
                          <span>{vehicle.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className={badgeColorClass}>
                            {vehicle.badgeText}
                          </span>
                        </div>
                        {!vehicle.inStock && (
                          <span className="text-xs font-semibold text-amber-700">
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

                      <div className="mt-4 flex items-baseline justify-between border-y border-slate-200 py-3">
                        <span className="text-xs font-medium text-slate-500">
                          {vehicle.priceNote}
                        </span>
                        <span className="font-mono text-base font-semibold text-[#D32F2F] tabular-nums">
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
                            <span className="text-xs font-medium text-slate-500">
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
                                      ? 'scale-105 border-[#0F172A] ring-2 ring-[#D32F2F]/35'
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
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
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
                  </Tilt3DCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Inline PKR Installment Planner Section (#installment-plan) */}
      <section
        id="installment-plan"
        className="overflow-x-clip border-b border-slate-200 bg-[#F8FAFC] py-16 text-[#0F172A] sm:py-20"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0.96, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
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

            <div className="mt-6">
              <span className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Choose Vehicle Model
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {vehicles.map((v) => {
                  const isSelected = v.id === plannerVehicle.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setPlannerVehicleId(v.id)}
                      className={`flex flex-col justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                        isSelected
                          ? 'border-[#D32F2F] bg-white shadow-md ring-1 ring-[#D32F2F]/30'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="font-display text-sm font-bold uppercase text-[#0F172A]">
                          {v.shortTitle}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {v.categoryLabel}
                        </p>
                      </div>
                      <span className="mt-1.5 font-mono text-xs font-semibold text-[#D32F2F] tabular-nums">
                        {formatPKR(v.pricePkr)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0.96, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="showroom-card-perspective lg:col-span-7"
          >
            <Tilt3DCard maxTilt={2.5} className="rounded-2xl">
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
            </Tilt3DCard>
          </motion.div>
        </div>
      </section>
    </>
  );
}
