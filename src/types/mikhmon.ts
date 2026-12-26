export type ConnectionMode = 'rest-http' | 'rest-https' | 'bridge' | 'demo';

export type ThemeId = 'obsidian' | 'midnight' | 'emerald' | 'rose' | 'light';

export type LanguageCode = 'id' | 'en';

export type ExpiredMode = '0' | 'rem' | 'ntf' | 'remc' | 'ntfc';

export type UserMode = 'up' | 'vc';

export type CharSetType =
  | 'lower'
  | 'upper'
  | 'upplow'
  | 'mix'
  | 'mix1'
  | 'mix2'
  | 'num';

export interface RouterSession {
  id: string;
  sessionName: string;
  ipHost: string; // e.g., 192.168.88.1 or 192.168.88.1:8080
  port: string;
  bridgeUrl?: string; // optional HTTP bridge URL for RouterOS v6 port 8728
  connectionMode: ConnectionMode;
  username: string;
  password: string;
  hotspotName: string;
  dnsName: string;
  currency: string;
  autoReload: number; // seconds, min 10
  trafficInterface: number; // 1-indexed
  idleTimeout: string; // '5' | '10' | '30' | '60' | 'disable'
  liveReport: boolean;
  logoUri?: string;
}

export interface AdminConfig {
  username: string;
  password: string;
  quickPrintQr: boolean;
  theme: ThemeId;
  language: LanguageCode;
  defaultPaperSize: '58mm' | '80mm' | 'a4';
}

export interface VoucherTemplates {
  default: string;
  thermal: string;
  small: string;
}

export interface SystemClock {
  date: string;
  time: string;
  'time-zone-name': string;
}

export interface SystemResource {
  uptime: string;
  version: string;
  'board-name': string;
  'cpu-load': string;
  'cpu-count'?: string;
  'free-memory': string;
  'total-memory': string;
  'free-hdd-space': string;
  'total-hdd-space': string;
  'architecture-name'?: string;
}

export interface RouterBoardInfo {
  model: string;
  'serial-number'?: string;
  'current-firmware'?: string;
}

export interface HotspotUser {
  '.id': string;
  server: string;
  name: string;
  password: string;
  profile: string;
  'mac-address'?: string;
  uptime: string;
  'bytes-in': string;
  'bytes-out': string;
  'limit-uptime'?: string;
  'limit-bytes-total'?: string;
  comment?: string;
  disabled: string; // 'true' | 'false'
}

export interface ParsedOnLogin {
  expiredMode: ExpiredMode;
  price: number;
  validity: string;
  sellingPrice: number;
  lockUser: 'Enable' | 'Disable';
}

export interface UserProfile {
  '.id': string;
  name: string;
  'address-pool'?: string;
  'shared-users': string;
  'rate-limit'?: string;
  'status-autorefresh'?: string;
  'on-login'?: string;
  'parent-queue'?: string;
  monitorActive?: boolean;
  parsed?: ParsedOnLogin;
}

export interface HotspotActive {
  '.id': string;
  server: string;
  user: string;
  address: string;
  'mac-address': string;
  uptime: string;
  'session-time-left'?: string;
  'bytes-in': string;
  'bytes-out': string;
  'login-by'?: string;
  comment?: string;
}

export interface HotspotHost {
  '.id': string;
  'mac-address': string;
  address: string;
  'to-address': string;
  server: string;
  comment?: string;
  authorized?: string;
  bypassed?: string;
  DHCP?: string;
  dynamic?: string;
  'bytes-in'?: string;
  'bytes-out'?: string;
}

export interface IpBinding {
  '.id': string;
  'mac-address'?: string;
  address?: string;
  'to-address'?: string;
  server?: string;
  type?: 'regular' | 'bypassed' | 'blocked';
  bypassed?: string;
  comment?: string;
  disabled: string;
}

export interface HotspotCookie {
  '.id': string;
  user: string;
  'mac-address': string;
  domain?: string;
  'expires-in': string;
}

export interface DhcpLease {
  '.id': string;
  address: string;
  'mac-address': string;
  server?: string;
  'active-address'?: string;
  'active-mac-address'?: string;
  'host-name'?: string;
  status: string;
  dynamic?: string;
  comment?: string;
}

export interface SystemScheduler {
  '.id': string;
  name: string;
  'start-date': string;
  'start-time': string;
  interval: string;
  'next-run'?: string;
  'run-count'?: string;
  'on-event'?: string;
  comment?: string;
  disabled: string;
}

export interface NetworkInterface {
  '.id': string;
  name: string;
  type: string;
  running: string;
  disabled: string;
  'rx-byte'?: string;
  'tx-byte'?: string;
}

export interface TrafficPoint {
  timestamp: number;
  tx: number; // bits per second
  rx: number; // bits per second
}

export interface HotspotLogEntry {
  '.id'?: string;
  time: string;
  topics: string;
  message: string;
  userOrIp: string;
  parsedMessage: string;
}

export interface SellingRecord {
  '.id': string;
  rawName: string;
  date: string; // e.g., dec/26/2026
  time: string;
  username: string;
  price: number;
  ipAddress: string;
  macAddress: string;
  validity: string;
  profile: string;
  comment: string;
  owner: string; // e.g., dec2026
  source: string; // e.g., dec/26/2026
}

export interface QuickPrintPackage {
  '.id': string;
  scriptName: string;
  name: string;
  server: string;
  userMode: UserMode;
  userLength: number;
  prefix: string;
  charSet: CharSetType;
  profile: string;
  timeLimit: string;
  dataLimit: string; // bytes
  comment: string;
  validity: string;
  price: number;
  sellingPrice: number;
  lockUser: string;
}

export interface LastGenerateInfo {
  comment: string;
  code: string;
  date: string;
  userMode: UserMode;
  profile: string;
  validity: string;
  price: number;
  sellingPrice: number;
  timeLimit: string;
  dataLimit: number;
  lockUser: string;
  qty: number;
}

export interface PppSecret {
  '.id': string;
  name: string;
  password: string;
  service: string;
  profile: string;
  'local-address'?: string;
  'remote-address'?: string;
  'caller-id'?: string;
  comment?: string;
  disabled: string;
}

export interface PppProfile {
  '.id': string;
  name: string;
  'local-address'?: string;
  'remote-address'?: string;
  'rate-limit'?: string;
  'dns-server'?: string;
  'only-one'?: string;
  comment?: string;
}

export interface PppActive {
  '.id': string;
  name: string;
  service: string;
  'caller-id': string;
  address: string;
  uptime: string;
  encoding?: string;
  comment?: string;
}

export interface PingResult {
  ok: boolean;
  host: string;
  port: string;
  latencyMs?: number;
  message: string;
}
