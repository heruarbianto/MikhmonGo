import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Laptop, Search, ShieldPlus, Trash2 } from 'lucide-react-native';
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
import { HotspotHost } from '@/types/mikhmon';

export default function HotspotHostsScreen() {
  const { theme, client, showToast, t } = useApp();
  const [hosts, setHosts] = useState<HotspotHost[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'authorized' | 'bypassed'>('all');
  const [removeTarget, setRemoveTarget] = useState<HotspotHost | null>(null);
  const [bindTarget, setBindTarget] = useState<HotspotHost | null>(null);
  const [bindType, setBindType] = useState<'bypassed' | 'blocked' | 'regular'>('bypassed');
  const [bindComment, setBindComment] = useState('');

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      setHosts(await client.getHotspotHosts());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat hosts', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return hosts.filter((h) => {
      if (tab === 'authorized' && h.authorized !== 'true') return false;
      if (tab === 'bypassed' && h.bypassed !== 'true') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${h['mac-address']} ${h.address} ${h['to-address']} ${h.server} ${h.comment || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hosts, tab, search]);

  const handleCreateBinding = async () => {
    if (!client || !bindTarget) return;
    try {
      await client.addIpBinding({
        macAddress: bindTarget['mac-address'],
        address: bindTarget.address,
        toAddress: bindTarget['to-address'] || bindTarget.address,
        server: bindTarget.server || 'all',
        type: bindType,
        comment: bindComment.trim() || bindTarget.comment || '',
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`IP Binding (${bindType}) ditambahkan`, 'success');
      setBindTarget(null);
      setBindComment('');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal membuat IP Binding', 'error');
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('hosts')}
        subtitle={`${filtered.length} perangkat terhubung`}
        onBack={() => router.back()}
      />

      <View className="px-4 pt-3">
        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari MAC, IP, server, komentar..."
          icon={<Search size={16} color={theme.textMuted} />}
          containerClassName="mb-2.5"
        />

        <View className="flex-row gap-2 mb-3">
          {(
            [
              { key: 'all', label: `Semua (${hosts.length})` },
              { key: 'authorized', label: 'Authorized (A)' },
              { key: 'bypassed', label: 'Bypassed (P)' },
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
                className="flex-1 py-2 rounded-2xl items-center"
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
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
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
          <EmptyState icon={<Laptop size={28} color={theme.accent} />} title="Tidak ada host" />
        }
        renderItem={({ item, index }) => {
          const flags: string[] = [];
          if (item.authorized === 'true') flags.push('A');
          if (item.bypassed === 'true') flags.push('P');
          if (item.DHCP === 'true') flags.push('H');
          if (item.dynamic === 'true') flags.push('D');

          return (
            <AnimatedCard index={Math.min(index, 8)}>
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-sm font-extrabold" style={{ color: theme.text }}>
                      {item['mac-address']}
                    </Text>
                    {flags.length > 0 && (
                      <Badge
                        label={flags.join(' ')}
                        tone={item.bypassed === 'true' ? 'info' : 'success'}
                      />
                    )}
                  </View>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    IP: {item.address} → {item['to-address']} • {item.server}
                  </Text>
                  {!!item.comment && (
                    <Text className="text-xs mt-0.5" style={{ color: theme.accent }}>
                      {item.comment}
                    </Text>
                  )}
                </View>

                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={() => {
                      setBindTarget(item);
                      setBindComment(item.comment || '');
                      setBindType('bypassed');
                    }}
                    className="w-9 h-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.accentSoft }}
                  >
                    <ShieldPlus size={16} color={theme.accent} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setRemoveTarget(item)}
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

      <BottomSheetModal
        visible={!!bindTarget}
        onClose={() => setBindTarget(null)}
        title={t('makeBinding')}
      >
        <Text className="text-xs mb-3" style={{ color: theme.textMuted }}>
          MAC: {bindTarget?.['mac-address']} • IP: {bindTarget?.address}
        </Text>
        <ModernSelect
          label="Tipe IP Binding"
          value={bindType}
          onChange={(v) => setBindType(v as 'bypassed' | 'blocked' | 'regular')}
          options={[
            { label: 'Bypassed (Tanpa Login)', value: 'bypassed' },
            { label: 'Blocked (Blokir Akses)', value: 'blocked' },
            { label: 'Regular', value: 'regular' },
          ]}
        />
        <ModernInput
          label="Nama / Komentar"
          value={bindComment}
          onChangeText={setBindComment}
          placeholder="Contoh: Printer Kasir / AP Lobby"
        />
        <ModernButton title="Simpan IP Binding" onPress={handleCreateBinding} />
      </BottomSheetModal>

      <ConfirmModal
        visible={!!removeTarget}
        title="Hapus Host?"
        message={`Host ${removeTarget?.['mac-address']} (${removeTarget?.address}) akan dihapus.`}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (removeTarget && client) {
            await client.removeHotspotHost(removeTarget['.id']);
            showToast('Host dihapus', 'success');
            loadData();
          }
          setRemoveTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
