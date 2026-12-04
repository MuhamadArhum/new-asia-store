import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatFirebaseAuthError,
  isValidFirestoreDocId,
  sanitizeBookingCreate,
  sanitizeDealershipSettings,
  sanitizeUserProfileCreate,
} from './firebaseHelpers';

test('isValidFirestoreDocId enforces blueprint ID regex and length', () => {
  assert.equal(isValidFirestoreDocId('careera-250'), true);
  assert.equal(isValidFirestoreDocId('user_123_ABC'), true);
  assert.equal(isValidFirestoreDocId('invalid/slash'), false);
  assert.equal(isValidFirestoreDocId('a'.repeat(129)), false);
});

test('sanitizeUserProfileCreate enforces customer role and omits empty optional PII fields', () => {
  const result = sanitizeUserProfileCreate({
    uid: 'uid_abc_123',
    displayName: '  Ahsan Ali  ',
    email: 'ahsan@example.com',
    phone: '',
    city: 'Lahore',
  });
  assert.equal(result.role, 'customer');
  assert.equal(result.displayName, 'Ahsan Ali');
  assert.equal('phone' in result, false);
  assert.equal(result.city, 'Lahore');
});

test('sanitizeBookingCreate truncates strings to blueprint limits and forces pending status', () => {
  const payload = sanitizeBookingCreate(
    'uid_123',
    {
      customerName: 'X'.repeat(120),
      phone: '0300-1234567',
      city: 'Lahore',
      vehicleId: 'careera-250',
      careeraColorId: 'green',
      purpose: 'Commercial Fleet',
    },
    'New Asia CAREERA 250CC',
  );
  assert.equal(payload.status, 'pending');
  assert.equal(payload.customerName.length, 80);
  assert.equal(payload.purpose, 'Commercial Fleet');
});

test('sanitizeDealershipSettings validates WhatsApp number and clamps markup rate', () => {
  const bad = sanitizeDealershipSettings({
    whatsappNumber: '1234',
    annualMarkupRate: 0.16,
  });
  assert.equal(bad.valid, false);

  const good = sanitizeDealershipSettings({
    whatsappNumber: '0300-9876543',
    annualMarkupRate: 0.9,
    showroomNotice: 'Eid booking open',
  });
  assert.equal(good.valid, true);
  assert.equal(good.payload?.whatsappNumber, '923009876543');
  assert.equal(good.payload?.annualMarkupRate, 0.6);
});

test('formatFirebaseAuthError surfaces helpful message for Email/Password disabled error', () => {
  const msg = formatFirebaseAuthError({ code: 'auth/operation-not-allowed' });
  assert.ok(msg.includes('Firebase Console'));
});
