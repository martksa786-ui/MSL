import type { Timestamp } from 'firebase/firestore';

// Synchronized verbatim with firebase-blueprint.json
export const MEMBERSHIP_FEE_SR = 50;
export const MEMBERSHIP_CURRENCY = 'SR' as const;

export const VALIDATION_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMin: 5,
  emailMax: 160,
  phoneMin: 7,
  phoneMax: 24,
  cityMin: 2,
  cityMax: 60,
  organizationMax: 100,
  nationalIdLast4Max: 20,
  paymentReferenceMax: 80,
  adminNoteMax: 300,
  membershipIdRegex: /^MTH-[0-9]{4}-[A-Z0-9]{6}$/,
  idRegex: /^[a-zA-Z0-9_-]+$/,
} as const;

export type MembershipType = 'Standard Membership' | 'Professional Membership';
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'STC Pay' | 'Mada / Card';
export type PaymentStatus = 'unpaid' | 'submitted' | 'paid';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface MembershipApplication {
  id: string;
  applicantUid: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  organization: string;
  nationalIdLast4: string;
  membershipType: MembershipType;
  feeAmount: number;
  currency: 'SR';
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentStatus: PaymentStatus;
  status: ApplicationStatus;
  membershipId: string;
  adminNote: string;
  approvedBy: string;
  expiresAtIso: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  approvedAt?: Timestamp | null;
}

export interface MembershipVerification {
  membershipId: string;
  applicationId: string;
  memberName: string;
  city: string;
  membershipType: MembershipType;
  feeAmount: number;
  currency: 'SR';
  status: 'active' | 'revoked';
  expiresAtIso: string;
  issuedAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ApplicationFormInput {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  organization: string;
  nationalIdLast4: string;
  membershipType: MembershipType;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  hasAlreadyPaid: boolean;
}

export function sanitizeAndValidateApplicationInput(input: ApplicationFormInput): {
  valid: boolean;
  error?: string;
  sanitized?: {
    fullName: string;
    email: string;
    phone: string;
    city: string;
    organization: string;
    nationalIdLast4: string;
    membershipType: MembershipType;
    paymentMethod: PaymentMethod;
    paymentReference: string;
    paymentStatus: 'unpaid' | 'submitted';
  };
} {
  const fullName = input.fullName.trim().slice(0, VALIDATION_LIMITS.fullNameMax);
  const email = input.email.trim().slice(0, VALIDATION_LIMITS.emailMax);
  const phone = input.phone.trim().slice(0, VALIDATION_LIMITS.phoneMax);
  const city = input.city.trim().slice(0, VALIDATION_LIMITS.cityMax);
  const organization = input.organization.trim().slice(0, VALIDATION_LIMITS.organizationMax);
  const nationalIdLast4 = input.nationalIdLast4.trim().slice(0, VALIDATION_LIMITS.nationalIdLast4Max);
  const paymentReference = input.paymentReference.trim().slice(0, VALIDATION_LIMITS.paymentReferenceMax);

  if (fullName.length < VALIDATION_LIMITS.fullNameMin) {
    return { valid: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (email.length < VALIDATION_LIMITS.emailMin || !email.includes('@')) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (phone.length < VALIDATION_LIMITS.phoneMin) {
    return { valid: false, error: 'Please enter a valid phone or WhatsApp number.' };
  }
  if (city.length < VALIDATION_LIMITS.cityMin) {
    return { valid: false, error: 'Please enter your city.' };
  }

  return {
    valid: true,
    sanitized: {
      fullName,
      email,
      phone,
      city,
      organization,
      nationalIdLast4,
      membershipType: input.membershipType,
      paymentMethod: input.paymentMethod,
      paymentReference,
      paymentStatus: input.hasAlreadyPaid || paymentReference.length > 0 ? 'submitted' : 'unpaid',
    },
  };
}

export const COMMUNITY_LIMITS = {
  holderNameMin: 2,
  holderNameMax: 100,
  fundNoteMax: 240,
  personNameMin: 2,
  personNameMax: 120,
  expenseDateMin: 4,
  expenseDateMax: 32,
  expenseDetailsMax: 500,
  postTitleMin: 2,
  postTitleMax: 140,
  postContentMin: 4,
  postContentMax: 2000,
  authorNameMax: 100,
} as const;

export type PostCategory =
  | 'Announcement'
  | 'Charity Update'
  | 'Community Meeting'
  | 'Urgent Notice';

export interface CommunityFund {
  holderName: string;
  balanceSr: number;
  note: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
}

export interface BereavementExpense {
  id: string;
  personName: string;
  expenseAmountSr: number;
  expenseDate: string;
  details: string;
  published: boolean;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CommunityPost {
  id: string;
  title: string;
  category: PostCategory;
  content: string;
  pinned: boolean;
  published: boolean;
  authorName: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
