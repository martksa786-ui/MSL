import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { submitMembershipApplication } from '../services/membershipService';
import type { MembershipType, PaymentMethod } from '../types/membership';

interface ApplyFormProps {
  onSubmitted: () => void;
}

export function ApplyForm({ onSubmitted }: ApplyFormProps) {
  const { user, authReady, signingIn, authError, signInWithGoogle } = useAuth();
  const { lang } = useLanguage();
  const isUr = lang === 'ur';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [organization, setOrganization] = useState('');
  const [nationalIdLast4, setNationalIdLast4] = useState('');
  const [membershipType, setMembershipType] = useState<MembershipType>('Standard Membership');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('STC Pay');
  const [hasAlreadyPaid, setHasAlreadyPaid] = useState(false);
  const [paymentReference, setPaymentReference] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (!fullName && user.displayName) setFullName(user.displayName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user, fullName, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const appId = await submitMembershipApplication(user.uid, {
        fullName,
        email,
        phone,
        city,
        organization,
        nationalIdLast4,
        membershipType,
        paymentMethod,
        paymentReference: hasAlreadyPaid ? paymentReference : '',
        hasAlreadyPaid,
      });
      setSuccessId(appId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit application.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-stone-200 rounded-xl p-8 animate-pulse space-y-4">
        <div className="h-6 w-48 bg-stone-200 rounded" />
        <div className="h-4 w-80 bg-stone-100 rounded" />
        <div className="h-40 bg-stone-100 rounded" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-stone-200 rounded-xl p-8 sm:p-10 space-y-6">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold">
            {isUr ? 'ممبرشپ کی درخواست · مرحلہ 1 از 2' : 'Membership Application · Step 1 of 2'}
          </p>
          <h2 className="text-3xl font-serif font-semibold text-stone-900">
            {isUr ? 'ممبرشپ رجسٹریشن کے لیے لاگ ان کریں' : 'Sign in to register your membership'}
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            {isUr
              ? 'اپنے گوگل اکاؤنٹ سے لاگ ان کریں تاکہ آپ کی درخواست آپ کے اکاؤنٹ سے منسلک رہے۔ ایڈمن کی جانب سے 50 ریال فیس کی تصدیق کے بعد آپ کا ڈیجیٹل آئی ڈی اور پی ڈی ایف سرٹیفکیٹ خودکار طور پر آپ کے اکاؤنٹ میں آ جائے گا۔'
              : 'Sign in with your Google account so your application stays linked to your personal dashboard. Once the administrator confirms your 50 SR fee, your Digital Membership ID and PDF Certificate will appear automatically in your account.'}
          </p>
        </div>

        <div className="p-4 rounded-lg bg-[#FBF9F5] border border-stone-200 flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#0B2A5B] mt-0.5 shrink-0" />
          <p className="text-xs text-stone-600 leading-relaxed">
            {isUr
              ? 'آپ کی ذاتی معلومات مکمل طور پر محفوظ ہیں اور صرف آپ یا کمیونٹی ایڈمن ہی دیکھ سکتے ہیں۔'
              : 'Your contact information is strictly private and visible only to you and the Membership Approval Committee.'}
          </p>
        </div>

        {authError && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {authError}
          </p>
        )}

        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
        >
          {signingIn
            ? isUr
              ? 'لاگ ان ہو رہا ہے...'
              : 'Signing in...'
            : isUr
              ? 'گوگل سے لاگ ان کریں'
              : 'Sign in with Google to Continue'}
          <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
        </button>
      </div>
    );
  }

  if (successId) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-stone-200 rounded-xl p-8 sm:p-10 space-y-6">
        <div className="flex items-center gap-3 text-[#0B2A5B]">
          <CheckCircle2 className="w-6 h-6 shrink-0" />
          <span className="text-xs uppercase tracking-widest font-semibold">
            {isUr ? 'درخواست موصول ہو گئی' : 'Application Received'}
          </span>
        </div>
        <h2 className="text-3xl font-serif font-semibold text-stone-900">
          {isUr ? 'آپ کی ممبرشپ کی درخواست ایڈمن کو بھیج دی گئی ہے' : 'Your membership request is now pending review'}
        </h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          {isUr ? (
            <>
              جب ایڈمن آپ کی <strong className="text-stone-900">50 ریال</strong> فیس کی تصدیق کر کے
              منظوری دے گا تو آپ کا ڈیجیٹل ممبرشپ آئی ڈی اور پی ڈی ایف سرٹیفکیٹ خودکار طور پر
              تیار ہو جائے گا۔
            </>
          ) : (
            <>
              Your request has been sent to the administrator. Once your{' '}
              <span className="font-semibold text-stone-900">50 SR</span> membership fee is verified,
              your Digital Membership ID and downloadable PDF Certificate will be generated
              automatically.
            </>
          )}
        </p>
        <div className="text-xs font-mono text-stone-500 border-t border-stone-200 pt-4 tabular-nums">
          {isUr ? 'حوالہ نمبر: ' : 'Reference ID: '}
          <span dir="ltr">{successId}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onSubmitted}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors"
          >
            {isUr ? 'میری ممبرشپ دیکھیں' : 'View My Membership Status'}
            <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setSuccessId(null);
              setPaymentReference('');
            }}
            className="px-4 py-2.5 text-sm font-medium text-stone-700 hover:text-stone-900"
          >
            {isUr ? 'ایک اور درخواست جمع کروائیں' : 'Submit another application'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold mb-2">
          {isUr ? 'ممبرشپ رجسٹریشن فارم' : 'Membership Registration Form'}
        </p>
        <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900">
          {isUr ? 'آفیشل ممبرشپ کے لیے اپلائی کریں' : 'Apply for Official Membership'}
        </h2>
        <p className="text-sm text-stone-600 mt-2">
          {isUr ? (
            <>
              اپنی درست تفصیلات درج کریں جو آپ کے ڈیجیٹل آئی ڈی اور پی ڈی ایف سرٹیفکیٹ پر پرنٹ ہوں گی۔
              سالانہ ممبرشپ فیس: <strong className="text-stone-900">50 ریال (SR)</strong>
            </>
          ) : (
            <>
              Enter your details accurately as they will appear on your official Digital ID and PDF
              Certificate. Annual membership contribution:{' '}
              <strong className="text-stone-900">50 SR</strong>.
            </>
          )}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        {errorMsg && (
          <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="fullName" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'پورا نام (انگریزی میں لکھیں تاکہ پی ڈی ایف سرٹیفکیٹ پر درست پرنٹ ہو) *' : 'Full Name (Printed on Certificate) *'}
            </label>
            <input
              id="fullName"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Abdullah Al-Mansoor"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B]"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'ای میل ایڈریس *' : 'Email Address *'}
            </label>
            <input
              id="email"
              type="email"
              required
              maxLength={160}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              dir="ltr"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B]"
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'فون / واٹس ایپ نمبر *' : 'Phone / WhatsApp Number *'}
            </label>
            <input
              id="phone"
              type="tel"
              required
              minLength={7}
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+966 5X XXX XXXX"
              dir="ltr"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B] tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="city" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'شہر *' : 'City *'}
            </label>
            <input
              id="city"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={isUr ? 'ریاض، جدہ، دمام...' : 'Riyadh, Jeddah, Dammam...'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B]"
            />
          </div>

          <div>
            <label htmlFor="membershipType" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'ممبرشپ کی قسم *' : 'Membership Category *'}
            </label>
            <select
              id="membershipType"
              value={membershipType}
              onChange={(e) => setMembershipType(e.target.value as MembershipType)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B]"
            >
              <option value="Standard Membership">
                {isUr ? 'اسٹینڈرڈ ممبرشپ (50 ریال)' : 'Standard Membership (50 SR)'}
              </option>
              <option value="Professional Membership">
                {isUr ? 'پروفیشنل ممبرشپ (50 ریال)' : 'Professional Membership (50 SR)'}
              </option>
            </select>
          </div>

          <div>
            <label htmlFor="organization" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'ادارہ یا پیشہ (اختیاری)' : 'Organization or Profession (Optional)'}
            </label>
            <input
              id="organization"
              type="text"
              maxLength={100}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder={isUr ? 'کمپنی یا پیشہ' : 'Company, University, or Independent'}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B]"
            />
          </div>

          <div>
            <label htmlFor="nationalIdLast4" className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isUr ? 'اقامہ / شناختی نمبر کے آخری 4 ہندسے (اختیاری)' : 'ID / Iqama Reference (Optional)'}
            </label>
            <input
              id="nationalIdLast4"
              type="text"
              maxLength={20}
              value={nationalIdLast4}
              onChange={(e) => setNationalIdLast4(e.target.value)}
              placeholder={isUr ? 'آخری 4 ہندسے' : 'Last 4 digits for record'}
              dir="ltr"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B] tabular-nums"
            />
          </div>
        </div>

        {/* 50 SR Payment Section */}
        <div className="pt-6 border-t border-stone-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-stone-900">
                {isUr ? '50 ریال ممبرشپ فیس کی تفصیل' : '50 SR Membership Fee Settlement'}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {isUr
                  ? 'ایڈمن کی منظوری کے لیے ادائیگی کا طریقہ منتخب کریں۔'
                  : 'Select how you will pay or have paid the 50 SR fee for administrator approval.'}
              </p>
            </div>
            <span className="font-mono text-base font-semibold text-[#0B2A5B] tabular-nums" dir="ltr">
              50.00 SR
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="paymentMethod" className="block text-xs font-semibold text-stone-700 mb-1.5">
                {isUr ? 'ادائیگی کا طریقہ' : 'Payment Method'}
              </label>
              <select
                id="paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B]"
              >
                <option value="STC Pay">STC Pay</option>
                <option value="Bank Transfer">{isUr ? 'بینک ٹرانسفر' : 'Bank Transfer'}</option>
                <option value="Cash">{isUr ? 'کیش (نقد)' : 'Cash (In-Person)'}</option>
                <option value="Mada / Card">Mada / Card</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hasAlreadyPaid}
                  onChange={(e) => setHasAlreadyPaid(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-[#0B2A5B] focus:ring-[#0B2A5B]"
                />
                <span className="text-sm text-stone-700">
                  {isUr ? 'میں 50 ریال ادا کر چکا ہوں' : 'I have already paid 50 SR'}
                </span>
              </label>
            </div>

            {hasAlreadyPaid && (
              <div className="sm:col-span-2">
                <label htmlFor="paymentReference" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  {isUr ? 'ٹرانزیکشن / رسید نمبر' : 'Transaction / Receipt Reference Number'}
                </label>
                <input
                  id="paymentReference"
                  type="text"
                  maxLength={80}
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder={isUr ? 'ٹرانسفر یا رسید نمبر درج کریں' : 'Enter transfer ID, STC Pay reference, or receipt number'}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 focus:border-[#0B2A5B] font-mono"
                />
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-stone-500">
            {isUr ? 'لاگ ان ای میل: ' : 'Submitted as '}
            <span className="font-medium text-stone-700" dir="ltr">
              {user.email}
            </span>
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {submitting
              ? isUr
                ? 'درخواست جمع ہو رہی ہے...'
                : 'Submitting Request...'
              : isUr
                ? 'ممبرشپ کی درخواست جمع کروائیں'
                : 'Submit Membership Request'}
            <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </form>
    </div>
  );
}
