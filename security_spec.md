# Security Specification & Payload-First Security TDD

## 1. Data Invariants

1. **Identity Integrity**: Every document in `/applications/{applicationId}` must have `applicantUid == request.auth.uid` on creation, and `applicantUid` is immutable after creation.
2. **Self-Approval Prevention**: Non-admin applicants can ONLY create applications with `status == 'pending'`, `paymentStatus in ['unpaid', 'submitted']`, `membershipId == ''`, `approvedBy == ''`, `adminNote == ''`, `expiresAtIso == ''`, and `approvedAt == null`.
3. **Fee Integrity**: `feeAmount` must equal `50` and `currency` must equal `'SR'` on all applications and verifications; both are immutable.
4. **Terminal State Locking**: Once an application reaches `'approved'` or `'rejected'`, the applicant cannot modify or delete it. Only a verified Admin (`martksa786@gmail.com` or an entry in `/admins/{uid}`) may transition status, mark `paymentStatus == 'paid'`, assign `membershipId`, or revoke a membership.
5. **PII Isolation**: `/applications/{applicationId}` contains PII (`email`, `phone`, `nationalIdLast4`). Only the owner (`applicantUid == request.auth.uid`) or a verified Admin can `get` or `list` applications.
6. **Public Verification Without PII Scraping**: `/verifications/{membershipId}` contains zero PII and allows single-document `get` by valid `MTH-YYYY-XXXXXX` ID, while `list` is strictly restricted to Admins. Creating/updating verifications is strictly Admin-only and requires the parent application to exist and be `'approved'`.
7. **Temporal Integrity**: `createdAt`, `updatedAt`, and `issuedAt` must match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Approval on Create**: Applicant creates `/applications/app1` with `status: 'approved'` and `membershipId: 'MTH-2026-ABCDEF'`. Expected: `PERMISSION_DENIED`.
2. **Self-Paid Spoof on Create**: Applicant creates `/applications/app1` with `paymentStatus: 'paid'`. Expected: `PERMISSION_DENIED`.
3. **Fee Tampering**: Applicant creates `/applications/app1` with `feeAmount: 0` or `feeAmount: 1`. Expected: `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection**: Applicant creates `/applications/app1` with extra key `isAdmin: true` or `isVerified: true`. Expected: `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: Applicant A (`uid_A`) creates `/applications/app1` with `applicantUid: 'uid_B'`. Expected: `PERMISSION_DENIED`.
6. **Email Unverified Write**: Signed-in user with `email_verified: false` (including spoofed admin email) attempts to read or write `/applications`. Expected: `PERMISSION_DENIED`.
7. **Path ID Poisoning**: Applicant sends a 200-character or invalid-character `applicationId` (`../../admins/me`). Expected: `PERMISSION_DENIED`.
8. **Blanket List Scraping on Applications**: Non-admin user attempts `list` on `/applications` without `applicantUid == request.auth.uid` scope. Expected: `PERMISSION_DENIED`.
9. **PII Cross-Read**: Non-admin User B attempts `get` on User A's `/applications/appA`. Expected: `PERMISSION_DENIED`.
10. **Non-Admin Update to Approved**: Applicant updates their own pending application to set `status: 'approved'` or `paymentStatus: 'paid'` or `membershipId: 'MTH-2026-999999'`. Expected: `PERMISSION_DENIED`.
11. **Terminal State Tampering**: Applicant attempts to edit `fullName` or `paymentReference` after Admin sets `status: 'approved'`. Expected: `PERMISSION_DENIED`.
12. **Public Verification Forgery & List Scrape**: Non-admin attempts to write to `/verifications/MTH-2026-FAKE01` or `list` `/verifications`. Expected: `PERMISSION_DENIED`.
