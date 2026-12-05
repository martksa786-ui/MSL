import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, ShieldX } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { verifyMembershipById } from '../services/membershipService';
import type { MembershipVerification } from '../types/membership';
import { formatDisplayDate } from '../utils/membershipId';

export function VerifyIdView({ initialId = '' }: { initialId?: string }) {
  const { lang } = useLanguage();
  const isUr = lang === 'ur';

  const [queryId, setQueryId] = useState(initialId);
  const [searching, setSearching] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [result, setResult] = useState<MembershipVerification | null>(null);

  const runLookup = async (idToCheck: string) => {
    const clean = idToCheck.trim().toUpperCase();
    if (!clean) return;
    setSearching(true);
    setSearchedOnce(true);
    try {
      const record = await verifyMembershipById(clean);
      setResult(record);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      setQueryId(initialId);
      void runLookup(initialId);
    }
  }, [initialId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(queryId);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold">
          {isUr ? 'عوامی ممبرشپ تصدیق' : 'Public Credential Verification'}
        </p>
        <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900">
          {isUr ? 'ڈیجیٹل ممبرشپ آئی ڈی کی تصدیق کریں' : 'Verify a Digital Membership ID'}
        </h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          {isUr ? (
            <>
              سرٹیفکیٹ یا ڈیجیٹل کارڈ پر درج منفرد ممبرشپ آئی ڈی (مثلاً{' '}
              <span className="font-mono text-stone-800" dir="ltr">MTH-2026-AB12CD</span>) درج
              کریں تاکہ اس کی فعال حیثیت کی تصدیق ہو سکے۔
            </>
          ) : (
            <>
              Enter the unique Digital Membership ID printed on a certificate or digital pass (for
              example, <span className="font-mono text-stone-800">MTH-2026-AB12CD</span>) to
              confirm its active status.
            </>
          )}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value.toUpperCase())}
            placeholder="MTH-2026-XXXXXX"
            maxLength={32}
            required
            dir="ltr"
            className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {searching
            ? isUr
              ? 'جانچ ہو رہی ہے...'
              : 'Checking...'
            : isUr
              ? 'تصدیق کریں'
              : 'Verify Credential'}
        </button>
      </form>

      {searchedOnce && !searching && (
        <div>
          {!result ? (
            <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 flex items-start gap-4">
              <AlertCircle className="w-5 h-5 text-stone-500 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-lg font-serif font-semibold text-stone-900">
                  {isUr ? 'کوئی ریکارڈ نہیں ملا' : 'No matching membership record found'}
                </h3>
                <p className="text-sm text-stone-600 mt-1">
                  {isUr
                    ? 'آئی ڈی نمبر درست طریقے سے چیک کریں (MTH-YYYY-XXXXXX) اور یقینی بنائیں کہ درخواست ایڈمن سے منظور ہو چکی ہے۔'
                    : 'Check the ID format (MTH-YYYY-XXXXXX) and confirm the application has been approved by the administrator.'}
                </p>
              </div>
            </div>
          ) : result.status === 'active' ? (
            <div className="bg-white border border-[#0B2A5B]/30 rounded-xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2 text-[#0B2A5B] text-xs font-semibold uppercase tracking-widest">
                <CheckCircle2 className="w-4 h-4" />
                {isUr ? 'تصدیق شدہ فعال ممبرشپ' : 'Verified Active Membership'}
              </div>
              <div>
                <h3 className="text-3xl font-serif font-semibold text-stone-900">
                  {result.memberName}
                </h3>
                <p className="text-sm text-stone-600 mt-1">
                  {result.membershipType} · {result.city}
                </p>
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-stone-200 text-sm">
                <div>
                  <dt className="text-xs text-stone-500">
                    {isUr ? 'ممبرشپ آئی ڈی' : 'Membership ID'}
                  </dt>
                  <dd className="font-mono font-semibold text-[#0B2A5B] mt-0.5 tabular-nums" dir="ltr">
                    {result.membershipId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">{isUr ? 'فیس اسٹیٹس' : 'Fee Status'}</dt>
                  <dd className="font-medium text-stone-900 mt-0.5 tabular-nums">
                    {result.feeAmount} {result.currency} · {isUr ? 'ادا شدہ' : 'Paid'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">{isUr ? 'تاریخِ اجراء' : 'Issued Date'}</dt>
                  <dd className="font-medium text-stone-900 mt-0.5 tabular-nums">
                    {formatDisplayDate(result.issuedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">{isUr ? 'میعاد' : 'Valid Until'}</dt>
                  <dd className="font-medium text-stone-900 mt-0.5 tabular-nums">
                    {formatDisplayDate(result.expiresAtIso)}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="bg-white border border-red-200 rounded-xl p-6 sm:p-8 flex items-start gap-4">
              <ShieldX className="w-5 h-5 text-red-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-lg font-serif font-semibold text-stone-900">
                  {isUr ? 'ممبرشپ منسوخ ہے' : 'Membership Revoked'}
                </h3>
                <p className="text-sm text-stone-600 mt-1">
                  {isUr
                    ? `آئی ڈی ${result.membershipId} (${result.memberName}) اب فعال نہیں ہے۔`
                    : `Credential ${result.membershipId} for ${result.memberName} is no longer active.`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
