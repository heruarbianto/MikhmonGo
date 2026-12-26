import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  Download,
  Lock,
  Printer,
  QrCode,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ConfirmModal,
  EmptyState,
  ModernButton,
  ModernInput,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { VoucherPreviewModal } from '@/components/voucher/VoucherPreviewModal';
import { HotspotUser, UserProfile } from '@/types/mikhmon';
import {
  exportUsersToCsv,
  exportUsersToScript,
  formatBytes,
  formatDTM,
} from '@/utils/formatters';

export default function HotspotUsersScreen() {
  const params = useLocalSearchParams<{ profile?: string; comment?: string }>();
  const { theme, client, showToast, t } = useApp();

  const [users, setUsers] = useState<HotspotUser[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(params.profile || 'all');
  const [selectedComment, setSelectedComment] = useState(params.comment || '');
  const [expiredOnly, setExpiredOnly] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [printModal, setPrintModal] = useState<{
    visible: boolean;
    users: HotspotUser[];
    validity: string;
    price: number;
    template: 'default' | 'thermal' | 'small';
    qr: boolean;
  }>({ visible: false, users: [], validity: '', price: 0, template: 'default', qr: true });

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      const [uList, pList] = await Promise.all([
        client.getHotspotUsers(),
        client.getUserProfiles(),
      ]);
      setUsers(uList);
      setProfiles(pList);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat user', 'error');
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

  // Batch comments with remaining counts (Mikhmon v3.19 feature!)
  const commentBatches = useMemo(() => {
    const counts = new Map<string, { comment: string; profile: string; count: number }>();
    for (const u of users) {
      if (u.comment && (u.comment.startsWith('vc-') || u.comment.startsWith('up-'))) {
        const key = `${u.comment}#${u.profile}`;
        const prev = counts.get(key);
        if (prev) prev.count += 1;
        else counts.set(key, { comment: u.comment, profile: u.profile, count: 1 });
      }
    }
    return Array.from(counts.values());
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (selectedProfile !== 'all' && u.profile !== selectedProfile) return false;
      if (selectedComment && u.comment !== selectedComment) return false;
      if (expiredOnly && u['limit-uptime'] !== '1s') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${u.name} ${u.profile} ${u.comment || ''} ${u['mac-address'] || ''} ${u.server || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, selectedProfile, selectedComment, expiredOnly, search]);

  const getProfilePricing = (profileName: string) => {
    const prof = profiles.find((p) => p.name === profileName);
    return {
      validity: prof?.parsed?.validity || '',
      price: prof?.parsed?.sellingPrice || prof?.parsed?.price || 0,
    };
  };

  const handleToggleDisable = async (u: HotspotUser) => {
    if (!client) return;
    const isDisabled = u.disabled === 'true';
    await client.updateHotspotUser(u['.id'], { disabled: isDisabled ? 'no' : 'yes' });
    Haptics.selectionAsync();
    showToast(`${u.name} ${isDisabled ? 'diaktifkan' : 'dinonaktifkan'}`, 'info');
    loadData();
  };

  const handleExport = async (format: 'csv' | 'script') => {
    const content =
      format === 'csv' ? exportUsersToCsv(filteredUsers) : exportUsersToScript(filteredUsers);
    const filename = `mikhmon-users-${new Date().toISOString().slice(0, 10)}.${
      format === 'csv' ? 'csv' : 'rsc'
    }`;
    try {
      const outFile = new File(Paths.cache, filename);
      outFile.write(content);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(outFile.uri, {
          mimeType: format === 'csv' ? 'text/csv' : 'text/plain',
        });
      } else {
        await Clipboard.setStringAsync(content);
        showToast('Disalin ke clipboard', 'success');
      }
    } catch {
      await Clipboard.setStringAsync(content);
      showToast(`Export ${format.toUpperCase()} disalin ke clipboard`, 'success');
    }
  };

  const handleBulkPrint = (template: 'default' | 'small', qr: boolean) => {
    const targetUsers = selectedComment
      ? filteredUsers.filter((u) => !u.uptime || u.uptime === '0s')
      : filteredUsers;
    if (targetUsers.length === 0) {
      showToast('Tidak ada voucher untuk dicetak (pilih batch comment dulu)', 'warning');
      return;
    }
    const pricing = getProfilePricing(targetUsers[0].profile);
    setPrintModal({
      visible: true,
      users: targetUsers,
      validity: pricing.validity,
      price: pricing.price,
      template,
      qr,
    });
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('hotspotUsers')}
        subtitle={`${filteredUsers.length} / ${users.length} pengguna`}
        onBack={() => router.back()}
        right={
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() => router.push('/hotspot/add-user')}
              className="w-9 h-9 rounded-2xl items-center justify-center"
              style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
            >
              <UserPlus size={16} color={theme.accent} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/hotspot/generate')}
              className="w-9 h-9 rounded-2xl items-center justify-center"
              style={{ backgroundColor: theme.accent }}
            >
              <Sparkles size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        }
      />

      <View className="px-4 pt-3">
        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari username, profil, MAC, komentar..."
          icon={<Search size={16} color={theme.textMuted} />}
          containerClassName="mb-2.5"
        />

        {/* Profile Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-2"
          contentContainerStyle={{ gap: 6 }}
        >
          <TouchableOpacity
            onPress={() => {
              setSelectedProfile('all');
              setExpiredOnly(false);
            }}
            className="px-3 py-1.5 rounded-full"
            style={{
              backgroundColor:
                selectedProfile === 'all' && !expiredOnly ? theme.accent : theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Text
              className="text-xs font-bold"
              style={{ color: selectedProfile === 'all' && !expiredOnly ? '#fff' : theme.textMuted }}
            >
              Semua ({users.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setExpiredOnly((v) => !v)}
            className="px-3 py-1.5 rounded-full"
            style={{
              backgroundColor: expiredOnly ? theme.danger : theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Text
              className="text-xs font-bold"
              style={{ color: expiredOnly ? '#fff' : theme.danger }}
            >
              Expired
            </Text>
          </TouchableOpacity>

          {profiles.map((p) => {
            const active = selectedProfile === p.name;
            return (
              <TouchableOpacity
                key={p['.id']}
                onPress={() => {
                  setSelectedProfile(p.name);
                  setExpiredOnly(false);
                }}
                className="px-3 py-1.5 rounded-full"
                style={{
                  backgroundColor: active ? theme.accent : theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: active ? '#fff' : theme.textMuted }}
                >
                  {p.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Comment Batch Filter Chips */}
        {commentBatches.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-2.5"
            contentContainerStyle={{ gap: 6 }}
          >
            {selectedComment !== '' && (
              <TouchableOpacity
                onPress={() => setSelectedComment('')}
                className="px-2.5 py-1 rounded-xl"
                style={{ backgroundColor: 'rgba(239,68,68,0.16)' }}
              >
                <Text className="text-[11px] font-bold text-red-400">✕ Reset Batch</Text>
              </TouchableOpacity>
            )}
            {commentBatches.map((b) => {
              const active = selectedComment === b.comment;
              return (
                <TouchableOpacity
                  key={`${b.comment}-${b.profile}`}
                  onPress={() => setSelectedComment(active ? '' : b.comment)}
                  className="px-2.5 py-1 rounded-xl"
                  style={{
                    backgroundColor: active ? theme.accentSoft : theme.surfaceAlt,
                    borderWidth: 1,
                    borderColor: active ? theme.accent : theme.border,
                  }}
                >
                  <Text
                    className="text-[11px] font-semibold"
                    style={{ color: active ? theme.accent : theme.textMuted }}
                  >
                    {b.comment} [{b.count}]
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Toolbar: Print, Export, Bulk Delete */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3"
          contentContainerStyle={{ gap: 8 }}
        >
          <ModernButton
            title={t('printDefault')}
            size="sm"
            variant="secondary"
            icon={<Printer size={13} color={theme.accent} />}
            onPress={() => handleBulkPrint('default', false)}
          />
          <ModernButton
            title={t('printQr')}
            size="sm"
            variant="secondary"
            icon={<QrCode size={13} color={theme.accent} />}
            onPress={() => handleBulkPrint('default', true)}
          />
          <ModernButton
            title={t('printSmall')}
            size="sm"
            variant="secondary"
            icon={<Printer size={13} color={theme.accent} />}
            onPress={() => handleBulkPrint('small', false)}
          />
          <ModernButton
            title="CSV"
            size="sm"
            variant="secondary"
            icon={<Download size={13} color={theme.text} />}
            onPress={() => handleExport('csv')}
          />
          <ModernButton
            title="Script"
            size="sm"
            variant="secondary"
            icon={<Download size={13} color={theme.text} />}
            onPress={() => handleExport('script')}
          />
          {selectedComment !== '' && (
            <ModernButton
              title={t('deleteByComment')}
              size="sm"
              variant="danger"
              icon={<Trash2 size={13} color="#fff" />}
              onPress={() =>
                setConfirmAction({
                  title: 'Hapus Batch Voucher?',
                  message: `Semua user dengan komentar "${selectedComment}" akan dihapus.`,
                  onConfirm: async () => {
                    if (!client) return;
                    const n = await client.removeHotspotUsersByComment(selectedComment);
                    setSelectedComment('');
                    showToast(`${n} user dihapus`, 'success');
                    loadData();
                  },
                })
              }
            />
          )}
          {expiredOnly && (
            <ModernButton
              title={t('deleteExpired')}
              size="sm"
              variant="danger"
              icon={<Trash2 size={13} color="#fff" />}
              onPress={() =>
                setConfirmAction({
                  title: 'Hapus Semua User Expired?',
                  message: 'Semua user hotspot dengan status expired (limit-uptime=1s) akan dihapus.',
                  onConfirm: async () => {
                    if (!client) return;
                    const n = await client.removeExpiredHotspotUsers();
                    showToast(`${n} user expired dihapus`, 'success');
                    loadData();
                  },
                })
              }
            />
          )}
        </ScrollView>
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item['.id'] || item.name}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 10 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />
        }
        ListEmptyComponent={
          <EmptyState
            icon={<Users size={28} color={theme.accent} />}
            title="Tidak ada user hotspot"
            subtitle="Coba ubah filter atau buat voucher baru"
          />
        }
        renderItem={({ item, index }) => {
          const isExpired = item['limit-uptime'] === '1s';
          const isDisabled = item.disabled === 'true';
          const isVc = item.name === item.password;
          const pricing = getProfilePricing(item.profile);
          return (
            <AnimatedCard
              index={Math.min(index, 8)}
              onPress={() =>
                router.push({ pathname: '/hotspot/user-detail', params: { id: item['.id'] } })
              }
            >
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                      {item.name}
                    </Text>
                    <Badge label={isVc ? 'VC' : 'UP'} tone={isVc ? 'purple' : 'info'} />
                    {isExpired && <Badge label="EXPIRED" tone="danger" />}
                    {isDisabled && <Badge label="DISABLED" tone="warning" />}
                  </View>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    {item.profile} • Server: {item.server || 'all'}
                  </Text>
                </View>

                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={() =>
                      setPrintModal({
                        visible: true,
                        users: [item],
                        validity: pricing.validity,
                        price: pricing.price,
                        template: 'thermal',
                        qr: true,
                      })
                    }
                    className="w-8 h-8 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.accentSoft }}
                  >
                    <QrCode size={14} color={theme.accent} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleToggleDisable(item)}
                    className="w-8 h-8 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.surfaceAlt }}
                  >
                    {isDisabled ? (
                      <Lock size={14} color={theme.warning} />
                    ) : (
                      <Unlock size={14} color={theme.success} />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      setConfirmAction({
                        title: `Hapus User ${item.name}?`,
                        message: 'User akan dihapus permanen dari router MikroTik.',
                        onConfirm: async () => {
                          if (!client) return;
                          await client.removeHotspotUser(item['.id']);
                          showToast(`User ${item.name} dihapus`, 'success');
                          loadData();
                        },
                      })
                    }
                    className="w-8 h-8 rounded-xl items-center justify-center"
                    style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                  >
                    <Trash2 size={14} color={theme.danger} />
                  </TouchableOpacity>
                </View>
              </View>

              <View
                className="flex-row items-center justify-between px-3 py-2 rounded-2xl"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <Text className="text-[11px]" style={{ color: theme.textMuted }}>
                  Up: <Text style={{ color: theme.text }}>{formatDTM(item.uptime)}</Text>
                </Text>
                <Text className="text-[11px]" style={{ color: theme.textMuted }}>
                  In/Out:{' '}
                  <Text style={{ color: theme.text }}>
                    {formatBytes(item['bytes-in'], 1)} / {formatBytes(item['bytes-out'], 1)}
                  </Text>
                </Text>
              </View>

              {!!item.comment && (
                <Text className="text-[11px] mt-2" style={{ color: theme.textMuted }} numberOfLines={1}>
                  💬 {item.comment}
                  {item['mac-address'] ? ` • ${item['mac-address']}` : ''}
                </Text>
              )}
            </AnimatedCard>
          );
        }}
      />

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

      <VoucherPreviewModal
        visible={printModal.visible}
        onClose={() => setPrintModal((p) => ({ ...p, visible: false }))}
        users={printModal.users}
        validity={printModal.validity}
        price={printModal.price}
        initialTemplate={printModal.template}
        initialQr={printModal.qr}
      />
    </ScreenContainer>
  );
}
