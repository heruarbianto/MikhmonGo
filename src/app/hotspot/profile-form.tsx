import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Save } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { ExpiredMode } from '@/types/mikhmon';

export default function ProfileFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { theme, client, activeSession, showToast, t } = useApp();

  const [pools, setPools] = useState<string[]>(['none']);
  const [queues, setQueues] = useState<string[]>(['none']);

  const [name, setName] = useState('');
  const [addressPool, setAddressPool] = useState('none');
  const [sharedUsers, setSharedUsers] = useState('1');
  const [rateLimit, setRateLimit] = useState('');
  const [expiredMode, setExpiredMode] = useState<ExpiredMode>('remc');
  const [validity, setValidity] = useState('1d');
  const [price, setPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [lockUser, setLockUser] = useState<'Enable' | 'Disable'>('Disable');
  const [parentQueue, setParentQueue] = useState('none');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) return;
    Promise.all([client.getIpPools(), client.getSimpleQueues(), client.getUserProfiles()]).then(
      ([ipPools, simpleQueues, allProfiles]) => {
        setPools(['none', ...ipPools.map((p) => p.name)]);
        setQueues(['none', ...simpleQueues.map((q) => q.name)]);

        if (id) {
          const existing = allProfiles.find((p) => p['.id'] === id || p.name === id);
          if (existing) {
            setName(existing.name);
            setAddressPool(existing['address-pool'] || 'none');
            setSharedUsers(existing['shared-users'] || '1');
            setRateLimit(existing['rate-limit'] || '');
            setExpiredMode(existing.parsed?.expiredMode || '0');
            setValidity(existing.parsed?.validity || '');
            setPrice(existing.parsed?.price ? String(existing.parsed.price) : '');
            setSellingPrice(
              existing.parsed?.sellingPrice ? String(existing.parsed.sellingPrice) : ''
            );
            setLockUser(existing.parsed?.lockUser || 'Disable');
            setParentQueue(existing['parent-queue'] || 'none');
          }
        }
      }
    );
  }, [client, id]);

  const handleSave = async () => {
    if (!client) return;
    if (!name.trim()) {
      showToast('Nama profil wajib diisi', 'warning');
      return;
    }
    if (expiredMode !== '0' && !validity.trim()) {
      showToast('Masa berlaku (Validity) wajib diisi untuk mode expired ini', 'warning');
      return;
    }

    setSaving(true);
    try {
      await client.saveUserProfile({
        id,
        name: name.trim().replace(/\s+/g, '-'),
        addressPool,
        sharedUsers: sharedUsers.trim() || '1',
        rateLimit: rateLimit.trim(),
        expiredMode,
        validity: validity.trim(),
        price: parseFloat(price) || 0,
        sellingPrice: parseFloat(sellingPrice) || 0,
        lockUser,
        parentQueue,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Profil & script monitor berhasil disimpan', 'success');
      router.back();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal menyimpan profil', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader
        title={id ? t('editProfile') : t('addProfile')}
        subtitle="Otomatis membuat script on-login & monitor expired"
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-4 pt-4"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <AnimatedCard>
            <ModernInput
              label="Nama Profil"
              value={name}
              onChangeText={(v) => setName(v.replace(/\s+/g, '-'))}
              autoCapitalize="none"
              placeholder="Contoh: 1Hari-10K"
              helper="Spasi otomatis diubah menjadi tanda hubung (-)"
            />

            <ModernSelect
              label={t('addressPool')}
              value={addressPool}
              onChange={setAddressPool}
              options={pools.map((p) => ({ label: p, value: p }))}
            />

            <View className="flex-row gap-3">
              <ModernInput
                label={t('sharedUsers')}
                value={sharedUsers}
                onChangeText={setSharedUsers}
                keyboardType="numeric"
                containerClassName="w-28"
              />
              <ModernInput
                label={t('rateLimit')}
                value={rateLimit}
                onChangeText={setRateLimit}
                autoCapitalize="none"
                placeholder="cth: 2M/5M"
                containerClassName="flex-1"
              />
            </View>

            <ModernSelect
              label={t('expiredMode')}
              value={expiredMode}
              onChange={(v) => setExpiredMode(v as ExpiredMode)}
              options={[
                { label: 'None', value: '0', subtitle: 'Tanpa kontrol masa berlaku otomatis' },
                { label: 'Remove', value: 'rem', subtitle: 'Hapus user otomatis saat kedaluwarsa' },
                { label: 'Notice', value: 'ntf', subtitle: 'Tandai expired (limit-uptime=1s) tanpa hapus' },
                {
                  label: 'Remove & Record',
                  value: 'remc',
                  subtitle: 'Hapus saat expired + catat di Laporan Penjualan',
                },
                {
                  label: 'Notice & Record',
                  value: 'ntfc',
                  subtitle: 'Tandai expired + catat di Laporan Penjualan',
                },
              ]}
            />

            {expiredMode !== '0' && (
              <ModernInput
                label={t('validity')}
                value={validity}
                onChangeText={setValidity}
                autoCapitalize="none"
                placeholder="cth: 2h, 1d, 7d, 30d, 5h30m"
                helper="Format [wdhm]: 30d = 30 hari, 12h = 12 jam, 30m = 30 menit"
              />
            )}

            <View className="flex-row gap-3">
              <ModernInput
                label={`${t('price')} (${activeSession?.currency || 'Rp'})`}
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                placeholder="0"
                containerClassName="flex-1"
              />
              <ModernInput
                label={`${t('sellingPrice')} (${activeSession?.currency || 'Rp'})`}
                value={sellingPrice}
                onChangeText={setSellingPrice}
                keyboardType="numeric"
                placeholder="0"
                containerClassName="flex-1"
              />
            </View>

            <ModernSelect
              label={t('lockUser')}
              value={lockUser}
              onChange={(v) => setLockUser(v as 'Enable' | 'Disable')}
              options={[
                { label: 'Disable', value: 'Disable', subtitle: 'Bisa pindah perangkat' },
                { label: 'Enable', value: 'Enable', subtitle: 'Kunci MAC perangkat pertama login' },
              ]}
            />

            <ModernSelect
              label={t('parentQueue')}
              value={parentQueue}
              onChange={setParentQueue}
              options={queues.map((q) => ({ label: q, value: q }))}
            />

            <ModernButton
              title={t('save')}
              size="lg"
              loading={saving}
              icon={<Save size={18} color="#fff" />}
              onPress={handleSave}
              className="mt-2"
            />
          </AnimatedCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
