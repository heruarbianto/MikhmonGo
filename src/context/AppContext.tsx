import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AdminConfig,
  LanguageCode,
  LastGenerateInfo,
  RouterSession,
  ThemeId,
  VoucherTemplates,
} from '@/types/mikhmon';
import { AppTheme, THEMES } from '@/constants/themes';
import { TRANSLATIONS, TranslationKeys } from '@/i18n/translations';
import { RouterOSClient } from '@/services/routeros';
import { DEFAULT_VOUCHER_TEMPLATES } from '@/services/voucherHtml';

const STORAGE_KEYS = {
  ADMIN: '@mikhmon/admin_config_v1',
  SESSIONS: '@mikhmon/sessions_v1',
  ACTIVE_SESSION_ID: '@mikhmon/active_session_v1',
  TEMPLATES: '@mikhmon/templates_v1',
  LAST_GENERATE: '@mikhmon/last_generate_v1',
  AUTH: '@mikhmon/auth_v1',
};

const DEFAULT_ADMIN: AdminConfig = {
  username: 'mikhmon',
  password: '1234',
  quickPrintQr: true,
  theme: 'obsidian',
  language: 'id',
  defaultPaperSize: '58mm',
};

const DEFAULT_SESSIONS: RouterSession[] = [
  {
    id: 'demo-hotspot',
    sessionName: 'Demo-Hotspot',
    ipHost: '192.168.88.1',
    port: '80',
    connectionMode: 'demo',
    username: 'admin',
    password: '',
    hotspotName: 'MIKHMON WiFi Pro',
    dnsName: 'hotspot.mikhmon.net',
    currency: 'Rp',
    autoReload: 15,
    trafficInterface: 1,
    idleTimeout: '30',
    liveReport: true,
  },
];

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

interface AppContextValue {
  ready: boolean;
  isLoggedIn: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  adminConfig: AdminConfig;
  updateAdminConfig: (patch: Partial<AdminConfig>) => Promise<void>;
  theme: AppTheme;
  setTheme: (themeId: ThemeId) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: TranslationKeys) => string;
  sessions: RouterSession[];
  activeSession: RouterSession | null;
  setActiveSessionById: (id: string | null) => Promise<void>;
  saveSession: (session: RouterSession) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  client: RouterOSClient | null;
  templates: VoucherTemplates;
  updateTemplate: (key: keyof VoucherTemplates, html: string) => Promise<void>;
  resetTemplate: (key: keyof VoucherTemplates) => Promise<void>;
  lastGenerate: LastGenerateInfo | null;
  setLastGenerate: (info: LastGenerateInfo) => Promise<void>;
  toast: ToastMessage | null;
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: () => void;
  idleSecondsLeft: number | null;
  resetIdleTimer: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(DEFAULT_ADMIN);
  const [sessions, setSessions] = useState<RouterSession[]>(DEFAULT_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(DEFAULT_SESSIONS[0].id);
  const [templates, setTemplates] = useState<VoucherTemplates>(DEFAULT_VOUCHER_TEMPLATES);
  const [lastGenerate, setLastGenerateState] = useState<LastGenerateInfo | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [idleSecondsLeft, setIdleSecondsLeft] = useState<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [rawAdmin, rawSessions, rawActiveId, rawTemplates, rawLastGen, rawAuth] =
          await Promise.all([
            AsyncStorage.getItem(STORAGE_KEYS.ADMIN),
            AsyncStorage.getItem(STORAGE_KEYS.SESSIONS),
            AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION_ID),
            AsyncStorage.getItem(STORAGE_KEYS.TEMPLATES),
            AsyncStorage.getItem(STORAGE_KEYS.LAST_GENERATE),
            AsyncStorage.getItem(STORAGE_KEYS.AUTH),
          ]);

        if (rawAdmin) setAdminConfig({ ...DEFAULT_ADMIN, ...JSON.parse(rawAdmin) });
        if (rawSessions) {
          const parsed = JSON.parse(rawSessions);
          if (Array.isArray(parsed) && parsed.length > 0) setSessions(parsed);
        }
        if (rawActiveId) setActiveSessionId(rawActiveId);
        if (rawTemplates) setTemplates({ ...DEFAULT_VOUCHER_TEMPLATES, ...JSON.parse(rawTemplates) });
        if (rawLastGen) setLastGenerateState(JSON.parse(rawLastGen));
        if (rawAuth === 'true') setIsLoggedIn(true);
      } catch (e) {
        console.warn('Failed to hydrate MIKHMON state:', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const activeSession = useMemo(() => {
    if (!sessions.length) return null;
    return sessions.find((s) => s.id === activeSessionId) || sessions[0];
  }, [sessions, activeSessionId]);

  const client = useMemo(() => {
    if (!activeSession) return null;
    return new RouterOSClient(activeSession);
  }, [activeSession]);

  const theme = useMemo(() => THEMES[adminConfig.theme] || THEMES.obsidian, [adminConfig.theme]);

  const t = useCallback(
    (key: TranslationKeys) => TRANSLATIONS[adminConfig.language]?.[key] || TRANSLATIONS.id[key],
    [adminConfig.language]
  );

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const login = useCallback(
    (username: string, password: string) => {
      if (username.trim() === adminConfig.username && password === adminConfig.password) {
        setIsLoggedIn(true);
        AsyncStorage.setItem(STORAGE_KEYS.AUTH, 'true');
        return true;
      }
      return false;
    },
    [adminConfig.username, adminConfig.password]
  );

  const logout = useCallback(() => {
    setIsLoggedIn(false);
    AsyncStorage.setItem(STORAGE_KEYS.AUTH, 'false');
  }, []);

  // Idle timeout tracking (Mikhmon v3.17 feature)
  const resetIdleTimer = useCallback(() => {
    const idleStr = activeSession?.idleTimeout;
    if (!isLoggedIn || !idleStr || idleStr === 'disable') {
      setIdleSecondsLeft(null);
      return;
    }
    const mins = parseInt(idleStr, 10);
    if (!isNaN(mins) && mins > 0) {
      setIdleSecondsLeft(mins * 60);
    } else {
      setIdleSecondsLeft(null);
    }
  }, [activeSession?.idleTimeout, isLoggedIn]);

  useEffect(() => {
    resetIdleTimer();
  }, [resetIdleTimer]);

  useEffect(() => {
    if (!isLoggedIn || idleSecondsLeft === null) return;
    const interval = setInterval(() => {
      setIdleSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          logout();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isLoggedIn, idleSecondsLeft !== null, logout]);

  const updateAdminConfig = useCallback(async (patch: Partial<AdminConfig>) => {
    setAdminConfig((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(STORAGE_KEYS.ADMIN, JSON.stringify(next));
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (themeId: ThemeId) => {
      updateAdminConfig({ theme: themeId });
    },
    [updateAdminConfig]
  );

  const setLanguage = useCallback(
    (language: LanguageCode) => {
      updateAdminConfig({ language });
    },
    [updateAdminConfig]
  );

  const setActiveSessionById = useCallback(async (id: string | null) => {
    setActiveSessionId(id);
    if (id) {
      await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, id);
    } else {
      await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION_ID);
    }
  }, []);

  const saveSession = useCallback(async (session: RouterSession) => {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === session.id);
      const next = exists
        ? prev.map((s) => (s.id === session.id ? session : s))
        : [...prev, session];
      AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(next));
      return next;
    });
  }, []);

  const deleteSession = useCallback(
    async (id: string) => {
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(next));
        if (activeSessionId === id) {
          const fallback = next[0]?.id || null;
          setActiveSessionId(fallback);
          if (fallback) AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, fallback);
        }
        return next;
      });
    },
    [activeSessionId]
  );

  const updateTemplate = useCallback(async (key: keyof VoucherTemplates, html: string) => {
    setTemplates((prev) => {
      const next = { ...prev, [key]: html };
      AsyncStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(next));
      return next;
    });
  }, []);

  const resetTemplate = useCallback(async (key: keyof VoucherTemplates) => {
    setTemplates((prev) => {
      const next = { ...prev, [key]: DEFAULT_VOUCHER_TEMPLATES[key] };
      AsyncStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(next));
      return next;
    });
  }, []);

  const setLastGenerate = useCallback(async (info: LastGenerateInfo) => {
    setLastGenerateState(info);
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_GENERATE, JSON.stringify(info));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      isLoggedIn,
      login,
      logout,
      adminConfig,
      updateAdminConfig,
      theme,
      setTheme,
      language: adminConfig.language,
      setLanguage,
      t,
      sessions,
      activeSession,
      setActiveSessionById,
      saveSession,
      deleteSession,
      client,
      templates,
      updateTemplate,
      resetTemplate,
      lastGenerate,
      setLastGenerate,
      toast,
      showToast,
      dismissToast,
      idleSecondsLeft,
      resetIdleTimer,
    }),
    [
      ready,
      isLoggedIn,
      login,
      logout,
      adminConfig,
      updateAdminConfig,
      theme,
      setTheme,
      t,
      sessions,
      activeSession,
      setActiveSessionById,
      saveSession,
      deleteSession,
      client,
      templates,
      updateTemplate,
      resetTemplate,
      lastGenerate,
      setLastGenerate,
      toast,
      showToast,
      dismissToast,
      idleSecondsLeft,
      resetIdleTimer,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
