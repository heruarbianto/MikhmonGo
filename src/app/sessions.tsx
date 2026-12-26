import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Activity,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Plus,
  Router,
  Trash2,
  Wifi,
} from 'lucide-react-native';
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
import { RouterOSClient } from '@/services/routeros';
import { RouterSession } from '@/types/mikhmon';

export default function SessionsScreen() {
  const { theme, sessions, activeSession, setActiveSessionById, deleteSession, showToast, t } =
    useApp();
  const [testingId, setTestingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RouterSession | null>(null);

  const handleConnect = async (sess: RouterSession) => {
    setTestingId(sess.id);
    try {
      const testClient = new RouterOSClient(sess);
      const ping = await testClient.ping();
      if (ping.ok) {
        await setActiveSessionById(sess.id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(`${t('connected')}: ${sess.hotspotName} (${ping.latencyMs ?? 0}ms)`, 'success');
        router.replace('/(tabs)');
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showToast(`Gagal konek: ${ping.message}`, 'error');
      }
    } finally {
      setTestingId(null);
    }
  };

  const handlePing = async (sess: RouterSession) => {
    setTestingId(sess.id);
    try {
      const res = await new RouterOSClient(sess).ping();
      showToast(
        res.ok
          ? `Ping OK [${res.host}:${res.port}] ${res.latencyMs}ms`
          : `Ping Timeout: ${res.message}`,
        res.ok ? 'success' : 'error'
      );
    } finally {
      setTestingId(null);
    }
  };

  const modeLabel = (mode: RouterSession['connectionMode']) => {
    switch (mode) {
      case 'demo':
        return { label: 'DEMO', tone: 'purple' as const };
      case 'rest-https':
        return { label: 'REST HTTPS', tone: 'success' as const };
      case 'bridge':
        return { label: 'ROS v6 BRIDGE', tone: 'warning' as const };
      default:
        return { label: 'REST HTTP', tone: 'info' as const };
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('sessions')}
        subtitle={`${sessions.length} router tersimpan`}
        onBack={() => router.back()}
        right={
          <TouchableOpacity
            onPress={() => router.push('/session-form')}
            className="px-3.5 py-2 rounded-2xl flex-row items-center gap-1.5"
            style={{ backgroundColor: theme.accent }}
          >
            <Plus size={16} color="#fff" />
            <Text className="text-white text-xs font-bold">{t('add')}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {sessions.length === 0 ? (
          <EmptyState
            icon={<Router size={28} color={theme.accent} />}
            title="Belum ada router"
            subtitle="Tambahkan sesi MikroTik RouterOS v7 (REST API), RouterOS v6 (Bridge), atau mode Demo."
            action={
              <ModernButton
                title={t('addRouter')}
                icon={<Plus size={16} color="#fff" />}
                onPress={() => router.push('/session-form')}
              />
            }
          />
        ) : (
          sessions.map((sess, idx) => {
            const isActive = activeSession?.id === sess.id;
            const badge = modeLabel(sess.connectionMode);
            return (
              <AnimatedCard key={sess.id} index={idx} className="mb-3.5">
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-row items-center flex-1 mr-2">
                    <View
                      className="w-12 h-12 rounded-2xl items-center justify-center mr-3"
                      style={{ backgroundColor: isActive ? theme.accentSoft : theme.surfaceAlt }}
                    >
                      <Wifi size={22} color={isActive ? theme.accent : theme.textMuted} />
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-base font-bold" style={{ color: theme.text }}>
                          {sess.hotspotName}
                        </Text>
                        {isActive && <CheckCircle2 size={15} color={theme.success} />}
                      </View>
                      <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                        {sess.sessionName} • {sess.ipHost}:{sess.port || '80'}
                      </Text>
                    </View>
                  </View>
                  <Badge label={badge.label} tone={badge.tone} />
                </View>

                <View
                  className="flex-row items-center justify-between px-3 py-2 rounded-2xl mb-3"
                  style={{ backgroundColor: theme.surfaceAlt }}
                >
                  <Text className="text-xs" style={{ color: theme.textMuted }}>
                    DNS: <Text style={{ color: theme.text }}>{sess.dnsName}</Text>
                  </Text>
                  <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                    {sess.currency}
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  <ModernButton
                    title={isActive ? 'Buka Dasbor' : t('connect')}
                    size="sm"
                    loading={testingId === sess.id}
                    icon={<ExternalLink size={14} color="#fff" />}
                    onPress={() => handleConnect(sess)}
                    className="flex-1"
                  />
                  <ModernButton
                    title="Ping"
                    size="sm"
                    variant="secondary"
                    icon={<Activity size={14} color={theme.accent} />}
                    onPress={() => handlePing(sess)}
                  />
                  <TouchableOpacity
                    onPress={() =>
                      router.push({ pathname: '/session-form', params: { id: sess.id } })
                    }
                    className="w-9 h-9 rounded-xl items-center justify-center"
                    style={{ backgroundColor: theme.surfaceAlt }}
                  >
                    <Edit3 size={15} color={theme.text} />
                  </TouchableOpacity>
                  {sessions.length > 1 && (
                    <TouchableOpacity
                      onPress={() => setDeleteTarget(sess)}
                      className="w-9 h-9 rounded-xl items-center justify-center"
                      style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                    >
                      <Trash2 size={15} color={theme.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              </AnimatedCard>
            );
          })
        )}
      </ScrollView>

      <ConfirmModal
        visible={!!deleteTarget}
        title="Hapus Sesi Router?"
        message={`Router "${deleteTarget?.hotspotName}" (${deleteTarget?.sessionName}) akan dihapus dari daftar.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteSession(deleteTarget.id);
            showToast('Sesi router dihapus', 'success');
          }
          setDeleteTarget(null);
        }}
      />
    </ScreenContainer>
  );
}
