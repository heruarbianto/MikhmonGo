import { ThemeId } from '@/types/mikhmon';

export interface AppTheme {
  id: ThemeId;
  name: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSecondary: string;
  accentSoft: string;
  gradient: [string, string];
  tabBg: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

export const THEMES: Record<ThemeId, AppTheme> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Dark',
    isDark: true,
    bg: '#060A13',
    surface: '#0F172A',
    surfaceAlt: '#1E293B',
    border: 'rgba(148, 163, 184, 0.14)',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    accent: '#6366F1',
    accentSecondary: '#38BDF8',
    accentSoft: 'rgba(99, 102, 241, 0.16)',
    gradient: ['#4F46E5', '#0EA5E9'],
    tabBg: 'rgba(15, 23, 42, 0.94)',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#38BDF8',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Blue',
    isDark: true,
    bg: '#050D1A',
    surface: '#0C1A33',
    surfaceAlt: '#162849',
    border: 'rgba(56, 189, 248, 0.16)',
    text: '#F0F9FF',
    textMuted: '#7DD3FC',
    accent: '#0EA5E9',
    accentSecondary: '#6366F1',
    accentSoft: 'rgba(14, 165, 233, 0.16)',
    gradient: ['#0284C7', '#3B82F6'],
    tabBg: 'rgba(12, 26, 51, 0.94)',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#F43F5E',
    info: '#38BDF8',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Cyber',
    isDark: true,
    bg: '#04120E',
    surface: '#0A221B',
    surfaceAlt: '#13352B',
    border: 'rgba(52, 211, 153, 0.16)',
    text: '#ECFDF5',
    textMuted: '#6EE7B7',
    accent: '#10B981',
    accentSecondary: '#14B8A6',
    accentSoft: 'rgba(16, 185, 129, 0.16)',
    gradient: ['#059669', '#0D9488'],
    tabBg: 'rgba(10, 34, 27, 0.94)',
    success: '#34D399',
    warning: '#FBBF24',
    danger: '#FB7185',
    info: '#2DD4BF',
  },
  rose: {
    id: 'rose',
    name: 'Rose Neon',
    isDark: true,
    bg: '#130710',
    surface: '#220E1D',
    surfaceAlt: '#36162E',
    border: 'rgba(244, 114, 182, 0.18)',
    text: '#FDF2F8',
    textMuted: '#F9A8D4',
    accent: '#EC4899',
    accentSecondary: '#A855F7',
    accentSoft: 'rgba(236, 72, 153, 0.16)',
    gradient: ['#DB2777', '#9333EA'],
    tabBg: 'rgba(34, 14, 29, 0.94)',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#F43F5E',
    info: '#C084FC',
  },
  light: {
    id: 'light',
    name: 'Clean Light',
    isDark: false,
    bg: '#F1F5F9',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    border: 'rgba(15, 23, 42, 0.08)',
    text: '#0F172A',
    textMuted: '#64748B',
    accent: '#4F46E5',
    accentSecondary: '#0284C7',
    accentSoft: 'rgba(79, 70, 229, 0.10)',
    gradient: ['#4F46E5', '#0EA5E9'],
    tabBg: 'rgba(255, 255, 255, 0.96)',
    success: '#059669',
    warning: '#D97706',
    danger: '#DC2626',
    info: '#0284C7',
  },
};

export const THEME_LIST: AppTheme[] = Object.values(THEMES);
