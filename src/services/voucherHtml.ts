import QRCode from 'qrcode';
import { HotspotUser, RouterSession, SellingRecord, VoucherTemplates } from '@/types/mikhmon';
import { formatBytes, formatCurrency } from '@/utils/formatters';

export const DEFAULT_VOUCHER_TEMPLATES: VoucherTemplates = {
  default: `<div class="voucher-card">
  <div class="v-header">
    {{logo}}
    <span class="v-brand">{{hotspotname}}</span>
    <span class="v-num">#{{num}}</span>
  </div>
  <div class="v-body">
    <div class="v-creds">
      {{credentials}}
    </div>
    {{qrcode}}
  </div>
  <div class="v-meta">{{validity}} {{timelimit}} {{datalimit}} &bull; <strong>{{price}}</strong></div>
  <div class="v-footer">Login: http://{{dnsname}}</div>
</div>`,
  thermal: `<div class="thermal-card">
  <div class="t-header">{{hotspotname}}</div>
  <div class="t-sub">WiFi Hotspot Voucher #{{num}}</div>
  <div class="t-divider"></div>
  {{credentials}}
  <div class="t-meta">
    <div>Validity: <strong>{{validity}}</strong></div>
    <div>Limit: <strong>{{timelimit}} {{datalimit}}</strong></div>
    <div class="t-price">{{price}}</div>
  </div>
  {{qrcode}}
  <div class="t-divider"></div>
  <div class="t-footer">Login: http://{{dnsname}}</div>
</div>`,
  small: `<div class="small-card">
  <div class="s-top"><strong>{{hotspotname}}</strong> <span>#{{num}}</span></div>
  <div class="s-code">{{username}} {{password_inline}}</div>
  <div class="s-bot">{{validity}} &bull; {{price}}</div>
</div>`,
};

export const VOUCHER_TEMPLATE_VARIABLES = [
  '{{hotspotname}} — Nama Hotspot',
  '{{dnsname}} — DNS Login Portal',
  '{{num}} — Nomor Urut Voucher',
  '{{username}} — Username / Kode Voucher',
  '{{password}} — Password',
  '{{credentials}} — Blok Username & Password otomatis',
  '{{validity}} — Masa Berlaku Profile',
  '{{timelimit}} — Batas Waktu (Time Limit)',
  '{{datalimit}} — Batas Kuota (Data Limit)',
  '{{price}} — Harga Jual',
  '{{profile}} — Nama Profile',
  '{{comment}} — Komentar Batch',
  '{{qrcode}} — SVG QR Code Login',
  '{{logo}} — Logo Hotspot',
];

async function generateQrSvg(text: string): Promise<string> {
  try {
    return await QRCode.toString(text, {
      type: 'svg',
      margin: 1,
      width: 96,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
  } catch {
    return '';
  }
}

export async function buildPrintableVouchersHtml(params: {
  users: HotspotUser[];
  session: RouterSession;
  validity: string;
  price: number;
  templateType: 'default' | 'thermal' | 'small';
  showQr: boolean;
  customTemplates?: VoucherTemplates;
}): Promise<string> {
  const { users, session, validity, price, templateType, showQr, customTemplates } = params;
  const templates = customTemplates || DEFAULT_VOUCHER_TEMPLATES;
  const rawTpl = templates[templateType] || DEFAULT_VOUCHER_TEMPLATES[templateType];

  const cardsHtml: string[] = [];

  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    const isVc = u.name === u.password;
    const loginUrl = `http://${session.dnsName}/login?username=${encodeURIComponent(u.name)}&password=${encodeURIComponent(u.password)}`;
    const qrSvg = showQr ? await generateQrSvg(loginUrl) : '';
    const dataLimitBytes = parseInt(u['limit-bytes-total'] || '0', 10) || 0;
    const dataLimitStr = dataLimitBytes > 0 ? formatBytes(dataLimitBytes, 1) : '';
    const timeLimitStr =
      u['limit-uptime'] && u['limit-uptime'] !== '0' && u['limit-uptime'] !== '1s'
        ? u['limit-uptime']
        : '';
    const priceStr = price > 0 ? formatCurrency(price, session.currency) : '';

    const credsHtml = isVc
      ? `<div class="cred-label">Kode Voucher</div><div class="cred-box">${u.name}</div>`
      : `<div class="cred-row"><div><div class="cred-label">Username</div><div class="cred-box">${u.name}</div></div><div><div class="cred-label">Password</div><div class="cred-box">${u.password}</div></div></div>`;

    const logoHtml = session.logoUri
      ? `<img src="${session.logoUri}" class="v-logo" />`
      : `<span class="v-dot"></span>`;

    const qrHtml = showQr && qrSvg ? `<div class="v-qr">${qrSvg}</div>` : '';

    const rendered = rawTpl
      .replace(/\{\{hotspotname\}\}/g, session.hotspotName || 'MIKHMON Hotspot')
      .replace(/\{\{dnsname\}\}/g, session.dnsName || 'hotspot.local')
      .replace(/\{\{num\}\}/g, String(i + 1))
      .replace(/\{\{username\}\}/g, u.name)
      .replace(/\{\{password\}\}/g, u.password)
      .replace(/\{\{password_inline\}\}/g, isVc ? '' : `/ ${u.password}`)
      .replace(/\{\{credentials\}\}/g, credsHtml)
      .replace(/\{\{validity\}\}/g, validity || '')
      .replace(/\{\{timelimit\}\}/g, timeLimitStr)
      .replace(/\{\{datalimit\}\}/g, dataLimitStr)
      .replace(/\{\{price\}\}/g, priceStr)
      .replace(/\{\{profile\}\}/g, u.profile || '')
      .replace(/\{\{comment\}\}/g, u.comment || '')
      .replace(/\{\{qrcode\}\}/g, qrHtml)
      .replace(/\{\{logo\}\}/g, logoHtml);

    cardsHtml.push(rendered);
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 12px; color: #0f172a; background: #fff; }
    .grid { display: flex; flex-wrap: wrap; gap: 10px; }
    .voucher-card { width: 235px; border: 1.5px solid #0f172a; border-radius: 10px; overflow: hidden; page-break-inside: avoid; }
    .v-header { background: #0f172a; color: #fff; padding: 6px 10px; display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 700; }
    .v-logo { height: 20px; width: 20px; border-radius: 4px; object-fit: cover; margin-right: 6px; }
    .v-dot { width: 8px; height: 8px; border-radius: 50%; background: #38bdf8; display: inline-block; margin-right: 6px; }
    .v-brand { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .v-num { opacity: 0.75; font-size: 10px; }
    .v-body { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; gap: 8px; }
    .v-creds { flex: 1; text-align: center; }
    .cred-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 2px; }
    .cred-box { font-family: monospace; font-size: 15px; font-weight: 800; border: 1px dashed #334155; border-radius: 6px; padding: 4px 6px; background: #f8fafc; }
    .cred-row { display: flex; gap: 6px; }
    .cred-row > div { flex: 1; }
    .v-qr { width: 72px; height: 72px; flex-shrink: 0; }
    .v-qr svg { width: 100%; height: 100%; }
    .v-meta { border-top: 1px solid #e2e8f0; text-align: center; padding: 5px 8px; font-size: 11px; background: #f8fafc; }
    .v-footer { text-align: center; padding: 4px 8px; font-size: 10px; color: #475569; border-top: 1px solid #e2e8f0; }

    .thermal-card { width: 210px; border: 1px dashed #334155; padding: 12px; text-align: center; margin: 6px auto; page-break-inside: avoid; }
    .t-header { font-size: 16px; font-weight: 800; }
    .t-sub { font-size: 10px; color: #475569; margin-bottom: 6px; }
    .t-divider { border-top: 1px dashed #64748b; margin: 8px 0; }
    .t-meta { font-size: 11px; margin: 8px 0; }
    .t-price { font-size: 16px; font-weight: 800; margin-top: 4px; }
    .t-footer { font-size: 10px; color: #334155; }

    .small-card { width: 160px; border: 1px solid #0f172a; border-radius: 6px; padding: 6px 8px; page-break-inside: avoid; }
    .s-top { display: flex; justify-content: space-between; font-size: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
    .s-code { font-family: monospace; font-size: 14px; font-weight: 800; text-align: center; margin: 6px 0; }
    .s-bot { font-size: 10px; text-align: center; color: #334155; }
  </style>
</head>
<body>
  <div class="grid">
    ${cardsHtml.join('\n')}
  </div>
</body>
</html>`;
}

export function buildPrintableReportHtml(params: {
  title: string;
  session: RouterSession;
  records: SellingRecord[];
}): string {
  const { title, session, records } = params;
  const total = records.reduce((acc, r) => acc + r.price, 0);
  const rows = records
    .map(
      (r, idx) => `<tr>
        <td>${idx + 1}</td>
        <td>${r.date}</td>
        <td>${r.time}</td>
        <td><strong>${r.username}</strong></td>
        <td>${r.profile}</td>
        <td>${r.comment}</td>
        <td style="text-align:right">${formatCurrency(r.price, session.currency)}</td>
      </tr>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; color: #0f172a; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 20px; }
    .sub { color: #475569; font-size: 12px; }
    .summary { display: flex; gap: 16px; margin-bottom: 16px; }
    .stat { background: #f1f5f9; padding: 10px 16px; border-radius: 8px; }
    .stat-label { font-size: 11px; color: #64748b; }
    .stat-val { font-size: 18px; font-weight: 800; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #0f172a; color: #fff; }
    tr:nth-child(even) { background: #f8fafc; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${session.hotspotName} — ${title}</h1>
      <div class="sub">Generated via MIKHMON Mobile &bull; ${new Date().toLocaleString()}</div>
    </div>
  </div>
  <div class="summary">
    <div class="stat">
      <div class="stat-label">Total Vouchers</div>
      <div class="stat-val">${records.length} vcr</div>
    </div>
    <div class="stat">
      <div class="stat-label">Total Revenue</div>
      <div class="stat-val">${formatCurrency(total, session.currency)}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th><th>Date</th><th>Time</th><th>Username</th><th>Profile</th><th>Comment</th><th style="text-align:right">Price</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;
}
