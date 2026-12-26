import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Lock, Plus, Search, Shield, Trash2, Unlock } from 'lucide-react-native';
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
import { IpBinding } from '@/types/mikhmon';

export default function IpBindingsScreen() {
  const { theme, client, showToast, t } = useApp();
  const [items, setItems] = useState<IpBinding[]>([]);
  const [servers, setServers] = useState<string[]>(['all']);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IpBinding | null>(null);

  // Add form state
  const [macAddress, setMacAddress] = useState('');
  const [address, setAddress] = useState('');
  const [toAddress, setToAddress] = useState('');
  const [server, setServer] = useState('all');
  const [type, setType] = useState<'bypassed' | 'blocked' | 'regular'>('bypassed');
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      const [list, srvs] = await Promise.all([
        client.getIpBindings(),
        client.getHotspotServers(),
      ]);
      setItems(list);
      setServers(['all', ...srvs.map((s) => s.name)]);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat IP Bindings', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter((b) =>
      `${b.comment || ''} ${b['mac-address'] || ''} ${b.address || ''} ${b.server || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [items, search]);

  const handleAdd = async () => {
    if (!client) return;
    if (!macAddress.trim() && !address.trim()) {
      showToast('Isi minimal MAC Address atau IP Address', 'warning');
      return;
    }
    try {
      await client.addIpBinding({
        macAddress: macAddress.trim() || undefined,
        address: address.trim() || undefined,
        toAddress: toAddress.trim() || undefined,
        server,
        type,
        comment: comment.trim() || undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('IP Binding berhasil ditambahkan', 'success');
      setAddOpen(false);
      setMacAddress('');
      setAddress('');
      setToAddress('');
      setComment('');
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal menambah IP Binding', 'error');
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('ipBindings')}
        subtitle={`${filtered.length} aturan binding`}
        onBack={() => router.back()}
        right={
          <TouchableOpacity
            onPress={() => setAddOpen(true)}
            className="px-3.5 py-2 rounded-2xl flex-row items-center gap-1.5"
            style={{ backgroundColor: theme.accent }}
          >
            <Plus size={15} color="#fff" />
            <Text className="text-white text-xs font-bold">{t('add')}</Text>
          </TouchableOpacity>
        }
      />

      <View className="px-4 pt-3">
        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari nama, MAC, IP..."
          icon={<Search size={16} color={theme.textMuted} />}
          containerClassName="mb-2.5"
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item['.id']}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 10 }}
        showsVerticalScrollIndicator={false}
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
          <EmptyState
            icon={<Shield size={28} color={theme.accent} />}
            title="Belum ada IP Binding"
            action={<ModernButton title="Tambah IP Binding" onPress={() => setAddOpen(true)} />}
          />
        }
        renderItem={({ item, index }) => {
          const isDisabled = item.disabled === 'true';
          const bType = item.type || (item.bypassed === 'true' ? 'bypassed' : 'regular');
          return (
            <AnimatedCard index={Math.min(index, 8)}>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text className="text-sm font-extrabold" style={{ color: theme.text }}>
                      {item.comment || item['mac-address'] || item.address}
                    </Text>
                    <Badge
                      label={bType.toUpperCase()}
                      tone={
                        bType === 'bypassed'
                          ? 'info'
                          : bType === 'blocked'
                          ? 'danger'
                          : 'neutral'
                      }
                    />
                    {isDisabled && <Badge label="DISABLED" tone="warning" />}
                  </View>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    MAC: {item['mac-address'] || '-'}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    IP: {item.address || '-'} → {item['to-address'] || '-'} • {item.server || 'all'}
                  </Text>
                </View>

                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={async () => {
                      if (!client) return;
                      await client.toggleIpBinding(item['.id'], !isDisabled);
                      Haptics.selectionAsync();
                      loadData();
                    }}
                    className="w-9 h-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.surfaceAlt }}
                  >
                    {isDisabled ? (
                      <Lock size={15} color={theme.warning} />
                    ) : (
                      <Unlock size={15} color={theme.success} />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDeleteTarget(item)}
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

      <BottomSheetModal visible={addOpen} onClose={() => setAddOpen(false)} title="Tambah IP Binding">
        <ModernInput
          label="Nama / Komentar"
          value={comment}
          onChangeText={setComment}
          placeholder="Contoh: Router Kasir / CCTV"
        />
        <ModernInput
          label="MAC Address"
          value={macAddress}
          onChangeText={setMacAddress}
          autoCapitalize="characters"
          placeholder="AA:BB:CC:DD:EE:FF"
        />
        <View className="flex-row gap-3">
          <ModernInput
            label="Address"
            value={address}
            onChangeText={setAddress}
            placeholder="10.5.50.10"
            containerClassName="flex-1"
          />
          <ModernInput
            label="To Address"
            value={toAddress}
            onChangeText={setToAddress}
            placeholder="10.5.50.10"
            containerClassName="flex-1"
          />
        </View>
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
              label="Tipe"
              value={type}
              onChange={(v) => setType(v as 'bypassed' | 'blocked' | 'regular')}
              options={[
                { label: 'Bypassed', value: 'bypassed' },
                { label: 'Blocked', value: 'blocked' },
                { label: 'Regular', value: 'regular' },
              ]}
            />
          </View>
        </View>
        <ModernButton title="Simpan IP Binding" onPress={handleAdd} />
      </BottomSheetModal>

      <ConfirmModal
        visible={!!deleteTarget}
        title="Hapus IP Binding?"
        message={`Aturan binding untuk ${deleteTarget?.comment || deleteTarget?.['mac-address']} akan dihapus.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget && client) {
            await client.removeIpBinding(deleteTarget['.id']);
            showToast('IP Binding dihapus', 'success');
            loadData();
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
