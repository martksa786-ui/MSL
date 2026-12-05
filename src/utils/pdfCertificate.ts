import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { MembershipApplication } from '../types/membership';
import { formatDisplayDate } from './membershipId';

const MLS_LOGO_URL = '/assets/aistudio/file_000000009c3882078609661f9d218606_99eb8fa8.png';

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateQrDataUrl(membershipId: string): Promise<string> {
  const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(membershipId)}`;
  return QRCode.toDataURL(verifyUrl, {
    width: 300,
    margin: 1,
    color: {
      dark: '#0B2A5B',
      light: '#FBF9F5',
    },
  });
}

export async function downloadMembershipCertificatePdf(app: MembershipApplication): Promise<void> {
  if (!app.membershipId || app.status !== 'approved') {
    throw new Error('Membership must be approved before generating a certificate.');
  }

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const W = 297;
  const H = 210;

  // Archival paper background
  pdf.setFillColor(251, 249, 245);
  pdf.rect(0, 0, W, H, 'F');

  // Outer MLS Deep Navy double frame
  pdf.setDrawColor(11, 42, 91);
  pdf.setLineWidth(1.5);
  pdf.rect(10, 10, W - 20, H - 20);

  // Inner brushed antique gold border
  pdf.setDrawColor(198, 147, 44);
  pdf.setLineWidth(0.55);
  pdf.rect(13.5, 13.5, W - 27, H - 27);

  // Fine inner hairline
  pdf.setDrawColor(214, 206, 190);
  pdf.setLineWidth(0.25);
  pdf.rect(16, 16, W - 32, H - 32);

  // Corner geometric ornaments
  const corners = [
    [13.5, 13.5, 1, 1],
    [W - 13.5, 13.5, -1, 1],
    [13.5, H - 13.5, 1, -1],
    [W - 13.5, H - 13.5, -1, -1],
  ];
  pdf.setDrawColor(11, 42, 91);
  pdf.setLineWidth(0.8);
  for (const [cx, cy, dx, dy] of corners) {
    pdf.line(cx, cy, cx + dx * 10, cy);
    pdf.line(cx, cy, cx, cy + dy * 10);
  }

  // Official MLS Overseas Community Logo at top center
  const logoDataUrl = await loadImageAsDataUrl(MLS_LOGO_URL);
  if (logoDataUrl) {
    pdf.addImage(logoDataUrl, 'PNG', W / 2 - 14, 18, 28, 28);
  } else {
    pdf.setDrawColor(198, 147, 44);
    pdf.setLineWidth(0.8);
    pdf.circle(W / 2, 32, 11);
  }

  // Organization Header
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(11, 42, 91);
  pdf.text('MLS OVERSEAS COMMUNITY  ·  CHARITY · SUPPORT · HUMANITY', W / 2, 52, {
    align: 'center',
  });

  // Main Title
  pdf.setFont('times', 'bold');
  pdf.setFontSize(29);
  pdf.setTextColor(28, 25, 23);
  pdf.text('Certificate of Official Membership', W / 2, 66, { align: 'center' });

  // Gold horizontal rule
  pdf.setDrawColor(198, 147, 44);
  pdf.setLineWidth(0.6);
  pdf.line(W / 2 - 52, 71.5, W / 2 + 52, 71.5);

  // Intro prose
  pdf.setFont('times', 'italic');
  pdf.setFontSize(12.5);
  pdf.setTextColor(87, 83, 78);
  pdf.text('This is to formally certify that the member named below has fulfilled all requirements and settled the', W / 2, 82, {
    align: 'center',
  });
  pdf.text('annual membership contribution of 50 SR, and is hereby admitted to MLS Overseas Community.', W / 2, 88, {
    align: 'center',
  });

  // Member Full Name
  pdf.setFont('times', 'bold');
  pdf.setFontSize(28);
  pdf.setTextColor(11, 42, 91);
  pdf.text(app.fullName, W / 2, 107, { align: 'center' });

  // Underline beneath member name
  pdf.setDrawColor(214, 206, 190);
  pdf.setLineWidth(0.4);
  pdf.line(W / 2 - 75, 112, W / 2 + 75, 112);

  // Subtitle: Tier & City
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.setTextColor(68, 64, 60);
  const subtitleParts = [app.membershipType, app.city];
  if (app.organization) subtitleParts.push(app.organization);
  pdf.text(subtitleParts.join('   ·   '), W / 2, 120, { align: 'center' });

  // Digital Membership ID Box
  pdf.setFillColor(244, 240, 232);
  pdf.setDrawColor(198, 147, 44);
  pdf.setLineWidth(0.55);
  pdf.roundedRect(W / 2 - 58, 128, 116, 18, 2, 2, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(120, 113, 108);
  pdf.text('UNIQUE DIGITAL MEMBERSHIP ID', W / 2, 134, { align: 'center' });

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(15);
  pdf.setTextColor(11, 42, 91);
  pdf.text(app.membershipId, W / 2, 142, { align: 'center' });

  // Metadata Strip
  const metaY = 163;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(120, 113, 108);
  pdf.text('DATE ISSUED', 46, metaY, { align: 'center' });
  pdf.text('VALID UNTIL', 94, metaY, { align: 'center' });
  pdf.text('FEE SETTLED', 142, metaY, { align: 'center' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(28, 25, 23);
  pdf.text(formatDisplayDate(app.approvedAt ?? new Date().toISOString()), 46, metaY + 6, { align: 'center' });
  pdf.text(formatDisplayDate(app.expiresAtIso), 94, metaY + 6, { align: 'center' });
  pdf.setTextColor(11, 42, 91);
  pdf.text('50 SR · PAID', 142, metaY + 6, { align: 'center' });

  // Signature Block
  pdf.setDrawColor(68, 64, 60);
  pdf.setLineWidth(0.35);
  pdf.line(176, metaY + 5, 232, metaY + 5);

  pdf.setFont('times', 'italic');
  pdf.setFontSize(12);
  pdf.setTextColor(11, 42, 91);
  pdf.text('Authorized Registry Seal', 204, metaY + 2, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(120, 113, 108);
  pdf.text('MLS OVERSEAS COMMUNITY COMMITTEE', 204, metaY + 10, { align: 'center' });

  // QR Verification Code
  const qrDataUrl = await generateQrDataUrl(app.membershipId);
  pdf.addImage(qrDataUrl, 'PNG', 246, 151, 28, 28);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(120, 113, 108);
  pdf.text('SCAN TO VERIFY', 260, 183, { align: 'center' });

  // Footer note
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(140, 133, 128);
  pdf.text(
    `MLS Overseas Community  ·  Together for a Better Tomorrow  ·  ID: ${app.membershipId}`,
    W / 2,
    190,
    { align: 'center' },
  );

  pdf.save(`MLS-Certificate-${app.membershipId}.pdf`);
}

export async function downloadDigitalIdCardPdf(app: MembershipApplication): Promise<void> {
  if (!app.membershipId || app.status !== 'approved') {
    throw new Error('Membership must be approved before generating an ID card.');
  }

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [105, 66],
  });

  const W = 105;
  const H = 66;

  // Deep MLS Navy background
  pdf.setFillColor(11, 42, 91);
  pdf.rect(0, 0, W, H, 'F');

  // Gold accent border
  pdf.setDrawColor(198, 147, 44);
  pdf.setLineWidth(0.6);
  pdf.rect(3, 3, W - 6, H - 6);

  // Small MLS Logo top-left
  const logoDataUrl = await loadImageAsDataUrl(MLS_LOGO_URL);
  if (logoDataUrl) {
    pdf.addImage(logoDataUrl, 'PNG', 7.5, 6.5, 9, 9);
  }

  // Header
  const headerX = logoDataUrl ? 19 : 8;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(243, 213, 138);
  pdf.text('MLS OVERSEAS COMMUNITY', headerX, 10.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.2);
  pdf.setTextColor(219, 234, 254);
  pdf.text('OFFICIAL DIGITAL MEMBERSHIP PASS · 50 SR', headerX, 14.5);

  // Divider
  pdf.setDrawColor(198, 147, 44);
  pdf.setLineWidth(0.3);
  pdf.line(8, 17.5, W - 8, 17.5);

  // Member Details
  pdf.setFont('times', 'bold');
  pdf.setFontSize(14);
  pdf.setTextColor(255, 255, 255);
  pdf.text(app.fullName, 8, 25.5, { maxWidth: 60 });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(226, 232, 240);
  pdf.text(`${app.membershipType} · ${app.city}`, 8, 32.5);

  // ID Chip Box
  pdf.setFillColor(8, 30, 66);
  pdf.setDrawColor(198, 147, 44);
  pdf.roundedRect(8, 37.5, 56, 11, 1.5, 1.5, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6);
  pdf.setTextColor(243, 213, 138);
  pdf.text('MEMBERSHIP ID', 11, 41.5);

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(255, 255, 255);
  pdf.text(app.membershipId, 11, 46.5);

  // Dates
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.5);
  pdf.setTextColor(203, 213, 225);
  pdf.text(`Issued: ${formatDisplayDate(app.approvedAt ?? new Date().toISOString())}`, 8, 55.5);
  pdf.text(`Valid Until: ${formatDisplayDate(app.expiresAtIso)}`, 8, 59.5);

  // QR Code
  const qrDataUrl = await generateQrDataUrl(app.membershipId);
  pdf.setFillColor(251, 249, 245);
  pdf.roundedRect(71, 22, 26, 26, 1.5, 1.5, 'F');
  pdf.addImage(qrDataUrl, 'PNG', 72.5, 23.5, 23, 23);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6);
  pdf.setTextColor(243, 213, 138);
  pdf.text('ACTIVE', 84, 54, { align: 'center' });

  pdf.save(`MLS-Digital-ID-${app.membershipId}.pdf`);
}
