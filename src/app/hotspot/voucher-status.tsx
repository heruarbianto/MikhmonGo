import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, Clock, Search, SearchCheck, XCircle } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ModernButton,
  ModernInput,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { HotspotUser } from '@/types/mikhmon';
import { formatBytes, formatDTM, isExpiryDateComment } from '@/utils/formatters';

export default function VoucherStatusScreen() {
  const { theme, client, showToast, t } = useApp();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HotspotUser | null>(null);
  const [schedulerExpiry, setSchedulerExpiry] = useState('');
  const [searched, setSearched] = useState(false);

  const handleCheck = async () => {
    if (!client || !query.trim()) {
      showToast('Masukkan kode voucher atau username', 'warning');
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const found = await client.getHotspotUserByIdOrName(query.trim());
      setResult(found);
      if (found) {
        if (isExpiryDateComment(found.comment)) {
          setSchedulerExpiry(found.comment!.slice(0, 20));
        } else {
          const schedulers = await client.getSchedulers();
          const sch = schedulers.find((s) => s.name === found.name);
          setSchedulerExpiry(sch?.['next-run'] || 'Belum digunakan');
        }
      } else {
        setSchedulerExpiry('');
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memeriksa status', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('voucherStatus')}
        subtitle="Cek masa berlaku & pemakaian voucher"
        onBack={() => router.back()}
      />

      <ScrollView className="flex-1 px-4 pt-4">
        <AnimatedCard className="mb-4">
          <ModernInput
            label="Kode Voucher / Username"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            placeholder="Contoh: kd84m2"
            icon={<Search size={16} color={theme.textMuted} />}
            onSubmitEditing={handleCheck}
          />
          <ModernButton
            title="Cek Status Sekarang"
            loading={loading}
            icon={<SearchCheck size={17} color="#fff" />}
            onPress={handleCheck}
          />
        </AnimatedCard>

        {searched && !loading && !result && (
          <AnimatedCard>
            <View className="items-center py-6">
              <XCircle size={40} color={theme.danger} />
              <Text className="text-base font-bold mt-3" style={{ color: theme.text }}>
                Voucher Tidak Ditemukan
              </Text>
              <Text className="text-xs text-center mt-1" style={{ color: theme.textMuted }}>
                Kode "{query}" tidak terdaftar atau sudah otomatis dihapus karena kedaluwarsa.
              </Text>
            </View>
          </AnimatedCard>
        )}

        {result && (
          <AnimatedCard>
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center gap-2.5">
                <CheckCircle2
                  size={24}
                  color={result['limit-uptime'] === '1s' ? theme.danger : theme.success}
                />
                <View>
                  <Text className="text-lg font-extrabold" style={{ color: theme.text }}>
                    {result.name}
                  </Text>
                  <Text className="text-xs" style={{ color: theme.textMuted }}>
                    Profil: {result.profile}
                  </Text>
                </View>
              </View>
              <Badge
                label={
                  result['limit-uptime'] === '1s'
                    ? 'EXPIRED'
                    : result.disabled === 'true'
                    ? 'DISABLED'
                    : 'VALID'
                }
                tone={
                  result['limit-uptime'] === '1s'
                    ? 'danger'
                    : result.disabled === 'true'
                    ? 'warning'
                    : 'success'
                }
              />
            </View>

            <View
              className="p-3.5 rounded-2xl mb-3 flex-row items-center gap-3"
              style={{ backgroundColor: theme.accentSoft }}
            >
              <Clock size={20} color={theme.accent} />
              <View>
                <Text className="text-[11px] font-semibold" style={{ color: theme.textMuted }}>
                  Berlaku Hingga / Expired
                </Text>
                <Text className="text-sm font-extrabold mt-0.5" style={{ color: theme.accent }}>
                  {schedulerExpiry || '-'}
                </Text>
              </View>
            </View>

            <View className="gap-2">
              <View className="flex-row justify-between py-1.5 border-b" style={{ borderColor: theme.border }}>
                <Text className="text-xs" style={{ color: theme.textMuted }}>Uptime Terpakai</Text>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>{formatDTM(result.uptime)}</Text>
              </View>
              <View className="flex-row justify-between py-1.5 border-b" style={{ borderColor: theme.border }}>
                <Text className="text-xs" style={{ color: theme.textMuted }}>Batas Waktu</Text>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>{result['limit-uptime'] || 'Unlimited'}</Text>
              </View>
              <View className="flex-row justify-between py-1.5 border-b" style={{ borderColor: theme.border }}>
                <Text className="text-xs" style={{ color: theme.textMuted }}>Data In / Out</Text>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>
                  {formatBytes(result['bytes-in'], 1)} / {formatBytes(result['bytes-out'], 1)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-xs" style={{ color: theme.textMuted }}>MAC Terkunci</Text>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>
                  {result['mac-address'] || 'Belum terkunci'}
                </Text>
              </View>
            </View>

            <ModernButton
              title="Buka Detail Lengkap"
              variant="secondary"
              className="mt-4"
              onPress={() =>
                router.push({ pathname: '/hotspot/user-detail', params: { id: result['.id'] } })
              }
            />
          </AnimatedCard>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
