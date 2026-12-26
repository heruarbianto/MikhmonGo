import {
  DhcpLease,
  HotspotActive,
  HotspotCookie,
  HotspotHost,
  HotspotLogEntry,
  HotspotUser,
  IpBinding,
  NetworkInterface,
  PingResult,
  PppActive,
  PppProfile,
  PppSecret,
  QuickPrintPackage,
  RouterBoardInfo,
  RouterSession,
  SellingRecord,
  SystemClock,
  SystemResource,
  SystemScheduler,
  TrafficPoint,
  UserProfile,
} from '@/types/mikhmon';
import {
  buildProfileScripts,
  parseHotspotLogLine,
  parseOnLogin,
  parseSellingScript,
} from '@/utils/formatters';
import { createInitialDemoState, DemoState, getDemoClock } from '@/services/demoData';

// Singleton demo state per session id so mutations persist smoothly while exploring
const demoStore = new Map<string, DemoState>();

function getDemo(sessionId: string): DemoState {
  if (!demoStore.has(sessionId)) {
    demoStore.set(sessionId, createInitialDemoState());
  }
  return demoStore.get(sessionId)!;
}

function encodeBase64(str: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  let i = 0;
  while (i < str.length) {
    const c1 = str.charCodeAt(i++);
    const c2 = i < str.length ? str.charCodeAt(i++) : NaN;
    const c3 = i < str.length ? str.charCodeAt(i++) : NaN;

    const e1 = c1 >> 2;
    const e2 = ((c1 & 3) << 4) | (isNaN(c2) ? 0 : c2 >> 4);
    const e3 = isNaN(c2) ? 64 : ((c2 & 15) << 2) | (isNaN(c3) ? 0 : c3 >> 6);
    const e4 = isNaN(c3) ? 64 : c3 & 63;

    output += chars.charAt(e1) + chars.charAt(e2) + chars.charAt(e3) + chars.charAt(e4);
  }
  return output;
}

export class RouterOSClient {
  private session: RouterSession;
  private timeoutMs = 8000;

  constructor(session: RouterSession) {
    this.session = session;
  }

  private isDemo(): boolean {
    return this.session.connectionMode === 'demo';
  }

  private getRestBaseUrl(): string {
    const protocol = this.session.connectionMode === 'rest-https' ? 'https' : 'http';
    const rawHost = this.session.ipHost.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const hasPort = rawHost.includes(':');
    const port = this.session.port?.trim();
    const hostPort = hasPort || !port ? rawHost : `${rawHost}:${port}`;
    return `${protocol}://${hostPort}/rest`;
  }

  private getAuthHeader(): string {
    return `Basic ${encodeBase64(`${this.session.username}:${this.session.password}`)}`;
  }

  /**
   * Executes a RouterOS command via REST API (RouterOS v7+) or HTTP Bridge (RouterOS v6).
   */
  public async command<T = Record<string, string>>(
    path: string,
    payload?: Record<string, unknown>
  ): Promise<T[]> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;

    if (this.session.connectionMode === 'bridge') {
      const bridgeUrl = (this.session.bridgeUrl || 'http://192.168.1.100:8788').replace(/\/+$/, '');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await fetch(`${bridgeUrl}/api/comm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            host: this.session.ipHost.split(':')[0],
            port: Number(this.session.port || this.session.ipHost.split(':')[1] || 8728),
            username: this.session.username,
            password: this.session.password,
            command: normalizedPath,
            params: payload || {},
          }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `Bridge HTTP ${res.status}`);
        }
        const json = await res.json();
        return Array.isArray(json) ? json : json?.data ?? [];
      } finally {
        clearTimeout(timer);
      }
    }

    // RouterOS v7 REST API
    const url = `${this.getRestBaseUrl()}${normalizedPath}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const hasBody = payload !== undefined && Object.keys(payload).length > 0;
      const isPrintWithoutQuery = normalizedPath.endsWith('/print') && !hasBody;
      const method = isPrintWithoutQuery ? 'POST' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload ?? {}),
        signal: controller.signal,
      });

      if (!res.ok) {
        let errDetail = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          errDetail = errJson.detail || errJson.message || errDetail;
        } catch {
          // ignore non-json error
        }
        throw new Error(errDetail);
      }

      const text = await res.text();
      if (!text) return [];
      const data = JSON.parse(text);
      if (Array.isArray(data)) return data as T[];
      return [data as T];
    } finally {
      clearTimeout(timer);
    }
  }

  // ==================== CONNECTION & SYSTEM ====================

  async ping(): Promise<PingResult> {
    const start = Date.now();
    const host = this.session.ipHost.split(':')[0] || 'demo.mikrotik.local';
    const port =
      this.session.port ||
      this.session.ipHost.split(':')[1] ||
      (this.session.connectionMode === 'rest-https'
        ? '443'
        : this.session.connectionMode === 'bridge'
        ? '8728'
        : '80');

    if (this.isDemo()) {
      await new Promise((r) => setTimeout(r, 280));
      return {
        ok: true,
        host: '192.168.88.1 (Demo)',
        port: '80',
        latencyMs: 12 + Math.floor(Math.random() * 14),
        message: 'Connected to Demo MikroTik RouterOS v7.16.2',
      };
    }

    try {
      const id = await this.command<{ name: string }>('/system/identity/print');
      const latencyMs = Date.now() - start;
      return {
        ok: true,
        host,
        port,
        latencyMs,
        message: `Connected (${id[0]?.name || 'MikroTik'})`,
      };
    } catch (err) {
      return {
        ok: false,
        host,
        port,
        message: err instanceof Error ? err.message : 'Connection failed',
      };
    }
  }

  async getIdentity(): Promise<string> {
    if (this.isDemo()) return getDemo(this.session.id).identity;
    const res = await this.command<{ name: string }>('/system/identity/print');
    return res[0]?.name || this.session.hotspotName || 'MikroTik';
  }

  async getSystemClock(): Promise<SystemClock> {
    if (this.isDemo()) return getDemoClock();
    const res = await this.command<SystemClock>('/system/clock/print');
    return (
      res[0] || {
        date: '',
        time: '',
        'time-zone-name': 'UTC',
      }
    );
  }

  async getSystemResource(): Promise<SystemResource> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const jitter = Math.max(4, Math.min(82, Number(demo.resource['cpu-load']) + Math.floor(Math.random() * 9 - 4)));
      demo.resource['cpu-load'] = String(jitter);
      return { ...demo.resource };
    }
    const res = await this.command<SystemResource>('/system/resource/print');
    return res[0];
  }

  async getRouterBoard(): Promise<RouterBoardInfo> {
    if (this.isDemo()) return getDemo(this.session.id).routerBoard;
    try {
      const res = await this.command<RouterBoardInfo>('/system/routerboard/print');
      return res[0] || { model: '-' };
    } catch {
      return { model: 'CHR / x86' };
    }
  }

  async reboot(): Promise<void> {
    if (this.isDemo()) return;
    await this.command('/system/reboot');
  }

  async shutdown(): Promise<void> {
    if (this.isDemo()) return;
    await this.command('/system/shutdown');
  }

  // ==================== INTERFACES & TRAFFIC ====================

  async getInterfaces(): Promise<NetworkInterface[]> {
    if (this.isDemo()) return getDemo(this.session.id).interfaces;
    return this.command<NetworkInterface>('/interface/print');
  }

  async monitorTraffic(interfaceName: string): Promise<TrafficPoint> {
    if (this.isDemo()) {
      const baseTx = interfaceName.includes('WAN') ? 14_500_000 : 8_200_000;
      const baseRx = interfaceName.includes('WAN') ? 42_000_000 : 21_000_000;
      const wave = Math.sin(Date.now() / 3500) * 0.35 + 1;
      const tx = Math.max(200_000, Math.round(baseTx * wave * (0.7 + Math.random() * 0.6)));
      const rx = Math.max(500_000, Math.round(baseRx * wave * (0.75 + Math.random() * 0.5)));
      return { timestamp: Date.now(), tx, rx };
    }

    const res = await this.command<{
      'tx-bits-per-second': string;
      'rx-bits-per-second': string;
    }>('/interface/monitor-traffic', {
      interface: interfaceName,
      once: '',
    });

    return {
      timestamp: Date.now(),
      tx: parseInt(res[0]?.['tx-bits-per-second'] || '0', 10) || 0,
      rx: parseInt(res[0]?.['rx-bits-per-second'] || '0', 10) || 0,
    };
  }

  // ==================== HOTSPOT SERVERS, POOLS, QUEUES ====================

  async getHotspotServers(): Promise<Array<{ '.id': string; name: string }>> {
    if (this.isDemo()) return getDemo(this.session.id).servers;
    return this.command('/ip/hotspot/print');
  }

  async getIpPools(): Promise<Array<{ '.id': string; name: string }>> {
    if (this.isDemo()) return getDemo(this.session.id).pools;
    return this.command('/ip/pool/print');
  }

  async getSimpleQueues(): Promise<Array<{ '.id': string; name: string }>> {
    if (this.isDemo()) return getDemo(this.session.id).queues;
    return this.command('/queue/simple/print', { '.query': ['dynamic=false'] });
  }

  // ==================== HOTSPOT USERS ====================

  async getHotspotUsers(filter?: {
    profile?: string;
    comment?: string;
    expiredOnly?: boolean;
  }): Promise<HotspotUser[]> {
    if (this.isDemo()) {
      let list = [...getDemo(this.session.id).users];
      if (filter?.profile && filter.profile !== 'all') {
        list = list.filter((u) => u.profile === filter.profile);
      }
      if (filter?.comment) {
        list = list.filter((u) => u.comment === filter.comment);
      }
      if (filter?.expiredOnly) {
        list = list.filter((u) => u['limit-uptime'] === '1s');
      }
      return list;
    }

    const query: string[] = [];
    if (filter?.profile && filter.profile !== 'all') query.push(`profile=${filter.profile}`);
    if (filter?.comment) query.push(`comment=${filter.comment}`);
    if (filter?.expiredOnly) query.push(`limit-uptime=1s`);

    return this.command<HotspotUser>(
      '/ip/hotspot/user/print',
      query.length > 0 ? { '.query': query } : undefined
    );
  }

  async getHotspotUserByIdOrName(idOrName: string): Promise<HotspotUser | null> {
    const all = await this.getHotspotUsers();
    return all.find((u) => u['.id'] === idOrName || u.name === idOrName) || null;
  }

  async addHotspotUser(user: {
    server: string;
    name: string;
    password: string;
    profile: string;
    limitUptime?: string;
    limitBytesTotal?: string;
    comment?: string;
    macAddress?: string;
  }): Promise<HotspotUser> {
    const payload: Record<string, string> = {
      server: user.server || 'all',
      name: user.name,
      password: user.password,
      profile: user.profile,
      disabled: 'no',
      'limit-uptime': user.limitUptime || '0',
      'limit-bytes-total': user.limitBytesTotal || '0',
      comment: user.comment || '',
    };
    if (user.macAddress) payload['mac-address'] = user.macAddress;

    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const created: HotspotUser = {
        '.id': `*U${++demo.idSeq}`,
        server: payload.server,
        name: payload.name,
        password: payload.password,
        profile: payload.profile,
        'mac-address': payload['mac-address'] || '',
        uptime: '0s',
        'bytes-in': '0',
        'bytes-out': '0',
        'limit-uptime': payload['limit-uptime'],
        'limit-bytes-total': payload['limit-bytes-total'],
        comment: payload.comment,
        disabled: 'false',
      };
      demo.users.unshift(created);
      return created;
    }

    await this.command('/ip/hotspot/user/add', payload);
    const found = await this.getHotspotUserByIdOrName(user.name);
    return (
      found || {
        '.id': '',
        server: payload.server,
        name: payload.name,
        password: payload.password,
        profile: payload.profile,
        uptime: '0s',
        'bytes-in': '0',
        'bytes-out': '0',
        comment: payload.comment,
        disabled: 'false',
      }
    );
  }

  async updateHotspotUser(
    id: string,
    updates: {
      server?: string;
      name?: string;
      password?: string;
      profile?: string;
      disabled?: 'yes' | 'no';
      limitUptime?: string;
      limitBytesTotal?: string;
      comment?: string;
      macAddress?: string;
    }
  ): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const target = demo.users.find((u) => u['.id'] === id);
      if (target) {
        if (updates.server !== undefined) target.server = updates.server;
        if (updates.name !== undefined) target.name = updates.name;
        if (updates.password !== undefined) target.password = updates.password;
        if (updates.profile !== undefined) target.profile = updates.profile;
        if (updates.disabled !== undefined) {
          target.disabled = updates.disabled === 'yes' ? 'true' : 'false';
        }
        if (updates.limitUptime !== undefined) target['limit-uptime'] = updates.limitUptime;
        if (updates.limitBytesTotal !== undefined) {
          target['limit-bytes-total'] = updates.limitBytesTotal;
        }
        if (updates.comment !== undefined) target.comment = updates.comment;
        if (updates.macAddress !== undefined) target['mac-address'] = updates.macAddress;
      }
      return;
    }

    const payload: Record<string, string> = { '.id': id };
    if (updates.server !== undefined) payload.server = updates.server;
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.password !== undefined) payload.password = updates.password;
    if (updates.profile !== undefined) payload.profile = updates.profile;
    if (updates.disabled !== undefined) payload.disabled = updates.disabled;
    if (updates.limitUptime !== undefined) payload['limit-uptime'] = updates.limitUptime;
    if (updates.limitBytesTotal !== undefined) {
      payload['limit-bytes-total'] = updates.limitBytesTotal;
    }
    if (updates.comment !== undefined) payload.comment = updates.comment;
    if (updates.macAddress !== undefined) payload['mac-address'] = updates.macAddress;

    await this.command('/ip/hotspot/user/set', payload);
  }

  async removeHotspotUser(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.users = demo.users.filter((u) => u['.id'] !== id);
      return;
    }
    await this.command('/ip/hotspot/user/remove', { '.id': id });
  }

  async removeHotspotUsersByComment(comment: string): Promise<number> {
    const users = await this.getHotspotUsers({ comment });
    for (const u of users) {
      await this.removeHotspotUser(u['.id']);
    }
    return users.length;
  }

  async removeExpiredHotspotUsers(): Promise<number> {
    const users = await this.getHotspotUsers({ expiredOnly: true });
    for (const u of users) {
      await this.removeHotspotUser(u['.id']);
    }
    return users.length;
  }

  async resetHotspotUser(id: string, username: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const target = demo.users.find((u) => u['.id'] === id);
      if (target) {
        target['limit-uptime'] = '0';
        target.comment = '';
        target.uptime = '0s';
        target['bytes-in'] = '0';
        target['bytes-out'] = '0';
      }
      demo.schedulers = demo.schedulers.filter((s) => s.name !== username);
      return;
    }

    await this.command('/ip/hotspot/user/set', {
      '.id': id,
      'limit-uptime': '0',
      comment: '',
    });
    await this.command('/ip/hotspot/user/reset-counters', { '.id': id });
    const sch = await this.command<SystemScheduler>('/system/scheduler/print', {
      '.query': [`name=${username}`],
    });
    if (sch[0]?.['.id']) {
      await this.command('/system/scheduler/remove', { '.id': sch[0]['.id'] });
    }
  }

  // ==================== USER PROFILES ====================

  async getUserProfiles(): Promise<UserProfile[]> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      return demo.profiles.map((p) => {
        const sch = demo.schedulers.find((s) => s.name === p.name);
        return {
          ...p,
          monitorActive: !!sch && sch.disabled !== 'true',
          parsed: parseOnLogin(p['on-login']),
        };
      });
    }

    const [profiles, schedulers] = await Promise.all([
      this.command<UserProfile>('/ip/hotspot/user/profile/print'),
      this.command<SystemScheduler>('/system/scheduler/print'),
    ]);

    return profiles.map((p) => {
      const sch = schedulers.find((s) => s.name === p.name);
      return {
        ...p,
        monitorActive: !!sch && sch.disabled !== 'true',
        parsed: parseOnLogin(p['on-login']),
      };
    });
  }

  async saveUserProfile(params: {
    id?: string;
    name: string;
    addressPool: string;
    sharedUsers: string;
    rateLimit: string;
    expiredMode: '0' | 'rem' | 'ntf' | 'remc' | 'ntfc';
    validity: string;
    price: number;
    sellingPrice: number;
    lockUser: 'Enable' | 'Disable';
    parentQueue: string;
  }): Promise<void> {
    const cleanName = params.name.trim().replace(/\s+/g, '-');
    const scripts = buildProfileScripts({
      name: cleanName,
      expiredMode: params.expiredMode,
      price: params.price,
      sellingPrice: params.sellingPrice,
      validity: params.validity,
      lockUser: params.lockUser,
    });

    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const profileData: UserProfile = {
        '.id': params.id || `*P${++demo.idSeq}`,
        name: cleanName,
        'address-pool': params.addressPool || 'none',
        'shared-users': params.sharedUsers || '1',
        'rate-limit': params.rateLimit || '',
        'status-autorefresh': '1m',
        'on-login': scripts.onLogin,
        'parent-queue': params.parentQueue || 'none',
        monitorActive: params.expiredMode !== '0',
        parsed: parseOnLogin(scripts.onLogin),
      };

      if (params.id) {
        demo.profiles = demo.profiles.map((p) => (p['.id'] === params.id ? profileData : p));
      } else {
        demo.profiles.push(profileData);
      }

      // Sync Monitor Profile scheduler
      demo.schedulers = demo.schedulers.filter((s) => s.name !== cleanName);
      if (params.expiredMode !== '0') {
        demo.schedulers.push({
          '.id': `*SC${++demo.idSeq}`,
          name: cleanName,
          'start-date': getDemoClock().date,
          'start-time': scripts.startTime,
          interval: scripts.interval,
          'next-run': scripts.startTime,
          'run-count': '0',
          'on-event': scripts.bgService,
          comment: `Monitor Profile ${cleanName}`,
          disabled: 'false',
        });
      }
      return;
    }

    const payload: Record<string, string> = {
      name: cleanName,
      'address-pool': params.addressPool || 'none',
      'rate-limit': params.rateLimit || '',
      'shared-users': params.sharedUsers || '1',
      'status-autorefresh': '1m',
      'on-login': scripts.onLogin,
      'parent-queue': params.parentQueue || 'none',
    };

    if (params.id) {
      await this.command('/ip/hotspot/user/profile/set', { '.id': params.id, ...payload });
    } else {
      await this.command('/ip/hotspot/user/profile/add', payload);
    }

    // Sync monitor profile scheduler
    const existingSch = await this.command<SystemScheduler>('/system/scheduler/print', {
      '.query': [`name=${cleanName}`],
    });
    const monId = existingSch[0]?.['.id'];

    if (params.expiredMode !== '0') {
      const schPayload = {
        name: cleanName,
        'start-time': scripts.startTime,
        interval: scripts.interval,
        'on-event': scripts.bgService,
        disabled: 'no',
        comment: `Monitor Profile ${cleanName}`,
      };
      if (monId) {
        await this.command('/system/scheduler/set', { '.id': monId, ...schPayload });
      } else {
        await this.command('/system/scheduler/add', schPayload);
      }
    } else if (monId) {
      await this.command('/system/scheduler/remove', { '.id': monId });
    }
  }

  async removeUserProfile(id: string, name: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.profiles = demo.profiles.filter((p) => p['.id'] !== id);
      demo.schedulers = demo.schedulers.filter((s) => s.name !== name);
      return;
    }

    await this.command('/ip/hotspot/user/profile/remove', { '.id': id });
    const existingSch = await this.command<SystemScheduler>('/system/scheduler/print', {
      '.query': [`name=${name}`],
    });
    if (existingSch[0]?.['.id']) {
      await this.command('/system/scheduler/remove', { '.id': existingSch[0]['.id'] });
    }
  }

  // ==================== HOTSPOT ACTIVE, HOSTS, BINDINGS, COOKIES ====================

  async getHotspotActive(server?: string): Promise<HotspotActive[]> {
    if (this.isDemo()) {
      const list = getDemo(this.session.id).active;
      return server && server !== 'all' ? list.filter((a) => a.server === server) : [...list];
    }
    return this.command<HotspotActive>(
      '/ip/hotspot/active/print',
      server && server !== 'all' ? { '.query': [`server=${server}`] } : undefined
    );
  }

  async removeHotspotActive(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.active = demo.active.filter((a) => a['.id'] !== id);
      return;
    }
    await this.command('/ip/hotspot/active/remove', { '.id': id });
  }

  async getHotspotHosts(): Promise<HotspotHost[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).hosts];
    return this.command<HotspotHost>('/ip/hotspot/host/print');
  }

  async removeHotspotHost(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.hosts = demo.hosts.filter((h) => h['.id'] !== id);
      return;
    }
    await this.command('/ip/hotspot/host/remove', { '.id': id });
  }

  async getIpBindings(): Promise<IpBinding[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).ipBindings];
    return this.command<IpBinding>('/ip/hotspot/ip-binding/print');
  }

  async addIpBinding(binding: {
    macAddress?: string;
    address?: string;
    toAddress?: string;
    server?: string;
    type: 'regular' | 'bypassed' | 'blocked';
    comment?: string;
  }): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.ipBindings.unshift({
        '.id': `*B${++demo.idSeq}`,
        'mac-address': binding.macAddress || '',
        address: binding.address || '',
        'to-address': binding.toAddress || binding.address || '',
        server: binding.server || 'all',
        type: binding.type,
        bypassed: binding.type === 'bypassed' ? 'true' : 'false',
        comment: binding.comment || '',
        disabled: 'false',
      });
      return;
    }

    const payload: Record<string, string> = {
      type: binding.type,
      server: binding.server || 'all',
    };
    if (binding.macAddress) payload['mac-address'] = binding.macAddress;
    if (binding.address) payload.address = binding.address;
    if (binding.toAddress) payload['to-address'] = binding.toAddress;
    if (binding.comment) payload.comment = binding.comment;

    await this.command('/ip/hotspot/ip-binding/add', payload);
  }

  async toggleIpBinding(id: string, disable: boolean): Promise<void> {
    if (this.isDemo()) {
      const b = getDemo(this.session.id).ipBindings.find((x) => x['.id'] === id);
      if (b) b.disabled = disable ? 'true' : 'false';
      return;
    }
    await this.command('/ip/hotspot/ip-binding/set', {
      '.id': id,
      disabled: disable ? 'yes' : 'no',
    });
  }

  async removeIpBinding(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.ipBindings = demo.ipBindings.filter((b) => b['.id'] !== id);
      return;
    }
    await this.command('/ip/hotspot/ip-binding/remove', { '.id': id });
  }

  async getHotspotCookies(): Promise<HotspotCookie[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).cookies];
    return this.command<HotspotCookie>('/ip/hotspot/cookie/print');
  }

  async removeHotspotCookie(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.cookies = demo.cookies.filter((c) => c['.id'] !== id);
      return;
    }
    await this.command('/ip/hotspot/cookie/remove', { '.id': id });
  }

  // ==================== QUICK PRINT PACKAGES ====================

  async getQuickPrintPackages(): Promise<QuickPrintPackage[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).quickPrint];

    const scripts = await this.command<{ '.id': string; name: string; source: string }>(
      '/system/script/print',
      { '.query': ['comment=QuickPrintMikhmon'] }
    );

    return scripts.map((s) => {
      const parts = (s.source || '').split('#');
      const priceParts = (parts[12] || '0_0').split('_');
      return {
        '.id': s['.id'],
        scriptName: s.name,
        name: parts[1] || s.name,
        server: parts[2] || 'all',
        userMode: (parts[3] === 'up' ? 'up' : 'vc') as 'up' | 'vc',
        userLength: parseInt(parts[4] || '4', 10) || 4,
        prefix: parts[5] || '',
        charSet: (parts[6] || 'mix') as QuickPrintPackage['charSet'],
        profile: parts[7] || '',
        timeLimit: parts[8] || '0',
        dataLimit: parts[9] || '0',
        comment: parts[10] || '',
        validity: parts[11] || '',
        price: parseFloat(priceParts[0] || '0') || 0,
        sellingPrice: parseFloat(priceParts[1] || '0') || 0,
        lockUser: parts[13] || 'Disable',
      };
    });
  }

  async saveQuickPrintPackage(pkg: Omit<QuickPrintPackage, '.id' | 'scriptName'> & { id?: string }): Promise<void> {
    const scriptName = `Quick_Print_${pkg.name.trim().replace(/\s+/g, '-')}`;
    const source = `#${pkg.name}#${pkg.server}#${pkg.userMode}#${pkg.userLength}#${pkg.prefix}#${pkg.charSet}#${pkg.profile}#${pkg.timeLimit}#${pkg.dataLimit}#${pkg.comment}#${pkg.validity}#${pkg.price}_${pkg.sellingPrice}#${pkg.lockUser}`;

    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const item: QuickPrintPackage = {
        ...pkg,
        '.id': pkg.id || `*QP${++demo.idSeq}`,
        scriptName,
      };
      if (pkg.id) {
        demo.quickPrint = demo.quickPrint.map((q) => (q['.id'] === pkg.id ? item : q));
      } else {
        demo.quickPrint.push(item);
      }
      return;
    }

    if (pkg.id) {
      await this.command('/system/script/set', {
        '.id': pkg.id,
        name: scriptName,
        source,
        comment: 'QuickPrintMikhmon',
      });
    } else {
      await this.command('/system/script/add', {
        name: scriptName,
        source,
        comment: 'QuickPrintMikhmon',
      });
    }
  }

  async removeQuickPrintPackage(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.quickPrint = demo.quickPrint.filter((q) => q['.id'] !== id);
      return;
    }
    await this.command('/system/script/remove', { '.id': id });
  }

  // ==================== LOGS & SELLING REPORTS ====================

  async getHotspotLogs(): Promise<HotspotLogEntry[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).logs];
    const logs = await this.command<{ '.id': string; time: string; topics: string; message: string }>(
      '/log/print',
      { '.query': ['topics=hotspot,info,debug'] }
    );
    return logs
      .reverse()
      .filter((l) => l.message?.startsWith('->') || l.topics?.includes('hotspot'))
      .map((l) => {
        const parsed = parseHotspotLogLine(l.message);
        return {
          ...l,
          userOrIp: parsed.userOrIp,
          parsedMessage: parsed.parsedMessage,
        };
      });
  }

  async getSellingReports(filter?: { idhr?: string; idbl?: string }): Promise<SellingRecord[]> {
    if (this.isDemo()) {
      let list = [...getDemo(this.session.id).sellingScripts];
      if (filter?.idhr) {
        list = list.filter((r) => r.source === filter.idhr || r.date === filter.idhr);
      } else if (filter?.idbl) {
        list = list.filter((r) => r.owner === filter.idbl);
      }
      return list;
    }

    const query: string[] = [];
    if (filter?.idhr) query.push(`source=${filter.idhr}`);
    else if (filter?.idbl) query.push(`owner=${filter.idbl}`);
    else query.push('comment=mikhmon');

    const scripts = await this.command<{
      '.id': string;
      name: string;
      owner?: string;
      source?: string;
    }>('/system/script/print', { '.query': query });

    return scripts
      .filter((s) => s.name?.includes('-|-'))
      .map((s) => parseSellingScript(s));
  }

  async removeSellingRecords(ids: string[]): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const idSet = new Set(ids);
      demo.sellingScripts = demo.sellingScripts.filter((s) => !idSet.has(s['.id']));
      return;
    }
    for (const id of ids) {
      await this.command('/system/script/remove', { '.id': id });
    }
  }

  // ==================== DHCP LEASES & SCHEDULER ====================

  async getDhcpLeases(): Promise<DhcpLease[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).dhcpLeases];
    return this.command<DhcpLease>('/ip/dhcp-server/lease/print');
  }

  async makeDhcpLeaseStatic(id: string): Promise<void> {
    if (this.isDemo()) {
      const lease = getDemo(this.session.id).dhcpLeases.find((l) => l['.id'] === id);
      if (lease) lease.dynamic = 'false';
      return;
    }
    await this.command('/ip/dhcp-server/lease/make-static', { '.id': id });
  }

  async removeDhcpLease(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.dhcpLeases = demo.dhcpLeases.filter((l) => l['.id'] !== id);
      return;
    }
    await this.command('/ip/dhcp-server/lease/remove', { '.id': id });
  }

  async getSchedulers(): Promise<SystemScheduler[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).schedulers];
    return this.command<SystemScheduler>('/system/scheduler/print');
  }

  async addScheduler(sch: {
    name: string;
    startDate?: string;
    startTime: string;
    interval: string;
    onEvent: string;
    comment?: string;
  }): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.schedulers.unshift({
        '.id': `*SC${++demo.idSeq}`,
        name: sch.name,
        'start-date': sch.startDate || getDemoClock().date,
        'start-time': sch.startTime || '00:00:00',
        interval: sch.interval || '1d',
        'next-run': sch.startTime || '00:00:00',
        'run-count': '0',
        'on-event': sch.onEvent,
        comment: sch.comment || '',
        disabled: 'false',
      });
      return;
    }
    const payload: Record<string, string> = {
      name: sch.name,
      'start-time': sch.startTime || '00:00:00',
      interval: sch.interval || '1d',
      'on-event': sch.onEvent,
      disabled: 'no',
    };
    if (sch.startDate) payload['start-date'] = sch.startDate;
    if (sch.comment) payload.comment = sch.comment;
    await this.command('/system/scheduler/add', payload);
  }

  async toggleScheduler(id: string, disable: boolean): Promise<void> {
    if (this.isDemo()) {
      const s = getDemo(this.session.id).schedulers.find((x) => x['.id'] === id);
      if (s) s.disabled = disable ? 'true' : 'false';
      return;
    }
    await this.command('/system/scheduler/set', {
      '.id': id,
      disabled: disable ? 'yes' : 'no',
    });
  }

  async removeScheduler(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.schedulers = demo.schedulers.filter((s) => s['.id'] !== id);
      return;
    }
    await this.command('/system/scheduler/remove', { '.id': id });
  }

  // ==================== PPP / PPPoE (Completed Feature!) ====================

  async getPppSecrets(): Promise<PppSecret[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).pppSecrets];
    return this.command<PppSecret>('/ppp/secret/print');
  }

  async savePppSecret(secret: {
    id?: string;
    name: string;
    password: string;
    service: string;
    profile: string;
    localAddress?: string;
    remoteAddress?: string;
    comment?: string;
  }): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const item: PppSecret = {
        '.id': secret.id || `*PS${++demo.idSeq}`,
        name: secret.name,
        password: secret.password,
        service: secret.service || 'pppoe',
        profile: secret.profile || 'default',
        'local-address': secret.localAddress || '',
        'remote-address': secret.remoteAddress || '',
        comment: secret.comment || '',
        disabled: 'false',
      };
      if (secret.id) {
        demo.pppSecrets = demo.pppSecrets.map((s) => (s['.id'] === secret.id ? item : s));
      } else {
        demo.pppSecrets.unshift(item);
      }
      return;
    }

    const payload: Record<string, string> = {
      name: secret.name,
      password: secret.password,
      service: secret.service || 'pppoe',
      profile: secret.profile || 'default',
    };
    if (secret.localAddress) payload['local-address'] = secret.localAddress;
    if (secret.remoteAddress) payload['remote-address'] = secret.remoteAddress;
    if (secret.comment) payload.comment = secret.comment;

    if (secret.id) {
      await this.command('/ppp/secret/set', { '.id': secret.id, ...payload });
    } else {
      await this.command('/ppp/secret/add', payload);
    }
  }

  async togglePppSecret(id: string, disable: boolean): Promise<void> {
    if (this.isDemo()) {
      const s = getDemo(this.session.id).pppSecrets.find((x) => x['.id'] === id);
      if (s) s.disabled = disable ? 'true' : 'false';
      return;
    }
    await this.command('/ppp/secret/set', { '.id': id, disabled: disable ? 'yes' : 'no' });
  }

  async removePppSecret(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.pppSecrets = demo.pppSecrets.filter((s) => s['.id'] !== id);
      return;
    }
    await this.command('/ppp/secret/remove', { '.id': id });
  }

  async getPppProfiles(): Promise<PppProfile[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).pppProfiles];
    return this.command<PppProfile>('/ppp/profile/print');
  }

  async savePppProfile(profile: {
    id?: string;
    name: string;
    localAddress?: string;
    remoteAddress?: string;
    rateLimit?: string;
    dnsServer?: string;
    onlyOne?: 'yes' | 'no' | 'default';
  }): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      const item: PppProfile = {
        '.id': profile.id || `*PP${++demo.idSeq}`,
        name: profile.name,
        'local-address': profile.localAddress || '',
        'remote-address': profile.remoteAddress || '',
        'rate-limit': profile.rateLimit || '',
        'dns-server': profile.dnsServer || '',
        'only-one': profile.onlyOne || 'yes',
      };
      if (profile.id) {
        demo.pppProfiles = demo.pppProfiles.map((p) => (p['.id'] === profile.id ? item : p));
      } else {
        demo.pppProfiles.push(item);
      }
      return;
    }

    const payload: Record<string, string> = {
      name: profile.name,
      'only-one': profile.onlyOne || 'default',
    };
    if (profile.localAddress) payload['local-address'] = profile.localAddress;
    if (profile.remoteAddress) payload['remote-address'] = profile.remoteAddress;
    if (profile.rateLimit) payload['rate-limit'] = profile.rateLimit;
    if (profile.dnsServer) payload['dns-server'] = profile.dnsServer;

    if (profile.id) {
      await this.command('/ppp/profile/set', { '.id': profile.id, ...payload });
    } else {
      await this.command('/ppp/profile/add', payload);
    }
  }

  async removePppProfile(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.pppProfiles = demo.pppProfiles.filter((p) => p['.id'] !== id);
      return;
    }
    await this.command('/ppp/profile/remove', { '.id': id });
  }

  async getPppActive(): Promise<PppActive[]> {
    if (this.isDemo()) return [...getDemo(this.session.id).pppActive];
    return this.command<PppActive>('/ppp/active/print');
  }

  async removePppActive(id: string): Promise<void> {
    if (this.isDemo()) {
      const demo = getDemo(this.session.id);
      demo.pppActive = demo.pppActive.filter((a) => a['.id'] !== id);
      return;
    }
    await this.command('/ppp/active/remove', { '.id': id });
  }
}
