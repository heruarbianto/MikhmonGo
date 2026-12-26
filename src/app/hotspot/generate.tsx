import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Info, Printer, QrCode, Sparkles } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';
import { VoucherPreviewModal } from '@/components/voucher/VoucherPreviewModal';
import { CharSetType, HotspotUser, UserMode, UserProfile } from '@/types/mikhmon';
import {
  formatBytes,
  formatCurrency,
  generateCredentials,
  getTodayMikrotikDate,
  sanitizeComment,
} from '@/utils/formatters';

export default function GenerateUsersScreen() {
  const { genprof } = useLocalSearchParams<{ genprof?: string }>();
  const { theme, client, activeSession, lastGenerate, setLastGenerate, showToast, t } = useApp();

  const [servers, setServers] = useState<string[]>(['all']);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  const [qty, setQty] = useState('10');
  const [server, setServer] = useState('all');
  const [userMode, setUserMode] = useState<UserMode>('vc');
  const [userLength, setUserLength] = useState('6');
  const [prefix, setPrefix] = useState('');
  const [charSet, setCharSet] = useState<CharSetType>('mix');
  const [profile, setProfile] = useState(genprof || '');
  const [timeLimit, setTimeLimit] = useState('');
  const [dataLimit, setDataLimit] = useState('');
  const [dataUnit, setDataUnit] = useState<'1048576' | '1073741824'>('1048576');
  const [comment, setComment] = useState('');
  const [generating, setGenerating] = useState(false);

  const [printState, setPrintState] = useState<{
    visible: boolean;
    users: HotspotUser[];
    validity: string;
    price: number;
    template: 'default' | 'thermal' | 'small';
    qr: boolean;
  }>({ visible: false, users: [], validity: '', price: 0, template: 'default', qr: true });

  useEffect(() => {
    if (!client) return;
    Promise.all([client.getHotspotServers(), client.getUserProfiles()]).then(([srvs, profs]) => {
      setServers(['all', ...srvs.map((s) => s.name)]);
      setProfiles(profs);
      if (!profile && profs.length > 0) setProfile(profs[0].name);
    });
  }, [client]);

  const selectedProf = profiles.find((p) => p.name === profile);

  const charOptions =
    userMode === 'up'
      ? [
          { label: 'Acak abcd', value: 'lower' },
          { label: 'Acak ABCD', value: 'upper' },
          { label: 'Acak aBcD', value: 'upplow' },
          { label: 'Acak 5ab2c34d', value: 'mix' },
          { label: 'Acak 5AB2C34D', value: 'mix1' },
          { label: 'Acak 5aB2c34D', value: 'mix2' },
        ]
      : [
          { label: 'Acak 5ab2c34d', value: 'mix' },
          { label: 'Acak 5AB2C34D', value: 'mix1' },
          { label: 'Acak 5aB2c34D', value: 'mix2' },
          { label: 'Acak abcd2345', value: 'lower' },
          { label: 'Acak ABCD2345', value: 'upper' },
          { label: 'Acak aBcD2345', value: 'upplow' },
          { label: 'Acak 1234 (Angka)', value: 'num' },
        ];

  const handleGenerate = async () => {
    if (!client) return;
    const count = Math.max(1, Math.min(500, parseInt(qty, 10) || 1));
    if (!profile) {
      showToast('Pilih profil terlebih dahulu', 'warning');
      return;
    }

    setGenerating(true);
    try {
      const { mmddyy } = getTodayMikrotikDate();
      const randCode = String(Math.floor(100 + Math.random() * 899));
      const cleanComment = sanitizeComment(comment);
      const batchComment = `${userMode}-${randCode}-${mmddyy}-${cleanComment}`;
      const dataBytes = dataLimit
        ? Math.round((parseFloat(dataLimit) || 0) * parseInt(dataUnit, 10))
        : 0;
      const len = parseInt(userLength, 10) || 6;

      const createdList: HotspotUser[] = [];
      for (let i = 0; i < count; i++) {
        const creds = generateCredentials(userMode, len, charSet, prefix.trim());
        const created = await client.addHotspotUser({
          server,
          name: creds.username,
          password: creds.password,
          profile,
          limitUptime: timeLimit.trim() || '0',
          limitBytesTotal: String(dataBytes),
          comment: batchComment,
        });
        createdList.push(created);
      }

      const validity = selectedProf?.parsed?.validity || '';
      const price = selectedProf?.parsed?.price || 0;
      const sellingPrice = selectedProf?.parsed?.sellingPrice || price;
      const lockUser = selectedProf?.parsed?.lockUser || 'Disable';

      await setLastGenerate({
        comment: batchComment,
        code: randCode,
        date: mmddyy,
        userMode,
        profile,
        validity,
        price,
        sellingPrice,
        timeLimit: timeLimit.trim() || '-',
        dataLimit: dataBytes,
        lockUser,
        qty: count,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`${count} voucher berhasil di-generate!`, 'success');

      setPrintState({
        visible: true,
        users: createdList,
        validity,
        price: sellingPrice || price,
        template: 'default',
        qr: true,
      });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal generate voucher', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handlePrintLast = async (template: 'default' | 'small', qr: boolean) => {
    if (!client || !lastGenerate) return;
    const list = await client.getHotspotUsers({ comment: lastGenerate.comment });
    if (list.length === 0) {
      showToast('Batch voucher terakhir tidak ditemukan di router', 'warning');
      return;
    }
    setPrintState({
      visible: true,
      users: list,
      validity: lastGenerate.validity,
      price: lastGenerate.sellingPrice || lastGenerate.price,
      template,
      qr,
    });
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader
        title={t('generateUsers')}
        subtitle="Batch voucher generator (1–500)"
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
          <AnimatedCard>
            <View className="flex-row gap-3">
              <ModernInput
                label={`${t('qty')} (1–500)`}
                value={qty}
                onChangeText={setQty}
                keyboardType="numeric"
                containerClassName="w-28"
              />
              <View className="flex-1">
                <ModernSelect
                  label={t('server')}
                  value={server}
                  onChange={setServer}
                  options={servers.map((s) => ({ label: s, value: s }))}
                />
              </View>
            </View>

            <ModernSelect
              label={t('userMode')}
              value={userMode}
              onChange={(v) => setUserMode(v as UserMode)}
              options={[
                { label: t('userEqPass'), value: 'vc', subtitle: '1 kode untuk login cepat' },
                { label: t('userPass'), value: 'up', subtitle: 'Username & password terpisah' },
              ]}
            />

            <View className="flex-row gap-3">
              <View className="w-28">
                <ModernSelect
                  label={t('userLength')}
                  value={userLength}
                  onChange={setUserLength}
                  options={['3', '4', '5', '6', '7', '8'].map((l) => ({ label: `${l} char`, value: l }))}
                />
              </View>
              <ModernInput
                label={t('prefix')}
                value={prefix}
                onChangeText={setPrefix}
                maxLength={6}
                autoCapitalize="none"
                placeholder="Opsional (cth: VC)"
                containerClassName="flex-1"
              />
            </View>

            <ModernSelect
              label={t('character')}
              value={charSet}
              onChange={(v) => setCharSet(v as CharSetType)}
              options={charOptions}
            />

            <ModernSelect
              label={t('profile')}
              value={profile}
              onChange={setProfile}
              options={profiles.map((p) => ({
                label: p.name,
                value: p.name,
                subtitle: `${p.parsed?.validity || 'No exp'} • ${formatCurrency(
                  p.parsed?.sellingPrice || p.parsed?.price || 0,
                  activeSession?.currency || 'Rp'
                )}`,
              }))}
            />

            {selectedProf?.parsed && (
              <View
                className="px-3.5 py-2.5 rounded-2xl mb-3.5 flex-row items-center gap-2"
                style={{ backgroundColor: theme.accentSoft }}
              >
                <Info size={15} color={theme.accent} />
                <Text className="text-xs font-semibold flex-1" style={{ color: theme.accent }}>
                  Validity: {selectedProf.parsed.validity || '-'} • Modal:{' '}
                  {formatCurrency(selectedProf.parsed.price, activeSession?.currency || 'Rp')} •
                  Jual:{' '}
                  {formatCurrency(
                    selectedProf.parsed.sellingPrice || selectedProf.parsed.price,
                    activeSession?.currency || 'Rp'
                  )}
                </Text>
              </View>
            )}

            <View className="flex-row gap-3">
              <ModernInput
                label={t('timeLimit')}
                value={timeLimit}
                onChangeText={setTimeLimit}
                autoCapitalize="none"
                placeholder="cth: 2h / 1d"
                containerClassName="flex-1"
              />
              <ModernInput
                label={t('dataLimit')}
                value={dataLimit}
                onChangeText={setDataLimit}
                keyboardType="numeric"
                placeholder="0"
                containerClassName="w-24"
              />
              <View className="w-20">
                <ModernSelect
                  label="Unit"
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
              label={t('comment')}
              value={comment}
              onChangeText={(v) => setComment(sanitizeComment(v))}
              autoCapitalize="none"
              placeholder="cth: warung1"
            />

            <ModernButton
              title={`${t('generateUsers')} (${qty})`}
              size="lg"
              loading={generating}
              icon={<Sparkles size={18} color="#fff" />}
              onPress={handleGenerate}
              className="mt-1"
            />
          </AnimatedCard>

          {/* Last Generate Summary Card */}
          {lastGenerate && (
            <>
              <SectionHeader title={t('lastGenerate')} />
              <AnimatedCard index={2}>
                <View className="flex-row justify-between mb-1.5">
                  <Text className="text-xs" style={{ color: theme.textMuted }}>
                    Batch / Kode
                  </Text>
                  <Text className="text-xs font-bold" style={{ color: theme.text }}>
                    {lastGenerate.comment} ({lastGenerate.qty} vcr)
                  </Text>
                </View>
                <View className="flex-row justify-between mb-1.5">
                  <Text className="text-xs" style={{ color: theme.textMuted }}>
                    Profil & Validity
                  </Text>
                  <Text className="text-xs font-bold" style={{ color: theme.text }}>
                    {lastGenerate.profile} • {lastGenerate.validity || '-'}
                  </Text>
                </View>
                <View className="flex-row justify-between mb-3">
                  <Text className="text-xs" style={{ color: theme.textMuted }}>
                    Harga Jual / Kuota
                  </Text>
                  <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                    {formatCurrency(
                      lastGenerate.sellingPrice || lastGenerate.price,
                      activeSession?.currency || 'Rp'
                    )}{' '}
                    • {lastGenerate.dataLimit > 0 ? formatBytes(lastGenerate.dataLimit, 1) : 'Unlimited'}
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  <ModernButton
                    title={t('printDefault')}
                    size="sm"
                    variant="secondary"
                    icon={<Printer size={13} color={theme.accent} />}
                    onPress={() => handlePrintLast('default', false)}
                    className="flex-1"
                  />
                  <ModernButton
                    title={t('printQr')}
                    size="sm"
                    icon={<QrCode size={13} color="#fff" />}
                    onPress={() => handlePrintLast('default', true)}
                    className="flex-1"
                  />
                  <ModernButton
                    title={t('printSmall')}
                    size="sm"
                    variant="outline"
                    onPress={() => handlePrintLast('small', false)}
                  />
                </View>
              </AnimatedCard>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <VoucherPreviewModal
        visible={printState.visible}
        onClose={() => setPrintState((p) => ({ ...p, visible: false }))}
        users={printState.users}
        validity={printState.validity}
        price={printState.price}
        initialTemplate={printState.template}
        initialQr={printState.qr}
      />
    </ScreenContainer>
  );
}
