import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingMessage,
  buildInstallmentPlanMessage,
  buildWhatsAppUrl,
  calculateInstallmentPlan,
  formatPKR,
  normalizeWhatsAppNumber,
  validateBookingForm,
} from './dealership';

test('normalizeWhatsAppNumber handles Pakistani formats accurately', () => {
  assert.deepEqual(normalizeWhatsAppNumber('923001234567'), {
    valid: true,
    normalized: '923001234567',
  });

  assert.deepEqual(normalizeWhatsAppNumber('0300-1234567'), {
    valid: true,
    normalized: '923001234567',
  });

  assert.deepEqual(normalizeWhatsAppNumber('+92 321 9876543'), {
    valid: true,
    normalized: '923219876543',
  });

  const invalid = normalizeWhatsAppNumber('12345');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);
});

test('calculateInstallmentPlan clamps inputs and computes PKR installments', () => {
  const plan = calculateInstallmentPlan(1_000_000, 30, 12, 0.16);
  assert.equal(plan.downPaymentPct, 30);
  assert.equal(plan.downPaymentAmount, 300_000);
  assert.equal(plan.financedPrincipal, 700_000);
  assert.equal(plan.totalMarkup, 112_000);
  assert.equal(plan.totalPayable, 812_000);
  assert.equal(plan.monthlyInstallment, 67_667);

  const clampedLow = calculateInstallmentPlan(500_000, 5, 24, 0.16);
  assert.equal(clampedLow.downPaymentPct, 20);
  assert.equal(clampedLow.downPaymentAmount, 100_000);

  const clampedHigh = calculateInstallmentPlan(500_000, 95, 6, 0.16);
  assert.equal(clampedHigh.downPaymentPct, 70);
  assert.equal(clampedHigh.downPaymentAmount, 350_000);
});

test('validateBookingForm catches missing/invalid fields and accepts valid Pakistani numbers', () => {
  const emptyErrors = validateBookingForm({
    customerName: '',
    phone: '',
    city: '',
    vehicleId: '',
    careeraColorId: 'red',
    purpose: 'Personal',
  });
  assert.ok(emptyErrors.customerName);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.city);
  assert.ok(emptyErrors.vehicleId);

  const validErrors = validateBookingForm({
    customerName: 'Usman Tariq',
    phone: '0301-7765432',
    city: 'Lahore',
    vehicleId: 'careera-250',
    careeraColorId: 'green',
    purpose: 'Commercial Fleet',
  });
  assert.deepEqual(validErrors, {});
});

test('buildWhatsAppUrl encodes messages and falls back safely on invalid numbers', () => {
  const url = buildWhatsAppUrl('0321-1112233', 'Hello New Asia');
  assert.equal(url, 'https://wa.me/923211112233?text=Hello%20New%20Asia');

  const fallback = buildWhatsAppUrl('invalid', 'Test');
  assert.ok(fallback.startsWith('https://wa.me/923001234567?text=Test'));
});

test('message builders include PKR figures and booking details', () => {
  const plan = calculateInstallmentPlan(1_150_000, 40, 24, 0.16);
  const planMsg = buildInstallmentPlanMessage(
    'New Asia CAREERA 250CC',
    'Crimson Red & Matte Grey',
    plan,
  );
  assert.ok(planMsg.includes('New Asia CAREERA 250CC'));
  assert.ok(planMsg.includes('Crimson Red & Matte Grey'));
  assert.ok(planMsg.includes(formatPKR(plan.monthlyInstallment)));

  const bookingMsg = buildBookingMessage(
    {
      customerName: 'Bilal Ahmed',
      phone: '0300-1234567',
      city: 'Faisalabad',
      vehicleId: 'ramza-zs200zk',
      careeraColorId: 'red',
      purpose: 'Commercial Fleet',
    },
    'New Asia RAMZA ZS200ZK',
  );
  assert.ok(bookingMsg.includes('Bilal Ahmed'));
  assert.ok(bookingMsg.includes('Faisalabad'));
  assert.ok(bookingMsg.includes('Commercial Fleet'));
});
