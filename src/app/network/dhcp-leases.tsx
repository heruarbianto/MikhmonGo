import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Pin, Search, Server, Trash2 } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ConfirmModal,
  EmptyState,
  ModernInput,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { DhcpLease } from '@/types/mikhmon';

export default function DhcpLeasesScreen() {
  const { theme, client, showToast, t } = useApp();
  const [leases, setLeases] = useState<DhcpLease[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DhcpLease | null>(null);

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      setLeases(await client.getDhcpLeases());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat DHCP Leases', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    if (!search.trim()) return leases;
    const q = search.toLowerCase();
    return leases.filter((l) =>
      `${l.address} ${l['mac-address']} ${l['host-name'] || ''} ${l.server || ''} ${l.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [leases, search]);

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('dhcpLeases')}
        subtitle={`${filtered.length} perangkat terdaftar`}
        onBack={() => router.back()}
      />

      <View className="px-4 pt-3">
        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari IP, MAC, hostname, server..."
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
          <EmptyState icon={<Server size={28} color={theme.accent} />} title="Belum ada DHCP Lease" />
        }
        renderItem={({ item, index }) => {
          const isDynamic = item.dynamic === 'true';
          return (
            <AnimatedCard index={Math.min(index, 8)}>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                      {item['host-name'] || item.address}
                    </Text>
                    <Badge label={isDynamic ? 'DYNAMIC' : 'STATIC'} tone={isDynamic ? 'info' : 'purple'} />
                    <Badge label={item.status || 'bound'} tone={item.status === 'bound' ? 'success' : 'neutral'} />
                  </View>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    IP: {item.address} • MAC: {item['mac-address']}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    Server: {item.server || '-'}
                  </Text>
                </View>

                <View className="flex-row gap-1.5">
                  {isDynamic && (
                    <TouchableOpacity
                      onPress={async () => {
                        if (!client) return;
                        await client.makeDhcpLeaseStatic(item['.id']);
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        showToast(`${item.address} dijadikan Static`, 'success');
                        loadData();
                      }}
                      className="w-9 h-9 rounded-xl items-center justify-center"
                      style={{ backgroundColor: theme.accentSoft }}
                    >
                      <Pin size={15} color={theme.accent} />
                    </TouchableOpacity>
                  )}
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

      <ConfirmModal
        visible={!!deleteTarget}
        title="Hapus DHCP Lease?"
        message={`Lease ${deleteTarget?.address} (${deleteTarget?.['host-name'] || deleteTarget?.['mac-address']}) akan dihapus.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget && client) {
            await client.removeDhcpLease(deleteTarget['.id']);
            showToast('DHCP Lease dihapus', 'success');
            loadData();
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
