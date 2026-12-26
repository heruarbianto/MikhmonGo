import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  ExternalLink,
  Printer,
  SearchCheck,
  Settings2,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  EmptyState,
  ModernButton,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';
import { VoucherPreviewModal } from '@/components/voucher/VoucherPreviewModal';
import { HotspotUser, QuickPrintPackage, UserProfile } from '@/types/mikhmon';
import {
  formatBytes,
  formatCurrency,
  generateCredentials,
  getTodayMikrotikDate,
} from '@/utils/formatters';

const CARD_GRADIENTS: [string, string][] = [
  ['#4F46E5', '#2563EB'],
  ['#059669', '#0D9488'],
  ['#D97706', '#EA580C'],
  ['#DB2777', '#9333EA'],
  ['#0284C7', '#0891B2'],
  ['#7C3AED', '#4F46E5'],
];

export default function VouchersScreen() {
  const { theme, client, activeSession, adminConfig, showToast, t } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [quickPackages, setQuickPackages] = useState<QuickPrintPackage[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [users, setUsers] = useState<HotspotUser[]>([]);
  const [printingPkgId, setPrintingPkgId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{
    visible: boolean;
    users: HotspotUser[];
    validity: string;
    price: number;
  }>({ visible: false, users: [], validity: '', price: 0 });

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      const [qp, profs, allUsers] = await Promise.all([
        client.getQuickPrintPackages(),
        client.getUserProfiles(),
        client.getHotspotUsers(),
      ]);
      setQuickPackages(qp);
      setProfiles(profs);
      setUsers(allUsers);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat voucher', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleQuickPrint = async (pkg: QuickPrintPackage) => {
    if (!client) return;
    setPrintingPkgId(pkg['.id']);
    try {
      const creds = generateCredentials(pkg.userMode, pkg.userLength, pkg.charSet, pkg.prefix);
      const { mmddyy } = getTodayMikrotikDate();
      const randCode = Math.floor(100 + Math.random() * 899);
      const comment = `${pkg.userMode}-${randCode}-${mmddyy}-${pkg.comment}`;

      const created = await client.addHotspotUser({
        server: pkg.server || 'all',
        name: creds.username,
        password: creds.password,
        profile: pkg.profile,
        limitUptime: pkg.timeLimit || '0',
        limitBytesTotal: pkg.dataLimit || '0',
        comment,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Voucher ${created.name} berhasil dibuat!`, 'success');
      setPreviewState({
        visible: true,
        users: [created],
        validity: pkg.validity,
        price: pkg.sellingPrice || pkg.price,
      });
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal quick print', 'error');
    } finally {
      setPrintingPkgId(null);
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('vouchers')}
        subtitle={`${users.length} total voucher • ${quickPackages.length} paket cepat`}
        right={
          <TouchableOpacity
            onPress={() => router.push('/hotspot/voucher-status')}
            className="px-3 py-2 rounded-2xl flex-row items-center gap-1.5"
            style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
          >
            <SearchCheck size={15} color={theme.accent} />
            <Text className="text-xs font-bold" style={{ color: theme.text }}>
              Cek Status
            </Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />
        }
      >
        {/* Quick Print Section */}
        <SectionHeader
          title={t('quickPrint')}
          actionLabel="Kelola Paket"
          onAction={() => router.push('/hotspot/quick-print-manage')}
        />

        {quickPackages.length === 0 ? (
          <AnimatedCard className="mb-4">
            <EmptyState
              icon={<Zap size={24} color={theme.accent} />}
              title="Belum ada paket Quick Print"
              subtitle="Buat paket 1-tap untuk generate & cetak voucher seketika"
              action={
                <ModernButton
                  title="Tambah Paket Cepat"
                  size="sm"
                  icon={<Settings2 size={14} color="#fff" />}
                  onPress={() => router.push('/hotspot/quick-print-manage')}
                />
              }
            />
          </AnimatedCard>
        ) : (
          <View className="gap-3 mb-4">
            {quickPackages.map((pkg, idx) => {
              const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
              const priceVal = pkg.sellingPrice || pkg.price;
              const dataBytes = parseInt(pkg.dataLimit || '0', 10) || 0;
              return (
                <AnimatedCard
                  key={pkg['.id']}
                  index={idx}
                  noPadding
                  onPress={() => handleQuickPrint(pkg)}
                >
                  <LinearGradient
                    colors={grad}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="p-4 rounded-3xl"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center flex-1 mr-2">
                        <View className="w-11 h-11 rounded-2xl bg-white/20 items-center justify-center mr-3">
                          <Printer size={20} color="#fff" />
                        </View>
                        <View className="flex-1">
                          <Text className="text-white text-base font-extrabold" numberOfLines={1}>
                            {pkg.name}
                          </Text>
                          <Text className="text-white/80 text-xs mt-0.5">
                            {pkg.profile} • {pkg.validity || '-'}
                            {pkg.timeLimit && pkg.timeLimit !== '0' ? ` • Limit ${pkg.timeLimit}` : ''}
                            {dataBytes > 0 ? ` • ${formatBytes(dataBytes, 1)}` : ''}
                          </Text>
                        </View>
                      </View>
                      <View className="items-end">
                        <Text className="text-white text-base font-extrabold">
                          {formatCurrency(priceVal, activeSession?.currency || 'Rp')}
                        </Text>
                        <Text className="text-white/85 text-[10px] font-bold mt-0.5 uppercase">
                          {printingPkgId === pkg['.id'] ? 'Membuat...' : 'Tap Cetak →'}
                        </Text>
                      </View>
                    </View>
                  </LinearGradient>
                </AnimatedCard>
              );
            })}
          </View>
        )}

        {/* Vouchers by Profile Section (Port of hotspot/userbyprofile.php) */}
        <SectionHeader
          title="Voucher Berdasarkan Profil"
          actionLabel="+ Generate"
          onAction={() => router.push('/hotspot/generate')}
        />

        {/* All profile card */}
        <AnimatedCard
          index={quickPackages.length}
          className="mb-3"
          onPress={() => router.push({ pathname: '/hotspot/users', params: { profile: 'all' } })}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <View
                className="w-11 h-11 rounded-2xl items-center justify-center mr-3"
                style={{ backgroundColor: theme.accentSoft }}
              >
                <Ticket size={20} color={theme.accent} />
              </View>
              <View>
                <Text className="text-sm font-extrabold" style={{ color: theme.text }}>
                  Semua Profil (All)
                </Text>
                <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                  {users.length} voucher tersimpan
                </Text>
              </View>
            </View>
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => router.push('/hotspot/generate')}
                className="px-3 py-1.5 rounded-xl flex-row items-center gap-1"
                style={{ backgroundColor: theme.accentSoft }}
              >
                <Sparkles size={12} color={theme.accent} />
                <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                  Generate
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </AnimatedCard>

        <View className="gap-2.5">
          {profiles.map((prof, idx) => {
            const count = users.filter((u) => u.profile === prof.name).length;
            const sellPrice = prof.parsed?.sellingPrice || prof.parsed?.price || 0;
            return (
              <AnimatedCard key={prof['.id']} index={idx + 2}>
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center flex-1 mr-2">
                    <View
                      className="w-10 h-10 rounded-2xl items-center justify-center mr-3"
                      style={{ backgroundColor: theme.surfaceAlt }}
                    >
                      <Ticket size={18} color={theme.accent} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-bold" style={{ color: theme.text }}>
                        {prof.name}
                      </Text>
                      <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                        {count} item • {prof.parsed?.validity || 'No exp'} •{' '}
                        {sellPrice > 0
                          ? formatCurrency(sellPrice, activeSession?.currency || 'Rp')
                          : 'Gratis'}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-lg font-extrabold" style={{ color: theme.accent }}>
                    {count}
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  <ModernButton
                    title="Buka Daftar"
                    size="sm"
                    variant="secondary"
                    icon={<ExternalLink size={13} color={theme.text} />}
                    onPress={() =>
                      router.push({ pathname: '/hotspot/users', params: { profile: prof.name } })
                    }
                    className="flex-1"
                  />
                  <ModernButton
                    title="Generate"
                    size="sm"
                    icon={<Sparkles size={13} color="#fff" />}
                    onPress={() =>
                      router.push({
                        pathname: '/hotspot/generate',
                        params: { genprof: prof.name },
                      })
                    }
                    className="flex-1"
                  />
                </View>
              </AnimatedCard>
            );
          })}
        </View>
      </ScrollView>

      <VoucherPreviewModal
        visible={previewState.visible}
        onClose={() => setPreviewState((p) => ({ ...p, visible: false }))}
        users={previewState.users}
        validity={previewState.validity}
        price={previewState.price}
        initialTemplate="thermal"
        initialQr={adminConfig.quickPrintQr}
      />
    </ScreenContainer>
  );
}
