import { useEffect, useState } from 'react';
import { Check, Copy, CreditCard, FileDown, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { MembershipApplication } from '../types/membership';
import { formatDisplayDate } from '../utils/membershipId';
import {
  downloadDigitalIdCardPdf,
  downloadMembershipCertificatePdf,
  generateQrDataUrl,
} from '../utils/pdfCertificate';

const MLS_LOGO_URL = '/assets/aistudio/file_000000009c3882078609661f9d218606_99eb8fa8.png';

export function DigitalIdCard({ application }: { application: MembershipApplication }) {
  const { lang } = useLanguage();
  const isUr = lang === 'ur';

  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [downloadingId, setDownloadingId] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (!application.membershipId) return;
    generateQrDataUrl(application.membershipId)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [application.membershipId]);

  const handleCopyId = async () => {
    if (!application.membershipId) return;
    try {
      await navigator.clipboard.writeText(application.membershipId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadCertificate = async () => {
    setDownloadingCert(true);
    try {
      await downloadMembershipCertificatePdf(application);
    } finally {
      setDownloadingCert(false);
    }
  };

  const handleDownloadIdCard = async () => {
    setDownloadingId(true);
    try {
      await downloadDigitalIdCardPdf(application);
    } finally {
      setDownloadingId(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Digital Membership Pass */}
      <div className="relative overflow-hidden rounded-xl bg-[#0B2A5B] text-[#FBF9F5] border border-[#C6932C]/70 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="space-y-5 flex-1 min-w-0">
            <div className="flex items-center gap-3.5">
              {!logoFailed ? (
                <img
                  src={MLS_LOGO_URL}
                  alt="MLS Overseas Community Logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="w-12 h-12 rounded-full object-contain bg-white p-0.5 border border-[#C6932C] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full border border-[#C6932C] bg-[#082047] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#F3D58A]" />
                </div>
              )}
              <div>
                <p className="text-[11px] tracking-widest uppercase text-[#F3D58A] font-semibold">
                  {isUr ? 'ایم ایل ایس اوورسیز کمیونٹی · ڈیجیٹل پاس' : 'MLS Overseas Community · Digital Pass'}
                </p>
                <p className="text-xs text-blue-100/80 mt-0.5">
                  {isUr ? 'فلاح · تعاون · انسانیت · 50 ریال فیس ادا شدہ' : 'Charity · Support · Humanity · 50 SR Settled'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-widest text-blue-200/75 mb-1">
                {isUr ? 'ممبر کا نام' : 'Member Name'}
              </p>
              <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-white tracking-tight break-words">
                {application.fullName}
              </h3>
              <p className="text-sm text-blue-100/85 mt-1">
                {application.membershipType} · {application.city}
                {application.organization ? ` · ${application.organization}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-white/15">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-blue-200/75">
                  {isUr ? 'ڈیجیٹل ممبرشپ آئی ڈی' : 'Digital Membership ID'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className="font-mono text-base sm:text-lg font-semibold tracking-wider text-[#FDE68A] tabular-nums"
                    dir="ltr"
                  >
                    {application.membershipId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label="Copy Digital Membership ID"
                    className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-widest text-blue-200/75">
                  {isUr ? 'تاریخِ اجراء' : 'Issued'}
                </p>
                <p className="text-sm font-medium text-white mt-1 tabular-nums">
                  {formatDisplayDate(application.approvedAt)}
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-widest text-blue-200/75">
                  {isUr ? 'میعاد' : 'Valid Until'}
                </p>
                <p className="text-sm font-medium text-white mt-1 tabular-nums">
                  {formatDisplayDate(application.expiresAtIso)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 shrink-0">
            <div className="bg-[#FBF9F5] p-2.5 rounded-lg border border-[#C6932C]/60">
              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt={`Verification QR for ${application.membershipId}`}
                  className="w-24 h-24 sm:w-28 sm:h-28 block"
                />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 bg-stone-200 animate-pulse rounded" />
              )}
            </div>
            <span className="text-[11px] uppercase tracking-widest text-[#F3D58A] font-mono">
              {isUr ? 'تصدیق کے لیے اسکین کریں' : 'Scan to Verify'}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Document Downloads */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleDownloadCertificate}
          disabled={downloadingCert}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <FileDown className="w-4 h-4" />
          {downloadingCert
            ? isUr
              ? 'سرٹیفکیٹ تیار ہو رہا ہے...'
              : 'Preparing Certificate...'
            : isUr
              ? 'پی ڈی ایف سرٹیفکیٹ ڈاؤن لوڈ کریں'
              : 'Download PDF Certificate'}
        </button>

        <button
          type="button"
          onClick={handleDownloadIdCard}
          disabled={downloadingId}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-white text-stone-900 border border-stone-300 rounded-lg hover:bg-stone-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <CreditCard className="w-4 h-4" />
          {downloadingId
            ? isUr
              ? 'آئی ڈی کارڈ تیار ہو رہا ہے...'
              : 'Preparing ID Card...'
            : isUr
              ? 'ڈیجیٹل آئی ڈی (PDF) ڈاؤن لوڈ کریں'
              : 'Download Digital ID (PDF)'}
        </button>
      </div>
    </div>
  );
}
