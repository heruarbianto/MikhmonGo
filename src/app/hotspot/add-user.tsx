import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Info, Save } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { UserProfile } from '@/types/mikhmon';
import { formatCurrency, sanitizeComment } from '@/utils/formatters';

export default function AddUserScreen() {
  const { theme, client, activeSession, showToast, t } = useApp();
  const [servers, setServers] = useState<string[]>(['all']);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  const [server, setServer] = useState('all');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState('');
  const [timeLimit, setTimeLimit] = useState('');
  const [dataLimit, setDataLimit] = useState('');
  const [dataUnit, setDataUnit] = useState<'1048576' | '1073741824'>('1048576');
  const [macAddress, setMacAddress] = useState('');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) return;
    Promise.all([client.getHotspotServers(), client.getUserProfiles()]).then(([srvs, profs]) => {
      setServers(['all', ...srvs.map((s) => s.name)]);
      setProfiles(profs);
      if (profs.length > 0) setProfile(profs[0].name);
    });
  }, [client]);

  const selectedProfileObj = profiles.find((p) => p.name === profile);

  const handleSave = async () => {
    if (!client) return;
    if (!name.trim() || !password.trim()) {
      showToast('Username & password wajib diisi', 'warning');
      return;
    }
    setSaving(true);
    try {
      const modePrefix = name.trim() === password.trim() ? 'vc-' : 'up-';
      const cleanComment = sanitizeComment(comment);
      const dataBytes = dataLimit
        ? String(Math.round((parseFloat(dataLimit) || 0) * parseInt(dataUnit, 10)))
        : '0';

      const created = await client.addHotspotUser({
        server,
        name: name.trim(),
        password: password.trim(),
        profile: profile || 'default',
        limitUptime: timeLimit.trim() || '0',
        limitBytesTotal: dataBytes,
        comment: `${modePrefix}${cleanComment}`,
        macAddress: macAddress.trim() || undefined,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`User ${created.name} berhasil ditambahkan`, 'success');
      router.replace({ pathname: '/hotspot/user-detail', params: { id: created['.id'] || created.name } });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal menambah user', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader title={t('addUser')} subtitle="Buat akun hotspot manual" onBack={() => router.back()} />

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
            <ModernSelect
              label={t('server')}
              value={server}
              onChange={setServer}
              options={servers.map((s) => ({ label: s, value: s }))}
            />
            <ModernInput
              label={t('username')}
              value={name}
              onChangeText={setName}
              autoCapitalize="none"
              placeholder="Contoh: tamu01 atau kode voucher"
            />
            <ModernInput
              label={t('password')}
              value={password}
              onChangeText={setPassword}
              isPassword
              autoCapitalize="none"
              placeholder="Samakan dengan username untuk mode Voucher"
            />
            <ModernSelect
              label={t('profile')}
              value={profile}
              onChange={setProfile}
              options={profiles.map((p) => ({
                label: p.name,
                value: p.name,
                subtitle: `${p['rate-limit'] || 'Unlimited'} • ${p.parsed?.validity || 'No exp'}`,
              }))}
            />

            {selectedProfileObj?.parsed && (
              <View
                className="px-3.5 py-2.5 rounded-2xl mb-3.5 flex-row items-center gap-2"
                style={{ backgroundColor: theme.accentSoft }}
              >
                <Info size={15} color={theme.accent} />
                <Text className="text-xs font-semibold flex-1" style={{ color: theme.accent }}>
                  Validity: {selectedProfileObj.parsed.validity || '-'} • Harga:{' '}
                  {formatCurrency(
                    selectedProfileObj.parsed.sellingPrice || selectedProfileObj.parsed.price,
                    activeSession?.currency || 'Rp'
                  )}{' '}
                  • Lock MAC: {selectedProfileObj.parsed.lockUser}
                </Text>
              </View>
            )}

            <ModernInput
              label={t('timeLimit')}
              value={timeLimit}
              onChangeText={setTimeLimit}
              autoCapitalize="none"
              placeholder="Contoh: 2h, 1d, 30m (kosong = unlimited)"
              helper="Format [wdhm]: 30d = 30 hari, 12h = 12 jam, 4w3d = 31 hari"
            />

            <View className="flex-row gap-3">
              <ModernInput
                label={t('dataLimit')}
                value={dataLimit}
                onChangeText={setDataLimit}
                keyboardType="numeric"
                placeholder="0"
                containerClassName="flex-1"
              />
              <View className="w-28">
                <ModernSelect
                  label="Satuan"
                  value={dataUnit}
                  onChange={(v) => setDataUnit(v as '1048576' | '1073741824')}
                  options={[
                    { label: 'MB', value: '1048576' },
                    { label: 'GB', value: '1073741824' },
                  ]}
                />
              </View>
            </View>

            <ModernInput
              label="MAC Address (Opsional)"
              value={macAddress}
              onChangeText={setMacAddress}
              autoCapitalize="characters"
              placeholder="AA:BB:CC:DD:EE:FF"
            />

            <ModernInput
              label={t('comment')}
              value={comment}
              onChangeText={(v) => setComment(sanitizeComment(v))}
              autoCapitalize="none"
              placeholder="Tanpa spasi & karakter khusus"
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
