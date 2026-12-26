import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Activity,
  ChevronRight,
  Clock,
  Code2,
  Globe,
  Image as ImageIcon,
  Info,
  LogOut,
  Network,
  Palette,
  Power,
  RefreshCw,
  Router,
  Server,
  Shield,
  Sliders,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ConfirmModal,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';
import { THEME_LIST } from '@/constants/themes';

export default function MoreHubScreen() {
  const {
    theme,
    setTheme,
    language,
    setLanguage,
    activeSession,
    client,
    logout,
    showToast,
    t,
  } = useApp();

  const [powerModal, setPowerModal] = useState<'reboot' | 'shutdown' | null>(null);

  const handlePowerAction = async () => {
    if (!client || !powerModal) return;
    const action = powerModal;
    setPowerModal(null);
    try {
      if (action === 'reboot') {
        await client.reboot();
        showToast('Perintah Reboot dikirim ke MikroTik', 'warning');
      } else {
        await client.shutdown();
        showToast('Perintah Shutdown dikirim ke MikroTik', 'warning');
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal mengirim perintah', 'error');
    }
  };

  const MenuRow = ({
    icon,
    bg,
    title,
    subtitle,
    onPress,
    danger = false,
  }: {
    icon: React.ReactNode;
    bg: string;
    title: string;
    subtitle: string;
    onPress: () => void;
    danger?: boolean;
  }) => (
    <TouchableOpacity
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      className="flex-row items-center py-3 px-1"
    >
      <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3" style={{ backgroundColor: bg }}>
        {icon}
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-sm font-bold" style={{ color: danger ? theme.danger : theme.text }}>
          {title}
        </Text>
        <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={17} color={theme.textMuted} />
    </TouchableOpacity>
  );

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('more')}
        subtitle={activeSession?.hotspotName || 'System & Settings'}
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Network & PPP Tools */}
        <SectionHeader title="Jaringan, PPP & Sistem" />
        <AnimatedCard index={0}>
          <MenuRow
            icon={<Network size={18} color="#38BDF8" />}
            bg="rgba(56, 189, 248, 0.15)"
            title={t('ppp')}
            subtitle="Secrets, Profiles & Active PPPoE connections"
            onPress={() => router.push('/network/ppp')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Server size={18} color="#10B981" />}
            bg="rgba(16, 185, 129, 0.15)"
            title={t('dhcpLeases')}
            subtitle="Daftar IP DHCP, make static & hapus lease"
            onPress={() => router.push('/network/dhcp-leases')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Activity size={18} color="#A855F7" />}
            bg="rgba(168, 85, 247, 0.15)"
            title={t('trafficMonitor')}
            subtitle="Grafik Tx/Rx real-time per interface"
            onPress={() => router.push('/network/traffic')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Clock size={18} color="#F59E0B" />}
            bg="rgba(245, 158, 11, 0.15)"
            title={t('scheduler')}
            subtitle="Kelola jadwal otomatis & monitor expired profile"
            onPress={() => router.push('/network/scheduler')}
          />
        </AnimatedCard>

        {/* Router & Voucher Customization */}
        <SectionHeader title="Pengaturan & Kustomisasi" />
        <AnimatedCard index={1}>
          <MenuRow
            icon={<Router size={18} color={theme.accent} />}
            bg={theme.accentSoft}
            title={t('sessions')}
            subtitle="Ganti router, tambah sesi baru & tes ping"
            onPress={() => router.push('/sessions')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Sliders size={18} color="#0EA5E9" />}
            bg="rgba(14, 165, 233, 0.15)"
            title={t('sessionSettings')}
            subtitle={`Konfigurasi ${activeSession?.sessionName || 'router aktif'}`}
            onPress={() =>
              router.push({ pathname: '/session-form', params: { id: activeSession?.id } })
            }
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Shield size={18} color="#EC4899" />}
            bg="rgba(236, 72, 153, 0.15)"
            title={t('adminSettings')}
            subtitle="Ubah login admin, QR quick print & ukuran kertas"
            onPress={() => router.push('/settings/admin')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<ImageIcon size={18} color="#10B981" />}
            bg="rgba(16, 185, 129, 0.15)"
            title={t('uploadLogo')}
            subtitle="Upload logo brand untuk header voucher cetak"
            onPress={() => router.push('/settings/logo')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Code2 size={18} color="#A855F7" />}
            bg="rgba(168, 85, 247, 0.15)"
            title={t('templateEditor')}
            subtitle="Edit HTML template Default, Thermal & Small"
            onPress={() => router.push('/settings/template-editor')}
          />
        </AnimatedCard>

        {/* Instant Theme & Language Picker */}
        <SectionHeader title={`${t('theme')} & ${t('language')}`} />
        <AnimatedCard index={2}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <Palette size={16} color={theme.accent} />
              <Text className="text-sm font-bold" style={{ color: theme.text }}>
                {theme.name}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                setLanguage(language === 'id' ? 'en' : 'id');
              }}
              className="px-3 py-1.5 rounded-xl flex-row items-center gap-1.5"
              style={{ backgroundColor: theme.surfaceAlt }}
            >
              <Globe size={14} color={theme.accent} />
              <Text className="text-xs font-bold" style={{ color: theme.text }}>
                {language === 'id' ? 'Indonesia' : 'English'}
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-between gap-2">
            {THEME_LIST.map((th) => {
              const active = th.id === theme.id;
              return (
                <TouchableOpacity
                  key={th.id}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setTheme(th.id);
                    showToast(`Tema: ${th.name}`, 'info');
                  }}
                  className="flex-1 py-2.5 rounded-2xl items-center"
                  style={{
                    backgroundColor: th.bg,
                    borderWidth: 2,
                    borderColor: active ? th.accent : theme.border,
                  }}
                >
                  <View
                    className="w-5 h-5 rounded-full mb-1"
                    style={{ backgroundColor: th.accent }}
                  />
                  <Text
                    className="text-[10px] font-bold"
                    style={{ color: th.text }}
                    numberOfLines={1}
                  >
                    {th.name.split(' ')[0]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </AnimatedCard>

        {/* Power Control & About */}
        <SectionHeader title="Kontrol Daya & Info" />
        <AnimatedCard index={3}>
          <MenuRow
            icon={<RefreshCw size={18} color="#F59E0B" />}
            bg="rgba(245, 158, 11, 0.15)"
            title={t('reboot')}
            subtitle="Mulai ulang perangkat MikroTik"
            onPress={() => setPowerModal('reboot')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Power size={18} color="#EF4444" />}
            bg="rgba(239, 68, 68, 0.15)"
            title={t('shutdown')}
            subtitle="Matikan perangkat MikroTik"
            onPress={() => setPowerModal('shutdown')}
            danger
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<Info size={18} color="#38BDF8" />}
            bg="rgba(56, 189, 248, 0.15)"
            title={t('about')}
            subtitle="Panduan koneksi RouterOS v6/v7 & info versi"
            onPress={() => router.push('/settings/about')}
          />
          <View className="h-[1px]" style={{ backgroundColor: theme.border }} />
          <MenuRow
            icon={<LogOut size={18} color="#EF4444" />}
            bg="rgba(239, 68, 68, 0.15)"
            title={t('logout')}
            subtitle="Keluar dari sesi admin MIKHMON"
            onPress={() => {
              logout();
              router.replace('/login');
            }}
            danger
          />
        </AnimatedCard>
      </ScrollView>

      <ConfirmModal
        visible={!!powerModal}
        title={powerModal === 'reboot' ? t('reboot') : t('shutdown')}
        message={
          powerModal === 'reboot'
            ? `${t('rebootConfirm')} (${activeSession?.hotspotName})`
            : `${t('shutdownConfirm')} (${activeSession?.hotspotName})`
        }
        onCancel={() => setPowerModal(null)}
        onConfirm={handlePowerAction}
      />
    </ScreenContainer>
  );
}
