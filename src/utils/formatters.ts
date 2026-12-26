import {
  CharSetType,
  ExpiredMode,
  HotspotUser,
  ParsedOnLogin,
  SellingRecord,
  UserMode,
} from '@/types/mikhmon';

const INDO_CURRENCIES = ['RP', 'Rp', 'rp', 'IDR', 'idr', 'RP.', 'Rp.', 'rp.', 'IDR.', 'idr.'];

export function isIndoCurrency(currency: string): boolean {
  return INDO_CURRENCIES.includes(currency.trim());
}

export function formatCurrency(amount: number | string, currency = 'Rp'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) || 0 : amount || 0;
  if (isIndoCurrency(currency)) {
    const formatted = Math.round(num)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${currency} ${formatted}`;
  }
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${formatted}`;
}

export function formatBytes(sizeInput: number | string | undefined, decimals = 2): string {
  const sizeNum = typeof sizeInput === 'string' ? parseFloat(sizeInput) : sizeInput;
  if (!sizeNum || isNaN(sizeNum) || sizeNum <= 0) return '0 B';
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
  let size = sizeNum;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${Number(size.toFixed(decimals))} ${units[i]}`;
}

export function formatBytesDecimal(sizeInput: number | string | undefined, decimals = 1): string {
  const sizeNum = typeof sizeInput === 'string' ? parseFloat(sizeInput) : sizeInput;
  if (!sizeNum || isNaN(sizeNum) || sizeNum <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = sizeNum;
  let i = 0;
  while (size >= 1000 && i < units.length - 1) {
    size /= 1000;
    i++;
  }
  return `${Number(size.toFixed(decimals))} ${units[i]}`;
}

export function formatBits(bpsInput: number | string | undefined, decimals = 2): string {
  const bpsNum = typeof bpsInput === 'string' ? parseFloat(bpsInput) : bpsInput;
  if (!bpsNum || isNaN(bpsNum) || bpsNum <= 0) return '0 bps';
  const units = ['bps', 'kbps', 'Mbps', 'Gbps', 'Tbps'];
  let size = bpsNum;
  let i = 0;
  while (size >= 1000 && i < units.length - 1) {
    size /= 1000;
    i++;
  }
  return `${size.toFixed(decimals)} ${units[i]}`;
}

export function formatInterval(dtm?: string): string {
  if (!dtm) return '-';
  return dtm
    .replace(/w/g, 'w ')
    .replace(/d/g, 'd ')
    .replace(/h/g, 'h ')
    .replace(/m/g, 'm ')
    .replace(/s/g, 's')
    .trim();
}

export function formatDTM(dtm?: string): string {
  if (!dtm || dtm === '0s') return '00:00:00';
  const regex = /(?:(\d+)w)?(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/;
  const match = dtm.match(regex);
  if (!match || !match[0]) return dtm;

  const w = match[1] ? `${match[1]}w ` : '';
  const d = match[2] ? `${match[2]}d ` : '';
  const h = (match[3] || '0').padStart(2, '0');
  const m = (match[4] || '0').padStart(2, '0');
  const s = (match[5] || '0').padStart(2, '0');

  return `${w}${d}${h}:${m}:${s}`.trim();
}

export function formatValidityHuman(val?: string, lang: 'id' | 'en' = 'id'): string {
  if (!val) return '-';
  if (lang === 'en') return val;
  return val
    .replace(/(\d+)w/g, '$1 Minggu ')
    .replace(/(\d+)d/g, '$1 Hari ')
    .replace(/(\d+)h/g, '$1 Jam ')
    .replace(/(\d+)m/g, '$1 Menit ')
    .replace(/(\d+)s/g, '$1 Detik ')
    .trim();
}

// Random generators excluding confusing characters (0, 1, l, L, o, O, q, Q) — exact Mikhmon v3 parity
function pickRandom(chars: string, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export const randN = (len: number) => pickRandom('23456789', len);
export const randUC = (len: number) => pickRandom('ABCDEFGHJKLMNPRSTUVWXYZ', len);
export const randLC = (len: number) => pickRandom('abcdefghijkmnprstuvwxyz', len);
export const randULC = (len: number) =>
  pickRandom('ABCDEFGHJKLMNPRSTUVWXYZabcdefghijkmnprstuvwxyz', len);
export const randNLC = (len: number) => pickRandom('23456789abcdefghijkmnprstuvwxyz', len);
export const randNUC = (len: number) => pickRandom('23456789ABCDEFGHJKLMNPRSTUVWXYZ', len);
export const randNULC = (len: number) =>
  pickRandom('23456789ABCDEFGHJKLMNPRSTUVWXYZabcdefghijkmnprstuvwxyz', len);

export function generateCredentials(
  mode: UserMode,
  length: number,
  charSet: CharSetType,
  prefix = ''
): { username: string; password: string } {
  const numSplit: Record<number, number> = { 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 4 };
  const clampedLen = Math.max(3, Math.min(8, length));

  if (mode === 'up') {
    let u = '';
    switch (charSet) {
      case 'lower':
        u = randLC(clampedLen);
        break;
      case 'upper':
        u = randUC(clampedLen);
        break;
      case 'upplow':
        u = randULC(clampedLen);
        break;
      case 'mix':
        u = randNLC(clampedLen);
        break;
      case 'mix1':
        u = randNUC(clampedLen);
        break;
      case 'mix2':
        u = randNULC(clampedLen);
        break;
      case 'num':
      default:
        u = randN(clampedLen);
        break;
    }
    const p = randN(clampedLen);
    return { username: `${prefix}${u}`, password: p };
  }

  // Voucher mode (username === password)
  let code = '';
  const shuf = clampedLen - (numSplit[clampedLen] ?? 2);
  const numLen = numSplit[clampedLen] ?? 2;

  switch (charSet) {
    case 'lower':
      code = randLC(shuf) + randN(numLen);
      break;
    case 'upper':
      code = randUC(shuf) + randN(numLen);
      break;
    case 'upplow':
      code = randULC(shuf) + randN(numLen);
      break;
    case 'num':
      code = randN(clampedLen);
      break;
    case 'mix':
      code = randNLC(clampedLen);
      break;
    case 'mix1':
      code = randNUC(clampedLen);
      break;
    case 'mix2':
      code = randNULC(clampedLen);
      break;
  }

  const finalCode = `${prefix}${code}`;
  return { username: finalCode, password: finalCode };
}

export function sanitizeComment(input: string): string {
  return input.replace(/[ _!@#$%^&*()+=;|?,.~]/g, '');
}

export function parseOnLogin(onLogin?: string): ParsedOnLogin {
  if (!onLogin) {
    return {
      expiredMode: '0',
      price: 0,
      validity: '',
      sellingPrice: 0,
      lockUser: 'Disable',
    };
  }
  const parts = onLogin.split(',');
  const rawMode = (parts[1] || '0').trim();
  const validModes: ExpiredMode[] = ['0', 'rem', 'ntf', 'remc', 'ntfc'];
  const expiredMode: ExpiredMode = validModes.includes(rawMode as ExpiredMode)
    ? (rawMode as ExpiredMode)
    : '0';
  const price = parseFloat(parts[2] || '0') || 0;
  const validity = (parts[3] || '').trim();
  const sellingPrice = parseFloat(parts[4] || '0') || 0;
  const rawLock = (parts[6] || '').trim();
  const lockUser: 'Enable' | 'Disable' = rawLock === 'Enable' ? 'Enable' : 'Disable';

  return { expiredMode, price, validity, sellingPrice, lockUser };
}

export function buildProfileScripts(params: {
  name: string;
  expiredMode: ExpiredMode;
  price: number;
  sellingPrice: number;
  validity: string;
  lockUser: 'Enable' | 'Disable';
}): { onLogin: string; bgService: string; startTime: string; interval: string } {
  const { name, expiredMode, price, sellingPrice, validity, lockUser } = params;
  const lockScript =
    lockUser === 'Enable'
      ? '; [:local mac $"mac-address"; /ip hotspot user set mac-address=$mac [find where name=$user]]'
      : '';

  const recordScript = `; :local mac $"mac-address"; :local time [/system clock get time ]; /system script add name="$date-|-$time-|-$user-|-${price}-|-$address-|-$mac-|-${validity}-|-${name}-|-$comment" owner="$month$year" source="$date" comment="mikhmon"`;

  const baseOnLogin = `:put (",${expiredMode},${price},${validity},${sellingPrice},,${lockUser},"); {:local comment [ /ip hotspot user get [/ip hotspot user find where name="$user"] comment]; :local ucode [:pic $comment 0 2]; :if ($ucode = "vc" or $ucode = "up" or $comment = "") do={ :local date [ /system clock get date ];:local year [ :pick $date 7 11 ];:local month [ :pick $date 0 3 ]; /sys sch add name="$user" disable=no start-date=$date interval="${validity}"; :delay 5s; :local exp [ /sys sch get [ /sys sch find where name="$user" ] next-run]; :local getxp [len $exp]; :if ($getxp = 15) do={ :local d [:pic $exp 0 6]; :local t [:pic $exp 7 16]; :local s ("/"); :local exp ("$d$s$year $t"); /ip hotspot user set comment="$exp" [find where name="$user"];}; :if ($getxp = 8) do={ /ip hotspot user set comment="$date $exp" [find where name="$user"];}; :if ($getxp > 15) do={ /ip hotspot user set comment="$exp" [find where name="$user"];};:delay 5s; /sys sch remove [find where name="$user"]`;

  let onLogin = '';
  let modeAction = 'remove';

  if (expiredMode === 'rem') {
    onLogin = `${baseOnLogin}${lockScript}}}`;
    modeAction = 'remove';
  } else if (expiredMode === 'ntf') {
    onLogin = `${baseOnLogin}${lockScript}}}`;
    modeAction = 'set limit-uptime=1s';
  } else if (expiredMode === 'remc') {
    onLogin = `${baseOnLogin}${recordScript}${lockScript}}}`;
    modeAction = 'remove';
  } else if (expiredMode === 'ntfc') {
    onLogin = `${baseOnLogin}${recordScript}${lockScript}}}`;
    modeAction = 'set limit-uptime=1s';
  } else if (expiredMode === '0' && price > 0) {
    onLogin = `:put (",,${price},,,noexp,${lockUser},")${lockScript}`;
  }

  const bgService = `:local dateint do={:local montharray ( "jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec" );:local days [ :pick $d 4 6 ];:local month [ :pick $d 0 3 ];:local year [ :pick $d 7 11 ];:local monthint ([ :find $montharray $month]);:local month ($monthint + 1);:if ( [len $month] = 1) do={:local zero ("0");:return [:tonum ("$year$zero$month$days")];} else={:return [:tonum ("$year$month$days")];}}; :local timeint do={ :local hours [ :pick $t 0 2 ]; :local minutes [ :pick $t 3 5 ]; :return ($hours * 60 + $minutes) ; }; :local date [ /system clock get date ]; :local time [ /system clock get time ]; :local today [$dateint d=$date] ; :local curtime [$timeint t=$time] ; :foreach i in [ /ip hotspot user find where profile="${name}" ] do={ :local comment [ /ip hotspot user get $i comment]; :local name [ /ip hotspot user get $i name]; :local gettime [:pic $comment 12 20]; :if ([:pic $comment 3] = "/" and [:pic $comment 6] = "/") do={:local expd [$dateint d=$comment] ; :local expt [$timeint t=$gettime] ; :if (($expd < $today and $expt < $curtime) or ($expd < $today and $expt > $curtime) or ($expd = $today and $expt < $curtime)) do={ [ /ip hotspot user ${modeAction} $i ]; [ /ip hotspot active remove [find where user=$name] ];}}}`;

  const randStartH = Math.floor(Math.random() * 5) + 1;
  const randStartM = Math.floor(Math.random() * 49) + 10;
  const randStartS = Math.floor(Math.random() * 49) + 10;
  const randIntS = Math.floor(Math.random() * 49) + 10;

  return {
    onLogin,
    bgService,
    startTime: `0${randStartH}:${randStartM}:${randStartS}`,
    interval: `00:02:${randIntS}`,
  };
}

export const MONTHS_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;

export const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function getTodayMikrotikDate(date = new Date()): { idhr: string; idbl: string; mmddyy: string } {
  const m = MONTHS_SHORT[date.getMonth()];
  const d = String(date.getDate()).padStart(2, '0');
  const y = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(y).slice(-2);
  return {
    idhr: `${m}/${d}/${y}`,
    idbl: `${m}${y}`,
    mmddyy: `${mm}.${d}.${yy}`,
  };
}

export function parseSellingScript(raw: {
  '.id': string;
  name: string;
  owner?: string;
  source?: string;
}): SellingRecord {
  const parts = (raw.name || '').split('-|-');
  return {
    '.id': raw['.id'],
    rawName: raw.name || '',
    date: parts[0] || raw.source || '',
    time: parts[1] || '',
    username: parts[2] || '',
    price: parseFloat(parts[3] || '0') || 0,
    ipAddress: parts[4] || '',
    macAddress: parts[5] || '',
    validity: parts[6] || '',
    profile: parts[7] || '',
    comment: parts[8] || '',
    owner: raw.owner || '',
    source: raw.source || '',
  };
}

export function parseHotspotLogLine(message: string): { userOrIp: string; parsedMessage: string } {
  if (!message) return { userOrIp: '-', parsedMessage: '' };
  const parts = message.split(':');
  if (parts.length > 6) {
    return {
      userOrIp: parts.slice(1, 7).join(':').trim(),
      parsedMessage: parts.slice(7).join(' ').replace('trying to', '').trim(),
    };
  }
  if (parts.length >= 3) {
    return {
      userOrIp: (parts[1] || '').trim(),
      parsedMessage: parts.slice(2).join(' ').replace('trying to', '').trim(),
    };
  }
  return { userOrIp: '-', parsedMessage: message };
}

export function buildWhatsAppVoucherText(params: {
  hotspotName: string;
  dnsName: string;
  username: string;
  password: string;
  validity?: string;
  timeLimit?: string;
  dataLimitBytes?: number;
  price?: number;
  currency: string;
}): string {
  const isVoucher = params.username === params.password;
  const lines: string[] = [
    '──────────',
    `*${params.hotspotName}*`,
    '',
  ];
  if (isVoucher) {
    lines.push(`Kode Voucher : *${params.username}*`);
  } else {
    lines.push(`Username : *${params.username}*`);
    lines.push(`Password : *${params.password}*`);
  }
  if (params.validity) lines.push(`Masa Berlaku : *${params.validity}*`);
  if (params.timeLimit && params.timeLimit !== '0' && params.timeLimit !== '1s') {
    lines.push(`Batas Waktu : *${params.timeLimit}*`);
  }
  if (params.dataLimitBytes && params.dataLimitBytes > 0) {
    lines.push(`Batas Kuota : *${formatBytes(params.dataLimitBytes, 2)}*`);
  }
  if (params.price && params.price > 0) {
    lines.push(`Harga : *${formatCurrency(params.price, params.currency)}*`);
  }
  lines.push('');
  lines.push(`Login : http://${params.dnsName}`);
  lines.push('──────────');
  return lines.join('\n');
}

export function buildQuickPrinterIntentUrl(params: {
  hotspotName: string;
  dnsName: string;
  username: string;
  password: string;
  validity?: string;
  timeLimit?: string;
  dataLimitBytes?: number;
  price?: number;
  currency: string;
  includeQr: boolean;
}): string {
  const isVc = params.username === params.password;
  const nowStr = new Date().toLocaleString();
  let cmd = `<center><big><bold>${params.hotspotName}\n`;
  cmd += `<center>${nowStr}\n`;
  cmd += `<line0>\n`;
  if (isVc) {
    cmd += `Voucher :;; ${params.username}\n`;
  } else {
    cmd += `Username :;; ${params.username}\n`;
    cmd += `Password :;; ${params.password}\n`;
  }
  if (params.validity) cmd += `Validity :;; ${params.validity}\n`;
  if (params.timeLimit && params.timeLimit !== '0') cmd += `Time Limit :;; ${params.timeLimit}\n`;
  if (params.dataLimitBytes && params.dataLimitBytes > 0) {
    cmd += `Data Limit :;; ${formatBytes(params.dataLimitBytes, 1)}\n`;
  }
  if (params.price && params.price > 0) {
    cmd += `Price :;; ${formatCurrency(params.price, params.currency)}\n`;
  }
  cmd += `<line0>\n`;
  cmd += `<center>Login : http://${params.dnsName}\n`;
  if (params.includeQr) {
    const loginUrl = `http://${params.dnsName}/login?username=${params.username}&password=${params.password}`;
    cmd += `<center><qr>${loginUrl}\n`;
  }
  cmd += `\n<cut>`;
  return `intent://${encodeURI(cmd)}#Intent;scheme=quickprinter;package=pe.diegoveloper.printerserverapp;end;`;
}

export function exportUsersToScript(users: HotspotUser[]): string {
  const lines = ['/ip hotspot user'];
  for (const u of users) {
    const parts = [
      `add name="${u.name}"`,
      `password="${u.password}"`,
      `profile="${u.profile}"`,
    ];
    if (u.server && u.server !== 'all') parts.push(`server="${u.server}"`);
    if (u.comment) parts.push(`comment="${u.comment}"`);
    if (u['limit-uptime'] && u['limit-uptime'] !== '0') {
      parts.push(`limit-uptime="${u['limit-uptime']}"`);
    }
    if (u['limit-bytes-total'] && u['limit-bytes-total'] !== '0') {
      parts.push(`limit-bytes-total="${u['limit-bytes-total']}"`);
    }
    lines.push(parts.join(' '));
  }
  return lines.join('\n');
}

export function exportUsersToCsv(users: HotspotUser[]): string {
  const header = 'Username,Password,Profile,Server,Time Limit,Data Limit,Uptime,Comment,Disabled';
  const rows = users.map((u) =>
    [
      u.name,
      u.password,
      u.profile,
      u.server || 'all',
      u['limit-uptime'] || '',
      u['limit-bytes-total'] || '',
      u.uptime || '0s',
      `"${(u.comment || '').replace(/"/g, '""')}"`,
      u.disabled,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function exportSellingToCsv(records: SellingRecord[]): string {
  const header = 'No,Date,Time,Username,Profile,Comment,Price';
  const rows = records.map((r, i) =>
    [
      i + 1,
      r.date,
      r.time,
      r.username,
      r.profile,
      `"${(r.comment || '').replace(/"/g, '""')}"`,
      r.price,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function exportUserLogToCsv(records: SellingRecord[]): string {
  const header = 'Date,Time,Username,IP Address,MAC Address,Validity';
  const rows = records.map((r) =>
    [r.date, r.time, r.username, r.ipAddress, r.macAddress, r.validity].join(',')
  );
  return [header, ...rows].join('\n');
}

export function isExpiryDateComment(comment?: string): boolean {
  if (!comment || comment.length < 11) return false;
  return comment.charAt(3) === '/' && comment.charAt(6) === '/';
}
