import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Edit3, Layers, Plus, Trash2, Users } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ConfirmModal,
  EmptyState,
  ModernButton,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { UserProfile } from '@/types/mikhmon';
import { formatCurrency } from '@/utils/formatters';

const EXP_LABELS: Record<string, string> = {
  '0': 'None',
  rem: 'Remove',
  ntf: 'Notice',
  remc: 'Remove & Record',
  ntfc: 'Notice & Record',
};

export default function UserProfilesScreen() {
  const { theme, client, activeSession, showToast, t } = useApp();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

  const loadProfiles = useCallback(async () => {
    if (!client) return;
    try {
      setProfiles(await client.getUserProfiles());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat profil', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProfiles();
    setRefreshing(false);
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('userProfiles')}
        subtitle={`${profiles.length} profil aktif`}
        onBack={() => router.back()}
        right={
          <TouchableOpacity
            onPress={() => router.push('/hotspot/profile-form')}
            className="px-3.5 py-2 rounded-2xl flex-row items-center gap-1.5"
            style={{ backgroundColor: theme.accent }}
          >
            <Plus size={15} color="#fff" />
            <Text className="text-white text-xs font-bold">{t('add')}</Text>
          </TouchableOpacity>
        }
      />

      <FlatList
        data={profiles}
        keyExtractor={(item) => item['.id'] || item.name}
        contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />
        }
        ListEmptyComponent={
          <EmptyState
            icon={<Layers size={28} color={theme.accent} />}
            title="Belum ada profil pengguna"
            action={
              <ModernButton
                title={t('addProfile')}
                onPress={() => router.push('/hotspot/profile-form')}
              />
            }
          />
        }
        renderItem={({ item, index }) => {
          const p = item.parsed;
          return (
            <AnimatedCard
              index={index}
              onPress={() =>
                router.push({ pathname: '/hotspot/profile-form', params: { id: item['.id'] } })
              }
            >
              <View className="flex-row items-start justify-between mb-2.5">
                <View className="flex-row items-center flex-1 mr-2">
                  {/* Monitor Profile Indicator (Green = active scheduler, Orange = inactive) */}
                  <View
                    className="w-3 h-3 rounded-full mr-2.5"
                    style={{
                      backgroundColor: item.monitorActive ? '#10B981' : '#F59E0B',
                    }}
                  />
                  <View className="flex-1">
                    <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                      {item.name}
                    </Text>
                    <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                      Rate: {item['rate-limit'] || 'Unlimited'} • Shared: {item['shared-users'] || '1'}
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={() =>
                      router.push({ pathname: '/hotspot/users', params: { profile: item.name } })
                    }
                    className="w-8 h-8 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.accentSoft }}
                  >
                    <Users size={14} color={theme.accent} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      router.push({ pathname: '/hotspot/profile-form', params: { id: item['.id'] } })
                    }
                    className="w-8 h-8 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.surfaceAlt }}
                  >
                    <Edit3 size={14} color={theme.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDeleteTarget(item)}
                    className="w-8 h-8 rounded-xl items-center justify-center"
                    style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                  >
                    <Trash2 size={14} color={theme.danger} />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-1.5 mb-2.5">
                <Badge
                  label={EXP_LABELS[p?.expiredMode || '0'] || 'None'}
                  tone={p?.expiredMode && p.expiredMode !== '0' ? 'info' : 'neutral'}
                />
                {!!p?.validity && <Badge label={`Validity ${p.validity}`} tone="purple" />}
                <Badge
                  label={`Lock: ${p?.lockUser || 'Disable'}`}
                  tone={p?.lockUser === 'Enable' ? 'success' : 'neutral'}
                />
              </View>

              <View
                className="flex-row items-center justify-between px-3 py-2 rounded-2xl"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <Text className="text-xs" style={{ color: theme.textMuted }}>
                  Modal:{' '}
                  <Text className="font-bold" style={{ color: theme.text }}>
                    {formatCurrency(p?.price || 0, activeSession?.currency || 'Rp')}
                  </Text>
                </Text>
                <Text className="text-xs" style={{ color: theme.textMuted }}>
                  Jual:{' '}
                  <Text className="font-bold" style={{ color: '#10B981' }}>
                    {formatCurrency(
                      p?.sellingPrice || p?.price || 0,
                      activeSession?.currency || 'Rp'
                    )}
                  </Text>
                </Text>
              </View>
            </AnimatedCard>
          );
        }}
      />

      <ConfirmModal
        visible={!!deleteTarget}
        title={`Hapus Profil ${deleteTarget?.name}?`}
        message="Profil dan scheduler monitor expired miliknya akan dihapus dari router."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget && client) {
            await client.removeUserProfile(deleteTarget['.id'], deleteTarget.name);
            showToast(`Profil ${deleteTarget.name} dihapus`, 'success');
            loadProfiles();
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
