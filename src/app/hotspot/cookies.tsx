import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Cookie, Search, Trash2 } from 'lucide-react-native';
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
import { HotspotCookie } from '@/types/mikhmon';
import { formatDTM } from '@/utils/formatters';

export default function HotspotCookiesScreen() {
  const { theme, client, showToast, t } = useApp();
  const [items, setItems] = useState<HotspotCookie[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<HotspotCookie | null>(null);

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      setItems(await client.getHotspotCookies());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat cookies', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter((c) =>
      `${c.user} ${c['mac-address']} ${c.domain || ''}`.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('cookies')}
        subtitle={`${filtered.length} cookie tersimpan`}
        onBack={() => router.back()}
      />

      <View className="px-4 pt-3">
        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari user atau MAC address..."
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
          <EmptyState icon={<Cookie size={28} color={theme.accent} />} title="Tidak ada cookie aktif" />
        }
        renderItem={({ item, index }) => (
          <AnimatedCard index={Math.min(index, 8)}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-2">
                <View className="flex-row items-center gap-2">
                  <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                    {item.user}
                  </Text>
                  <Badge label={`Exp: ${formatDTM(item['expires-in'])}`} tone="info" />
                </View>
                <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                  MAC: {item['mac-address']} {item.domain ? `• ${item.domain}` : ''}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setDeleteTarget(item)}
                className="w-9 h-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
              >
                <Trash2 size={15} color={theme.danger} />
              </TouchableOpacity>
            </View>
          </AnimatedCard>
        )}
      />

      <ConfirmModal
        visible={!!deleteTarget}
        title={`Hapus Cookie ${deleteTarget?.user}?`}
        message="Perangkat harus login ulang pada koneksi berikutnya."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget && client) {
            await client.removeHotspotCookie(deleteTarget['.id']);
            showToast('Cookie dihapus', 'success');
            loadData();
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
