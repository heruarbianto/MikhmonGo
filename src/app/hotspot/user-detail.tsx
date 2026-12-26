import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  Share,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Bluetooth,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Share2,
  Trash2,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ConfirmModal,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { VoucherPreviewModal } from '@/components/voucher/VoucherPreviewModal';
import { HotspotUser, UserProfile } from '@/types/mikhmon';
import {
  buildQuickPrinterIntentUrl,
  buildWhatsAppVoucherText,
  formatBytes,
  formatCurrency,
  formatDTM,
  isExpiryDateComment,
} from '@/utils/formatters';

export default function UserDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, client, activeSession, adminConfig, showToast, t } = useApp();

  const [user, setUser] = useState<HotspotUser | null>(null);
  const [servers, setServers] = useState<string[]>(['all']);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  const [enabled, setEnabled] = useState<'no' | 'yes'>('no');
  const [server, setServer] = useState('all');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [profile, setProfile] = useState('');
  const [macAddress, setMacAddress] = useState('');
  const [timeLimit, setTimeLimit] = useState('');
  const [dataLimit, setDataLimit] = useState('');
  const [dataUnit, setDataUnit] = useState<'1048576' | '1073741824'>('1048576');
  const [expiryPrefix, setExpiryPrefix] = useState('');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printQr, setPrintQr] = useState(true);

  const loadUser = useCallback(async () => {
    if (!client || !id) return;
    const [found, srvs, profs] = await Promise.all([
      client.getHotspotUserByIdOrName(id),
      client.getHotspotServers(),
      client.getUserProfiles(),
    ]);
    setServers(['all', ...srvs.map((s) => s.name)]);
    setProfiles(profs);
    if (!found) {
      showToast('User tidak ditemukan', 'error');
      router.back();
      return;
    }
    setUser(found);
    setEnabled(found.disabled === 'true' ? 'yes' : 'no');
    setServer(found.server || 'all');
    setName(found.name);
    setPassword(found.password);
    setProfile(found.profile);
    setMacAddress(found['mac-address'] || '');
    setTimeLimit(found['limit-uptime'] === '1s' || found['limit-uptime'] === '0' ? '' : found['limit-uptime'] || '');

    const bytes = parseInt(found['limit-bytes-total'] || '0', 10) || 0;
    if (bytes >= 1073741824 && bytes % 1073741824 === 0) {
      setDataLimit(String(bytes / 1073741824));
      setDataUnit('1073741824');
    } else if (bytes > 0) {
      setDataLimit(String(Number((bytes / 1048576).toFixed(2))));
      setDataUnit('1048576');
    } else {
      setDataLimit('');
      setDataUnit('1048576');
    }

    // Mikhmon v3.14 comment expiry preservation
    const rawComment = found.comment || '';
    if (isExpiryDateComment(rawComment)) {
      setExpiryPrefix(rawComment.slice(0, 20));
      setComment(rawComment.slice(21));
    } else {
      setExpiryPrefix('');
      setComment(rawComment);
    }
  }, [client, id, showToast]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const profObj = profiles.find((p) => p.name === profile);
  const validity = profObj?.parsed?.validity || '';
  const price = profObj?.parsed?.price || 0;
  const sellingPrice = profObj?.parsed?.sellingPrice || price;

  const handleSave = async () => {
    if (!client || !user) return;
    setSaving(true);
    try {
      const dataBytes = dataLimit
        ? String(Math.round((parseFloat(dataLimit) || 0) * parseInt(dataUnit, 10)))
        : '0';

      let finalComment = comment.trim();
      if (expiryPrefix) {
        finalComment = finalComment ? `${expiryPrefix} ${finalComment}` : expiryPrefix;
      } else if (finalComment && !finalComment.startsWith('vc-') && !finalComment.startsWith('up-')) {
        finalComment = `${name === password ? 'vc-' : 'up-'}${finalComment}`;
      }

      await client.updateHotspotUser(user['.id'], {
        server,
        name: name.trim(),
        password: password.trim(),
        profile,
        disabled: enabled,
        limitUptime: timeLimit.trim() || '0',
        limitBytesTotal: dataBytes,
        comment: finalComment,
        macAddress: macAddress.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Perubahan user disimpan', 'success');
      loadUser();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal menyimpan user', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!client || !user) return;
    await client.resetHotspotUser(user['.id'], user.name);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast(`User ${user.name} di-reset`, 'success');
    loadUser();
  };

  const handleShareWA = async () => {
    if (!user || !activeSession) return;
    const msg = buildWhatsAppVoucherText({
      hotspotName: activeSession.hotspotName,
      dnsName: activeSession.dnsName,
      username: user.name,
      password: user.password,
      validity,
      timeLimit: user['limit-uptime'],
      dataLimitBytes: parseInt(user['limit-bytes-total'] || '0', 10) || 0,
      price: sellingPrice,
      currency: activeSession.currency,
    });
    const waUrl = `whatsapp://send?text=${encodeURIComponent(msg)}`;
    try {
      if (await Linking.canOpenURL(waUrl)) await Linking.openURL(waUrl);
      else await Share.share({ message: msg });
    } catch {
      await Share.share({ message: msg });
    }
  };

  const handleQuickPrinterBt = async () => {
    if (!user || !activeSession) return;
    const intentUrl = buildQuickPrinterIntentUrl({
      hotspotName: activeSession.hotspotName,
      dnsName: activeSession.dnsName,
      username: user.name,
      password: user.password,
      validity,
      timeLimit: user['limit-uptime'],
      dataLimitBytes: parseInt(user['limit-bytes-total'] || '0', 10) || 0,
      price: sellingPrice,
      currency: activeSession.currency,
      includeQr: adminConfig.quickPrintQr,
    });
    if (Platform.OS === 'android') {
      try {
        await Linking.openURL(intentUrl);
        return;
      } catch {
        showToast('Buka preview cetak PDF / Thermal', 'info');
      }
    }
    setPrintQr(adminConfig.quickPrintQr);
    setPrintOpen(true);
  };

  if (!user) return <ScreenContainer><ScreenHeader title={t('editUser')} onBack={() => router.back()} /></ScreenContainer>;

  const isExpired = user['limit-uptime'] === '1s';

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader
        title={user.name}
        subtitle={`${user.profile} • ${isExpired ? 'EXPIRED' : 'Aktif'}`}
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-4 pt-3"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Quick Voucher Actions */}
          <AnimatedCard className="mb-3.5">
            <View className="flex-row items-center justify-between mb-3">
              <View>
                <Text className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                  Uptime & Pemakaian Data
                </Text>
                <Text className="text-sm font-extrabold mt-0.5" style={{ color: theme.text }}>
                  {formatDTM(user.uptime)} • ↓{formatBytes(user['bytes-in'], 1)} / ↑
                  {formatBytes(user['bytes-out'], 1)}
                </Text>
              </View>
              {isExpired ? <Badge label="EXPIRED" tone="danger" /> : <Badge label="READY" tone="success" />}
            </View>

            <View className="flex-row flex-wrap gap-2">
              <ModernButton
                title={t('print')}
                size="sm"
                variant="secondary"
                icon={<Printer size={13} color={theme.accent} />}
                onPress={() => {
                  setPrintQr(false);
                  setPrintOpen(true);
                }}
              />
              <ModernButton
                title={t('printQr')}
                size="sm"
                icon={<QrCode size={13} color="#fff" />}
                onPress={() => {
                  setPrintQr(true);
                  setPrintOpen(true);
                }}
              />
              <ModernButton
                title={t('printBt')}
                size="sm"
                variant="secondary"
                icon={<Bluetooth size={13} color="#38BDF8" />}
                onPress={handleQuickPrinterBt}
              />
              <ModernButton
                title={t('shareWa')}
                size="sm"
                variant="success"
                icon={<Share2 size={13} color="#fff" />}
                onPress={handleShareWA}
              />
              <ModernButton
                title={t('reset')}
                size="sm"
                variant="outline"
                icon={<RotateCcw size={13} color={theme.accent} />}
                onPress={handleReset}
              />
            </View>
          </AnimatedCard>

          {/* Edit Form */}
          <AnimatedCard index={1}>
            <ModernSelect
              label="Status Akun"
              value={enabled}
              onChange={(v) => setEnabled(v as 'no' | 'yes')}
              options={[
                { label: 'Aktif (Enabled)', value: 'no' },
                { label: 'Nonaktif (Disabled)', value: 'yes' },
              ]}
            />
            <ModernSelect
              label={t('server')}
              value={server}
              onChange={setServer}
              options={servers.map((s) => ({ label: s, value: s }))}
            />
            <ModernInput label={t('username')} value={name} onChangeText={setName} autoCapitalize="none" />
            <ModernInput label={t('password')} value={password} onChangeText={setPassword} isPassword autoCapitalize="none" />
            <ModernSelect
              label={t('profile')}
              value={profile}
              onChange={setProfile}
              options={profiles.map((p) => ({ label: p.name, value: p.name }))}
            />
            <ModernInput
              label="MAC Address"
              value={macAddress}
              onChangeText={setMacAddress}
              autoCapitalize="characters"
            />
            <ModernInput
              label={t('timeLimit')}
              value={timeLimit}
              onChangeText={setTimeLimit}
              placeholder="Contoh: 2h, 1d"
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

            {!!expiryPrefix && (
              <ModernInput
                label="Tanggal Kedaluwarsa (Auto)"
                value={expiryPrefix}
                editable={false}
              />
            )}

            <ModernInput
              label={t('comment')}
              value={comment}
              onChangeText={setComment}
              autoCapitalize="none"
            />

            <View
              className="flex-row justify-between px-3.5 py-2.5 rounded-2xl mb-4"
              style={{ backgroundColor: theme.surfaceAlt }}
            >
              <Text className="text-xs" style={{ color: theme.textMuted }}>
                Validity: <Text style={{ color: theme.text }}>{validity || '-'}</Text>
              </Text>
              <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                {formatCurrency(sellingPrice, activeSession?.currency || 'Rp')}
              </Text>
            </View>

            <View className="flex-row gap-3">
              <ModernButton
                title={t('delete')}
                variant="danger"
                icon={<Trash2 size={16} color="#fff" />}
                onPress={() => setConfirmDelete(true)}
              />
              <ModernButton
                title={t('save')}
                loading={saving}
                icon={<Save size={16} color="#fff" />}
                onPress={handleSave}
                className="flex-1"
              />
            </View>
          </AnimatedCard>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={confirmDelete}
        title={`Hapus User ${user.name}?`}
        message="Akun hotspot ini akan dihapus permanen dari router."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          if (!client) return;
          await client.removeHotspotUser(user['.id']);
          showToast(`User ${user.name} dihapus`, 'success');
          router.back();
        }}
      />

      <VoucherPreviewModal
        visible={printOpen}
        onClose={() => setPrintOpen(false)}
        users={[user]}
        validity={validity}
        price={sellingPrice}
        initialTemplate="thermal"
        initialQr={printQr}
      />
    </ScreenContainer>
  );
}
