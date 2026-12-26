import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Clock, Lock, Plus, Save, Search, Trash2, Unlock } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  BottomSheetModal,
  ConfirmModal,
  EmptyState,
  ModernButton,
  ModernInput,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { SystemScheduler } from '@/types/mikhmon';
import { formatInterval } from '@/utils/formatters';

export default function SchedulerScreen() {
  const { theme, client, showToast, t } = useApp();
  const [items, setItems] = useState<SystemScheduler[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SystemScheduler | null>(null);

  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('04:00:00');
  const [interval, setIntervalStr] = useState('1d');
  const [onEvent, setOnEvent] = useState('');
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    if (!client) return;
    try {
      setItems(await client.getSchedulers());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat scheduler', 'error');
    }
  }, [client, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter((s) => `${s.name} ${s.comment || ''}`.toLowerCase().includes(q));
  }, [items, search]);

  const handleAdd = async () => {
    if (!client || !name.trim() || !onEvent.trim()) {
      showToast('Nama & script on-event wajib diisi', 'warning');
      return;
    }
    await client.addScheduler({
      name: name.trim(),
      startTime: startTime.trim() || '00:00:00',
      interval: interval.trim() || '1d',
      onEvent: onEvent.trim(),
      comment: comment.trim() || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('Scheduler ditambahkan', 'success');
    setAddOpen(false);
    setName('');
    setOnEvent('');
    setComment('');
    loadData();
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('scheduler')}
        subtitle={`${filtered.length} tugas terjadwal`}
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
          placeholder="Cari nama scheduler atau komentar..."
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
          <EmptyState icon={<Clock size={28} color={theme.accent} />} title="Tidak ada scheduler" />
        }
        renderItem={({ item, index }) => {
          const disabled = item.disabled === 'true';
          return (
            <AnimatedCard index={Math.min(index, 8)}>
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text className="text-base font-extrabold" style={{ color: theme.text }}>
                      {item.name}
                    </Text>
                    <Badge label={disabled ? 'DISABLED' : 'ACTIVE'} tone={disabled ? 'warning' : 'success'} />
                  </View>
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
                      await client.toggleScheduler(item['.id'], !disabled);
                      Haptics.selectionAsync();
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
                    onPress={() => setDeleteTarget(item)}
                    className="w-9 h-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                  >
                    <Trash2 size={15} color={theme.danger} />
                  </TouchableOpacity>
                </View>
              </View>

              <View
                className="flex-row justify-between px-3 py-2 rounded-2xl"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <Text className="text-[11px]" style={{ color: theme.textMuted }}>
                  Interval: <Text style={{ color: theme.text }}>{formatInterval(item.interval)}</Text>
                </Text>
                <Text className="text-[11px]" style={{ color: theme.textMuted }}>
                  Next: <Text style={{ color: theme.text }}>{item['next-run'] || '-'}</Text>
                </Text>
                <Text className="text-[11px]" style={{ color: theme.textMuted }}>
                  Run: <Text style={{ color: theme.text }}>{item['run-count'] || '0'}x</Text>
                </Text>
              </View>
            </AnimatedCard>
          );
        }}
      />

      <BottomSheetModal visible={addOpen} onClose={() => setAddOpen(false)} title="Tambah System Scheduler">
        <ModernInput label="Nama Scheduler" value={name} onChangeText={setName} placeholder="cth: Auto-Reboot" />
        <View className="flex-row gap-3">
          <ModernInput label="Start Time" value={startTime} onChangeText={setStartTime} placeholder="04:00:00" containerClassName="flex-1" />
          <ModernInput label="Interval" value={interval} onChangeText={setIntervalStr} placeholder="1d / 00:05:00" containerClassName="flex-1" />
        </View>
        <ModernInput
          label="On Event (Script MikroTik)"
          value={onEvent}
          onChangeText={setOnEvent}
          placeholder="/system reboot"
          multiline
          numberOfLines={3}
        />
        <ModernInput label="Komentar" value={comment} onChangeText={setComment} placeholder="Opsional" />
        <ModernButton title={t('save')} icon={<Save size={16} color="#fff" />} onPress={handleAdd} />
      </BottomSheetModal>

      <ConfirmModal
        visible={!!deleteTarget}
        title={`Hapus Scheduler ${deleteTarget?.name}?`}
        message="Jadwal sistem ini akan dihapus dari MikroTik."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget && client) {
            await client.removeScheduler(deleteTarget['.id']);
            showToast('Scheduler dihapus', 'success');
            loadData();
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
