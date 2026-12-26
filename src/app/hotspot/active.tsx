import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Power, Search, Wifi } from 'lucide-react-native';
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
import { HotspotActive } from '@/types/mikhmon';
import { formatBytes, formatDTM } from '@/utils/formatters';

export default function HotspotActiveScreen() {
  const { theme, client, activeSession, showToast, t } = useApp();
  const [items, setItems] = useState<HotspotActive[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [serverFilter, setServerFilter] = useState('all');
  const [kickTarget, setKickTarget] = useState<HotspotActive | null>(null);

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      setItems(await client.getHotspotActive());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat sesi aktif', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
    const ms = Math.max(10, activeSession?.autoReload || 15) * 1000;
    const timer = setInterval(loadData, ms);
    return () => clearInterval(timer);
  }, [loadData, activeSession?.autoReload]);

  const servers = useMemo(() => {
    const s = new Set<string>(['all']);
    items.forEach((i) => i.server && s.add(i.server));
    return Array.from(s);
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (serverFilter !== 'all' && item.server !== serverFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.user} ${item.address} ${item['mac-address']} ${item.server} ${item.comment || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, serverFilter, search]);

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('hotspotActive')}
        subtitle={`${filtered.length} online • auto-refresh`}
        onBack={() => router.back()}
      />

      <View className="px-4 pt-3">
        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari user, IP, MAC address..."
          icon={<Search size={16} color={theme.textMuted} />}
          containerClassName="mb-2.5"
        />

        {servers.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-3"
            contentContainerStyle={{ gap: 6 }}
          >
            {servers.map((srv) => {
              const active = serverFilter === srv;
              return (
                <TouchableOpacity
                  key={srv}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setServerFilter(srv);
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
                    {srv === 'all' ? 'Semua Server' : srv}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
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
            icon={<Wifi size={28} color={theme.accent} />}
            title="Tidak ada user online"
            subtitle="Sesi hotspot aktif akan muncul secara real-time di sini"
          />
        }
        renderItem={({ item, index }) => (
          <AnimatedCard
            index={Math.min(index, 8)}
            onPress={() =>
              router.push({ pathname: '/hotspot/user-detail', params: { id: item.user } })
            }
          >
            <View className="flex-row items-start justify-between mb-2">
              <View className="flex-1 mr-2">
                <View className="flex-row items-center gap-2">
                  <View className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                    {item.user}
                  </Text>
                  <Badge label={item.server || 'hotspot'} tone="info" />
                </View>
                <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                  {item.address} • {item['mac-address']}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setKickTarget(item)}
                className="w-9 h-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: 'rgba(239,68,68,0.16)' }}
              >
                <Power size={16} color={theme.danger} />
              </TouchableOpacity>
            </View>

            <View
              className="flex-row items-center justify-between px-3 py-2 rounded-2xl"
              style={{ backgroundColor: theme.surfaceAlt }}
            >
              <View>
                <Text className="text-[10px]" style={{ color: theme.textMuted }}>
                  Uptime / Sisa
                </Text>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>
                  {formatDTM(item.uptime)} / {item['session-time-left'] ? formatDTM(item['session-time-left']) : '∞'}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-[10px]" style={{ color: theme.textMuted }}>
                  Download / Upload
                </Text>
                <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                  ↓{formatBytes(item['bytes-out'], 1)} ↑{formatBytes(item['bytes-in'], 1)}
                </Text>
              </View>
            </View>
            {!!item['login-by'] && (
              <Text className="text-[11px] mt-2" style={{ color: theme.textMuted }}>
                Login via {item['login-by']} {item.comment ? `• ${item.comment}` : ''}
              </Text>
            )}
          </AnimatedCard>
        )}
      />

      <ConfirmModal
        visible={!!kickTarget}
        title={`Putuskan ${kickTarget?.user}?`}
        message={`Koneksi aktif ${kickTarget?.user} (${kickTarget?.address}) akan diputuskan sekarang.`}
        confirmLabel={t('kickUser')}
        onCancel={() => setKickTarget(null)}
        onConfirm={async () => {
          if (kickTarget && client) {
            await client.removeHotspotActive(kickTarget['.id']);
            showToast(`${kickTarget.user} diputuskan`, 'success');
            loadData();
          }
          setKickTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
