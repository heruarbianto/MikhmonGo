import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Edit3, Plus, Save, Trash2, Zap } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  BottomSheetModal,
  ConfirmModal,
  EmptyState,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { CharSetType, QuickPrintPackage, UserMode, UserProfile } from '@/types/mikhmon';
import { formatCurrency, sanitizeComment } from '@/utils/formatters';

export default function QuickPrintManageScreen() {
  const { theme, client, activeSession, showToast, t } = useApp();
  const [packages, setPackages] = useState<QuickPrintPackage[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [servers, setServers] = useState<string[]>(['all']);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<QuickPrintPackage | null>(null);

  const [name, setName] = useState('');
  const [server, setServer] = useState('all');
  const [userMode, setUserMode] = useState<UserMode>('vc');
  const [userLength, setUserLength] = useState('6');
  const [prefix, setPrefix] = useState('');
  const [charSet, setCharSet] = useState<CharSetType>('mix');
  const [profile, setProfile] = useState('');
  const [timeLimit, setTimeLimit] = useState('');
  const [dataLimitMb, setDataLimitMb] = useState('');
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    if (!client) return;
    const [qps, profs, srvs] = await Promise.all([
      client.getQuickPrintPackages(),
      client.getUserProfiles(),
      client.getHotspotServers(),
    ]);
    setPackages(qps);
    setProfiles(profs);
    setServers(['all', ...srvs.map((s) => s.name)]);
    if (profs.length > 0 && !profile) setProfile(profs[0].name);
  }, [client, profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openForm = (pkg?: QuickPrintPackage) => {
    if (pkg) {
      setEditId(pkg['.id']);
      setName(pkg.name);
      setServer(pkg.server || 'all');
      setUserMode(pkg.userMode);
      setUserLength(String(pkg.userLength));
      setPrefix(pkg.prefix);
      setCharSet(pkg.charSet);
      setProfile(pkg.profile);
      setTimeLimit(pkg.timeLimit === '0' ? '' : pkg.timeLimit);
      const mb = Math.round((parseInt(pkg.dataLimit || '0', 10) || 0) / 1048576);
      setDataLimitMb(mb > 0 ? String(mb) : '');
      setComment(pkg.comment);
    } else {
      setEditId(undefined);
      setName('');
      setServer('all');
      setUserMode('vc');
      setUserLength('6');
      setPrefix('');
      setCharSet('mix');
      setProfile(profiles[0]?.name || '');
      setTimeLimit('');
      setDataLimitMb('');
      setComment('');
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!client) return;
    if (!name.trim() || !profile) {
      showToast('Nama paket dan profil wajib diisi', 'warning');
      return;
    }
    const profObj = profiles.find((p) => p.name === profile);
    const dataBytes = dataLimitMb ? String(Math.round(parseFloat(dataLimitMb) * 1048576)) : '0';

    await client.saveQuickPrintPackage({
      id: editId,
      name: name.trim(),
      server,
      userMode,
      userLength: parseInt(userLength, 10) || 6,
      prefix: prefix.trim(),
      charSet,
      profile,
      timeLimit: timeLimit.trim() || '0',
      dataLimit: dataBytes,
      comment: sanitizeComment(comment),
      validity: profObj?.parsed?.validity || '',
      price: profObj?.parsed?.price || 0,
      sellingPrice: profObj?.parsed?.sellingPrice || profObj?.parsed?.price || 0,
      lockUser: profObj?.parsed?.lockUser || 'Disable',
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('Paket Quick Print disimpan', 'success');
    setModalOpen(false);
    loadData();
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('manageQuickPrint')}
        subtitle={`${packages.length} paket tersimpan di router`}
        onBack={() => router.back()}
        right={
          <TouchableOpacity
            onPress={() => openForm()}
            className="px-3.5 py-2 rounded-2xl flex-row items-center gap-1.5"
            style={{ backgroundColor: theme.accent }}
          >
            <Plus size={15} color="#fff" />
            <Text className="text-white text-xs font-bold">{t('add')}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {packages.length === 0 ? (
          <EmptyState
            icon={<Zap size={28} color={theme.accent} />}
            title="Belum ada paket Quick Print"
            action={<ModernButton title="Buat Paket Baru" onPress={() => openForm()} />}
          />
        ) : (
          packages.map((pkg, idx) => (
            <AnimatedCard key={pkg['.id']} index={idx} className="mb-3">
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-2">
                  <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                    {pkg.name}
                  </Text>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    Profil: {pkg.profile} • Mode: {pkg.userMode.toUpperCase()} ({pkg.userLength} char)
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.accent }}>
                    {pkg.validity || '-'} •{' '}
                    {formatCurrency(
                      pkg.sellingPrice || pkg.price,
                      activeSession?.currency || 'Rp'
                    )}
                  </Text>
                </View>
                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={() => openForm(pkg)}
                    className="w-9 h-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.surfaceAlt }}
                  >
                    <Edit3 size={15} color={theme.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDeleteTarget(pkg)}
                    className="w-9 h-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                  >
                    <Trash2 size={15} color={theme.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </AnimatedCard>
          ))
        )}
      </ScrollView>

      <BottomSheetModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Edit Paket Quick Print' : 'Tambah Paket Quick Print'}
      >
        <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
          <ModernInput label="Nama Paket" value={name} onChangeText={setName} placeholder="cth: Paket 2 Jam" />
          <ModernSelect
            label="Profil Hotspot"
            value={profile}
            onChange={setProfile}
            options={profiles.map((p) => ({ label: p.name, value: p.name }))}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <ModernSelect
                label="Server"
                value={server}
                onChange={setServer}
                options={servers.map((s) => ({ label: s, value: s }))}
              />
            </View>
            <View className="flex-1">
              <ModernSelect
                label="Mode"
                value={userMode}
                onChange={(v) => setUserMode(v as UserMode)}
                options={[
                  { label: 'Voucher (VC)', value: 'vc' },
                  { label: 'User & Pass (UP)', value: 'up' },
                ]}
              />
            </View>
          </View>
          <View className="flex-row gap-3">
            <View className="w-24">
              <ModernSelect
                label="Panjang"
                value={userLength}
                onChange={setUserLength}
                options={['4', '5', '6', '7', '8'].map((v) => ({ label: v, value: v }))}
              />
            </View>
            <ModernInput
              label="Prefix"
              value={prefix}
              onChangeText={setPrefix}
              maxLength={4}
              placeholder="2J"
              containerClassName="flex-1"
            />
            <View className="flex-1">
              <ModernSelect
                label="Karakter"
                value={charSet}
                onChange={(v) => setCharSet(v as CharSetType)}
                options={[
                  { label: '5ab2c34d', value: 'mix' },
                  { label: '5AB2C34D', value: 'mix1' },
                  { label: '1234', value: 'num' },
                  { label: 'abcd', value: 'lower' },
                  { label: 'ABCD', value: 'upper' },
                ]}
              />
            </View>
          </View>
          <View className="flex-row gap-3">
            <ModernInput
              label="Time Limit"
              value={timeLimit}
              onChangeText={setTimeLimit}
              placeholder="2h"
              containerClassName="flex-1"
            />
            <ModernInput
              label="Data Limit (MB)"
              value={dataLimitMb}
              onChangeText={setDataLimitMb}
              keyboardType="numeric"
              placeholder="0"
              containerClassName="flex-1"
            />
          </View>
          <ModernInput
            label="Komentar"
            value={comment}
            onChangeText={(v) => setComment(sanitizeComment(v))}
            placeholder="quick2j"
          />
          <ModernButton title={t('save')} icon={<Save size={16} color="#fff" />} onPress={handleSave} />
        </ScrollView>
      </BottomSheetModal>

      <ConfirmModal
        visible={!!deleteTarget}
        title={`Hapus Paket ${deleteTarget?.name}?`}
        message="Script paket Quick Print akan dihapus dari MikroTik."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget && client) {
            await client.removeQuickPrintPackage(deleteTarget['.id']);
            showToast('Paket dihapus', 'success');
            loadData();
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
