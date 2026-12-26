import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Lock, Network, Plus, Power, Save, Trash2, Unlock } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  BottomSheetModal,
  ConfirmModal,
  EmptyState,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { PppActive, PppProfile, PppSecret } from '@/types/mikhmon';
import { formatDTM } from '@/utils/formatters';

export default function PppScreen() {
  const { theme, client, showToast, t } = useApp();
  const [tab, setTab] = useState<'secrets' | 'profiles' | 'active'>('secrets');
  const [refreshing, setRefreshing] = useState(false);

  const [secrets, setSecrets] = useState<PppSecret[]>([]);
  const [profiles, setProfiles] = useState<PppProfile[]>([]);
  const [activeList, setActiveList] = useState<PppActive[]>([]);

  const [secretModal, setSecretModal] = useState(false);
  const [profileModal, setProfileModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Secret form
  const [secName, setSecName] = useState('');
  const [secPass, setSecPass] = useState('');
  const [secService, setSecService] = useState('pppoe');
  const [secProfile, setSecProfile] = useState('default');
  const [secLocal, setSecLocal] = useState('');
  const [secRemote, setSecRemote] = useState('');
  const [secComment, setSecComment] = useState('');

  // Profile form
  const [profName, setProfName] = useState('');
  const [profLocal, setProfLocal] = useState('');
  const [profRemote, setProfRemote] = useState('');
  const [profRate, setProfRate] = useState('');
  const [profDns, setProfDns] = useState('1.1.1.1,8.8.8.8');

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      const [s, p, a] = await Promise.all([
        client.getPppSecrets(),
        client.getPppProfiles(),
        client.getPppActive(),
      ]);
      setSecrets(s);
      setProfiles(p);
      setActiveList(a);
      if (p.length > 0 && secProfile === 'default') setSecProfile(p[0].name);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat PPP', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveSecret = async () => {
    if (!client || !secName.trim() || !secPass.trim()) {
      showToast('Username & password PPP wajib diisi', 'warning');
      return;
    }
    await client.savePppSecret({
      name: secName.trim(),
      password: secPass.trim(),
      service: secService,
      profile: secProfile,
      localAddress: secLocal.trim() || undefined,
      remoteAddress: secRemote.trim() || undefined,
      comment: secComment.trim() || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('PPP Secret ditambahkan', 'success');
    setSecretModal(false);
    setSecName('');
    setSecPass('');
    setSecComment('');
    loadData();
  };

  const handleSaveProfile = async () => {
    if (!client || !profName.trim()) {
      showToast('Nama PPP Profile wajib diisi', 'warning');
      return;
    }
    await client.savePppProfile({
      name: profName.trim(),
      localAddress: profLocal.trim() || undefined,
      remoteAddress: profRemote.trim() || undefined,
      rateLimit: profRate.trim() || undefined,
      dnsServer: profDns.trim() || undefined,
      onlyOne: 'yes',
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('PPP Profile ditambahkan', 'success');
    setProfileModal(false);
    setProfName('');
    setProfRate('');
    loadData();
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('ppp')}
        subtitle={`${secrets.length} secrets • ${activeList.length} aktif`}
        onBack={() => router.back()}
        right={
          tab !== 'active' && (
            <TouchableOpacity
              onPress={() => (tab === 'secrets' ? setSecretModal(true) : setProfileModal(true))}
              className="px-3.5 py-2 rounded-2xl flex-row items-center gap-1.5"
              style={{ backgroundColor: theme.accent }}
            >
              <Plus size={15} color="#fff" />
              <Text className="text-white text-xs font-bold">{t('add')}</Text>
            </TouchableOpacity>
          )
        }
      />

      <View className="px-4 pt-3 pb-2">
        <View
          className="flex-row p-1 rounded-2xl"
          style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
        >
          {(
            [
              { key: 'secrets', label: `Secrets (${secrets.length})` },
              { key: 'profiles', label: `Profiles (${profiles.length})` },
              { key: 'active', label: `Active (${activeList.length})` },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  Haptics.selectionAsync();
                  setTab(item.key);
                }}
                className="flex-1 py-2 rounded-xl items-center"
                style={{ backgroundColor: active ? theme.accent : 'transparent' }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: active ? '#fff' : theme.textMuted }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {tab === 'secrets' && (
        <FlatList
          data={secrets}
          keyExtractor={(item) => item['.id']}
          contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await loadData();
                setRefreshing(false);
              }}
              tintColor={theme.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState icon={<Network size={28} color={theme.accent} />} title="Belum ada PPP Secret" />
          }
          renderItem={({ item, index }) => {
            const disabled = item.disabled === 'true';
            return (
              <AnimatedCard index={index}>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 mr-2">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                        {item.name}
                      </Text>
                      <Badge label={item.service.toUpperCase()} tone="info" />
                      {disabled && <Badge label="DISABLED" tone="warning" />}
                    </View>
                    <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                      Profil: {item.profile} • Remote: {item['remote-address'] || 'Pool'}
                    </Text>
                    {!!item.comment && (
                      <Text className="text-xs mt-0.5" style={{ color: theme.accent }}>
                        {item.comment}
                      </Text>
                    )}
                  </View>
                  <View className="flex-row gap-1.5">
                    <TouchableOpacity
                      onPress={async () => {
                        if (!client) return;
                        await client.togglePppSecret(item['.id'], !disabled);
                        loadData();
                      }}
                      className="w-9 h-9 rounded-xl items-center justify-center"
                      style={{ backgroundColor: theme.surfaceAlt }}
                    >
                      {disabled ? (
                        <Lock size={15} color={theme.warning} />
                      ) : (
                        <Unlock size={15} color={theme.success} />
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        setConfirmAction({
                          title: `Hapus Secret ${item.name}?`,
                          message: 'Akun PPPoE ini akan dihapus dari router.',
                          onConfirm: async () => {
                            if (!client) return;
                            await client.removePppSecret(item['.id']);
                            showToast('PPP Secret dihapus', 'success');
                            loadData();
                          },
                        })
                      }
                      className="w-9 h-9 rounded-xl items-center justify-center"
                      style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                    >
                      <Trash2 size={15} color={theme.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              </AnimatedCard>
            );
          }}
        />
      )}

      {tab === 'profiles' && (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item['.id']}
          contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}
          renderItem={({ item, index }) => (
            <AnimatedCard index={index}>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-2">
                  <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                    {item.name}
                  </Text>
                  <Text className="text-xs mt-1" style={{ color: theme.accent }}>
                    Rate Limit: {item['rate-limit'] || 'Unlimited'}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    Local: {item['local-address'] || '-'} • Remote: {item['remote-address'] || '-'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    setConfirmAction({
                      title: `Hapus Profile ${item.name}?`,
                      message: 'PPP Profile akan dihapus dari router.',
                      onConfirm: async () => {
                        if (!client) return;
                        await client.removePppProfile(item['.id']);
                        showToast('PPP Profile dihapus', 'success');
                        loadData();
                      },
                    })
                  }
                  className="w-9 h-9 rounded-xl items-center justify-center"
                  style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                >
                  <Trash2 size={15} color={theme.danger} />
                </TouchableOpacity>
              </View>
            </AnimatedCard>
          )}
        />
      )}

      {tab === 'active' && (
        <FlatList
          data={activeList}
          keyExtractor={(item) => item['.id']}
          contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}
          ListEmptyComponent={
            <EmptyState icon={<Network size={28} color={theme.accent} />} title="Tidak ada sesi PPP aktif" />
          }
          renderItem={({ item, index }) => (
            <AnimatedCard index={index}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2">
                    <View className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                      {item.name}
                    </Text>
                    <Badge label={item.service} tone="success" />
                  </View>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    IP: {item.address} • Caller: {item['caller-id']}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.accent }}>
                    Uptime: {formatDTM(item.uptime)}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    setConfirmAction({
                      title: `Putuskan ${item.name}?`,
                      message: 'Sesi PPP aktif akan diputuskan.',
                      onConfirm: async () => {
                        if (!client) return;
                        await client.removePppActive(item['.id']);
                        showToast('Koneksi PPP diputuskan', 'success');
                        loadData();
                      },
                    })
                  }
                  className="w-9 h-9 rounded-xl items-center justify-center"
                  style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                >
                  <Power size={15} color={theme.danger} />
                </TouchableOpacity>
              </View>
            </AnimatedCard>
          )}
        />
      )}

      {/* Add PPP Secret Modal */}
      <BottomSheetModal visible={secretModal} onClose={() => setSecretModal(false)} title="Tambah PPP Secret">
        <ScrollView style={{ maxHeight: 420 }}>
          <ModernInput label="Username" value={secName} onChangeText={setSecName} autoCapitalize="none" />
          <ModernInput label="Password" value={secPass} onChangeText={setSecPass} isPassword autoCapitalize="none" />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <ModernSelect
                label="Service"
                value={secService}
                onChange={setSecService}
                options={[
                  { label: 'pppoe', value: 'pppoe' },
                  { label: 'any', value: 'any' },
                  { label: 'l2tp', value: 'l2tp' },
                  { label: 'pptp', value: 'pptp' },
                  { label: 'sstp', value: 'sstp' },
                ]}
              />
            </View>
            <View className="flex-1">
              <ModernSelect
                label="Profile"
                value={secProfile}
                onChange={setSecProfile}
                options={profiles.map((p) => ({ label: p.name, value: p.name }))}
              />
            </View>
          </View>
          <View className="flex-row gap-3">
            <ModernInput label="Local IP" value={secLocal} onChangeText={setSecLocal} placeholder="172.16.10.1" containerClassName="flex-1" />
            <ModernInput label="Remote IP" value={secRemote} onChangeText={setSecRemote} placeholder="172.16.10.20" containerClassName="flex-1" />
          </View>
          <ModernInput label="Komentar" value={secComment} onChangeText={setSecComment} placeholder="Alamat pelanggan" />
          <ModernButton title={t('save')} icon={<Save size={16} color="#fff" />} onPress={handleSaveSecret} />
        </ScrollView>
      </BottomSheetModal>

      {/* Add PPP Profile Modal */}
      <BottomSheetModal visible={profileModal} onClose={() => setProfileModal(false)} title="Tambah PPP Profile">
        <ModernInput label="Nama Profil" value={profName} onChangeText={setProfName} placeholder="cth: Home-30Mbps" />
        <ModernInput label="Rate Limit [up/down]" value={profRate} onChangeText={setProfRate} placeholder="cth: 15M/30M" />
        <View className="flex-row gap-3">
          <ModernInput label="Local Address" value={profLocal} onChangeText={setProfLocal} placeholder="172.16.10.1" containerClassName="flex-1" />
          <ModernInput label="Remote Pool/IP" value={profRemote} onChangeText={setProfRemote} placeholder="pppoe-pool" containerClassName="flex-1" />
        </View>
        <ModernInput label="DNS Server" value={profDns} onChangeText={setProfDns} placeholder="1.1.1.1,8.8.8.8" />
        <ModernButton title={t('save')} icon={<Save size={16} color="#fff" />} onPress={handleSaveProfile} />
      </BottomSheetModal>

      <ConfirmModal
        visible={!!confirmAction}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          const fn = confirmAction?.onConfirm;
          setConfirmAction(null);
          if (fn) await fn();
        }}
      />
    </ScreenContainer>
  );
}
