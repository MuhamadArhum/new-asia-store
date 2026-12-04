# Firestore Security Specification — NEW ASIA VEHICLE

## 1. Data Invariants
1. **Identity Integrity & PII Isolation**: A `/users/{userId}` document contains PII (`email`, `phone`, `city`) and may only be read (`get`/`list`) by its owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`).
2. **No Self-Assigned Admin Privileges**: During registration (`/users/{userId}` `create`), `role` MUST be `'customer'`, and users cannot update `role` or `uid`. Only an existing admin can write `/admins/{userId}` or elevate a user's `role`.
3. **Email Verification Enforcement**: All authenticated writes require `request.auth.token.email_verified == true` (except reading public showroom catalog/settings).
4. **Booking Ownership & Workflow Locking**: A `/bookings/{bookingId}` document must have `userId == request.auth.uid` and `status == 'pending'` on creation (`adminNotes` cannot be forged on creation). Customers may only cancel their own `'pending'` booking (`status: 'cancelled'`); once `'completed'` or `'cancelled'`, only `isAdmin()` may modify it.
5. **Installment Request Integrity**: An `/installmentRequests/{requestId}` document must belong to `request.auth.uid`, enforce valid PKR ranges (`downPaymentPct` 20..70, `tenureMonths` in `[6, 12, 18, 24, 36]`, positive prices), and start with `status == 'submitted'`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`, and `createdAt` + `userId` are immutable after creation.
7. **Admin-Only Catalog & Dealership Settings**: `/vehicles/{vehicleId}` and `/settings/dealership` are publicly readable (non-PII showroom data), but writes are restricted strictly to `isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Registration**: `POST /users/attackerUid` with `{ role: "admin" }` -> **MUST DENY**.
2. **Role Escalation Update**: `PATCH /users/customerUid` with `{ role: "admin" }` -> **MUST DENY**.
3. **Shadow Ghost Field Injection**: `POST /bookings/b1` with all valid fields plus `{ isApproved: true }` -> **MUST DENY** (`keys().hasOnly(...)`).
4. **Email Spoofing Without Verification**: Auth token `{ email: "muhamadarhum425@gmail.com", email_verified: false }` accessing `/bookings` -> **MUST DENY**.
5. **PII Blanket Read**: Customer A attempting `get /users/customerB` or `list /users` -> **MUST DENY**.
6. **Cross-Tenant Booking Read/List**: Customer A running `list /bookings` without owner filter or `get /bookings/customerB_booking` -> **MUST DENY**.
7. **Identity Spoofing on Create**: Customer A creating `/bookings/b2` with `{ userId: "victimUid" }` -> **MUST DENY**.
8. **State Shortcutting on Create**: Customer creating `/bookings/b3` with `{ status: "completed" }` -> **MUST DENY**.
9. **Terminal State Tampering**: Customer updating a `'completed'` booking back to `'pending'` -> **MUST DENY**.
10. **Forged Timestamp**: Payload with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> **MUST DENY**.
11. **ID Poisoning / Denial of Wallet**: 1,500-character document ID `/bookings/aaaa...` or 50KB `customerName` -> **MUST DENY**.
12. **Unauthorized Pricing Mutation**: Non-admin customer updating `/vehicles/careera-250` `{ pricePkr: 1 }` or `/settings/dealership` `{ whatsappNumber: "923999999999" }` -> **MUST DENY**.
