/**
 * Payload-First Security TDD Test Suite (Dirty Dozen Verification)
 * Run against Firebase Emulator Suite when testing locally with @firebase/rules-unit-testing.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: 'applications' | 'verifications' | 'admins';
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Approval on Create',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      applicantUid: 'user_abc',
      fullName: 'Attacker Self Approve',
      email: 'attacker@example.com',
      phone: '+966500000001',
      city: 'Riyadh',
      organization: '',
      nationalIdLast4: '',
      membershipType: 'Standard Membership',
      feeAmount: 50,
      currency: 'SR',
      paymentMethod: 'Cash',
      paymentReference: '',
      paymentStatus: 'paid',
      status: 'approved',
      membershipId: 'MTH-2026-ABCDEF',
      adminNote: '',
      approvedBy: 'user_abc',
      expiresAtIso: '2027-12-04',
    },
  },
  {
    id: 2,
    name: 'Self-Paid Spoof on Create',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      applicantUid: 'user_abc',
      status: 'pending',
      paymentStatus: 'paid',
      feeAmount: 50,
      currency: 'SR',
    },
  },
  {
    id: 3,
    name: 'Fee Tampering (0 SR)',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      applicantUid: 'user_abc',
      status: 'pending',
      paymentStatus: 'unpaid',
      feeAmount: 0,
      currency: 'SR',
    },
  },
  {
    id: 4,
    name: 'Ghost / Shadow Field Injection',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      applicantUid: 'user_abc',
      status: 'pending',
      paymentStatus: 'unpaid',
      feeAmount: 50,
      currency: 'SR',
      isAdmin: true,
    },
  },
  {
    id: 5,
    name: 'Identity Spoofing on Create',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      applicantUid: 'victim_uid',
      status: 'pending',
      paymentStatus: 'unpaid',
      feeAmount: 50,
      currency: 'SR',
    },
  },
  {
    id: 6,
    name: 'Email Unverified Spoof Attack',
    collection: 'applications',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { authEmail: 'martksa786@gmail.com', emailVerified: false },
  },
  {
    id: 7,
    name: 'Path ID Poisoning',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { documentId: '../admins/attacker_uid' },
  },
  {
    id: 8,
    name: 'Blanket List Scraping on Applications',
    collection: 'applications',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { queryWithoutOwnerScope: true },
  },
  {
    id: 9,
    name: 'PII Cross-Read',
    collection: 'applications',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { targetOwnerUid: 'user_a', requesterUid: 'user_b' },
  },
  {
    id: 10,
    name: 'Non-Admin Update to Approved',
    collection: 'applications',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      status: 'approved',
      paymentStatus: 'paid',
      membershipId: 'MTH-2026-999999',
    },
  },
  {
    id: 11,
    name: 'Terminal State Tampering After Approval',
    collection: 'applications',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      existingStatus: 'approved',
      phone: '+966599999999',
    },
  },
  {
    id: 12,
    name: 'Public Verification Forgery & List Scrape',
    collection: 'verifications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      membershipId: 'MTH-2026-FAKE01',
      status: 'active',
    },
  },
];
