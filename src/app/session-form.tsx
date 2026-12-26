import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Activity, Check, Save } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';
import { ConnectionMode, RouterSession } from '@/types/mikhmon';
import { RouterOSClient } from '@/services/routeros';

export default function SessionFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { theme, sessions, saveSession, setActiveSessionById, showToast, t } = useApp();
  const existing = sessions.find((s) => s.id === id);

  const [sessionName, setSessionName] = useState(existing?.sessionName || '');
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(
    existing?.connectionMode || 'rest-http'
  );
  const [ipHost, setIpHost] = useState(existing?.ipHost || '192.168.88.1');
  const [port, setPort] = useState(existing?.port || '80');
  const [bridgeUrl, setBridgeUrl] = useState(existing?.bridgeUrl || 'http://192.168.88.10:8788');
  const [username, setUsername] = useState(existing?.username || 'admin');
  const [password, setPassword] = useState(existing?.password || '');
  const [hotspotName, setHotspotName] = useState(existing?.hotspotName || 'My Hotspot');
  const [dnsName, setDnsName] = useState(existing?.dnsName || 'hotspot.local');
  const [currency, setCurrency] = useState(existing?.currency || 'Rp');
  const [autoReload, setAutoReload] = useState(String(existing?.autoReload || 15));
  const [idleTimeout, setIdleTimeout] = useState(existing?.idleTimeout || '30');
  const [trafficInterface, setTrafficInterface] = useState(
    String(existing?.trafficInterface || 1)
  );
  const [liveReport, setLiveReport] = useState(existing?.liveReport ?? true);
  const [pinging, setPinging] = useState(false);

  const buildDraft = (): RouterSession => ({
    id: existing?.id || `router-${Date.now()}`,
    sessionName: (sessionName.trim() || `router-${Date.now()}`).replace(/\s+/g, '-'),
    connectionMode,
    ipHost: ipHost.trim(),
    port: port.trim(),
    bridgeUrl: bridgeUrl.trim(),
    username: username.trim(),
    password,
    hotspotName: hotspotName.trim() || 'MIKHMON Hotspot',
    dnsName: dnsName.trim() || 'hotspot.local',
    currency: currency.trim() || 'Rp',
    autoReload: Math.max(10, parseInt(autoReload, 10) || 15),
    idleTimeout,
    trafficInterface: Math.max(1, parseInt(trafficInterface, 10) || 1),
    liveReport,
    logoUri: existing?.logoUri,
  });

  const handlePing = async () => {
    setPinging(true);
    try {
      const res = await new RouterOSClient(buildDraft()).ping();
      showToast(
        res.ok
          ? `Ping OK [${res.host}:${res.port}] • ${res.latencyMs}ms`
          : `Gagal: ${res.message}`,
        res.ok ? 'success' : 'error'
      );
    } finally {
      setPinging(false);
    }
  };

  const handleSave = async (connectAfter = false) => {
    if (!sessionName.trim()) {
      showToast('Nama sesi tidak boleh kosong', 'warning');
      return;
    }
    if (['mikhmon', 'MIKHMON', 'Mikhmon'].includes(sessionName.trim())) {
      showToast('Tidak dapat menggunakan "mikhmon" sebagai nama sesi', 'warning');
      return;
    }
    const draft = buildDraft();
    await saveSession(draft);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (connectAfter) {
      await setActiveSessionById(draft.id);
      showToast(`Terhubung ke ${draft.hotspotName}`, 'success');
      router.replace('/(tabs)');
    } else {
      showToast('Pengaturan router disimpan', 'success');
      router.back();
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader
        title={existing ? t('sessionSettings') : t('addRouter')}
        subtitle={existing?.sessionName || 'MikroTik RouterOS'}
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-4"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <SectionHeader title="Koneksi MikroTik" />
          <AnimatedCard>
            <ModernInput
              label={t('sessionName')}
              value={sessionName}
              onChangeText={(v) => setSessionName(v.replace(/[ _!@#$%^&*()+=;|?,~]/g, '-'))}
              placeholder="Contoh: Hotspot-Utama"
              autoCapitalize="none"
            />

            <ModernSelect
              label="Mode Koneksi"
              value={connectionMode}
              onChange={(val) => {
                const mode = val as ConnectionMode;
                setConnectionMode(mode);
                if (mode === 'rest-http') setPort('80');
                if (mode === 'rest-https') setPort('443');
                if (mode === 'bridge') setPort('8728');
              }}
              options={[
                {
                  label: 'RouterOS v7+ REST API (HTTP)',
                  value: 'rest-http',
                  subtitle: 'Langsung dari HP • Aktifkan IP > Services > www (port 80)',
                },
                {
                  label: 'RouterOS v7+ REST API (HTTPS)',
                  value: 'rest-https',
                  subtitle: 'Terenkripsi TLS • Aktifkan IP > Services > www-ssl (port 443)',
                },
                {
                  label: 'RouterOS v6 Binary API (via Bridge)',
                  value: 'bridge',
                  subtitle: 'Gunakan bridge/server.js untuk port API 8728/8729',
                },
                {
                  label: 'Mode Demo (Simulasi Offline)',
                  value: 'demo',
                  subtitle: 'Uji semua fitur tanpa perangkat MikroTik fisik',
                },
              ]}
            />

            {connectionMode !== 'demo' && (
              <>
                <View className="flex-row gap-3">
                  <ModernInput
                    label="IP / Host MikroTik"
                    value={ipHost}
                    onChangeText={setIpHost}
                    placeholder="192.168.88.1"
                    autoCapitalize="none"
                    containerClassName="flex-1"
                  />
                  <ModernInput
                    label="Port"
                    value={port}
                    onChangeText={setPort}
                    keyboardType="numeric"
                    placeholder="80"
                    containerClassName="w-24"
                  />
                </View>

                {connectionMode === 'bridge' && (
                  <ModernInput
                    label="URL Bridge Server (RouterOS v6)"
                    value={bridgeUrl}
                    onChangeText={setBridgeUrl}
                    placeholder="http://192.168.88.10:8788"
                    autoCapitalize="none"
                    helper="Jalankan `node bridge/server.js` di PC/STB satu jaringan"
                  />
                )}

                <ModernInput
                  label="Username MikroTik"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  placeholder="admin"
                />

                <ModernInput
                  label="Password MikroTik"
                  value={password}
                  onChangeText={setPassword}
                  isPassword
                  placeholder="Password API RouterOS"
                />
              </>
            )}

            <ModernButton
              title={t('pingTest')}
              variant="secondary"
              loading={pinging}
              icon={<Activity size={16} color={theme.accent} />}
              onPress={handlePing}
            />
          </AnimatedCard>

          <SectionHeader title="Data Hotspot & Mikhmon" />
          <AnimatedCard index={1}>
            <ModernInput
              label={t('hotspotName')}
              value={hotspotName}
              onChangeText={setHotspotName}
              placeholder="MIKHMON WiFi"
            />
            <ModernInput
              label={t('dnsName')}
              value={dnsName}
              onChangeText={setDnsName}
              autoCapitalize="none"
              placeholder="hotspot.wifi.id"
              helper="Sesuai IP > Hotspot > Server Profiles > DNS Name"
            />
            <View className="flex-row gap-3">
              <ModernInput
                label={t('currency')}
                value={currency}
                onChangeText={setCurrency}
                placeholder="Rp"
                containerClassName="flex-1"
              />
              <ModernInput
                label={t('autoReload')}
                value={autoReload}
                onChangeText={setAutoReload}
                keyboardType="numeric"
                placeholder="15"
                containerClassName="flex-1"
              />
            </View>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <ModernSelect
                  label={t('idleTimeout')}
                  value={idleTimeout}
                  onChange={setIdleTimeout}
                  options={[
                    { label: '5 Menit', value: '5' },
                    { label: '10 Menit', value: '10' },
                    { label: '30 Menit', value: '30' },
                    { label: '60 Menit', value: '60' },
                    { label: 'Nonaktif', value: 'disable' },
                  ]}
                />
              </View>
              <ModernInput
                label={t('trafficInterface')}
                value={trafficInterface}
                onChangeText={setTrafficInterface}
                keyboardType="numeric"
                placeholder="1"
                containerClassName="flex-1"
              />
            </View>

            <View
              className="flex-row items-center justify-between px-3.5 py-3 rounded-2xl"
              style={{ backgroundColor: theme.surfaceAlt }}
            >
              <View className="flex-1 mr-3">
                <Text className="text-sm font-semibold" style={{ color: theme.text }}>
                  {t('liveReport')}
                </Text>
                <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                  Tampilkan pendapatan hari ini & bulan ini di dasbor
                </Text>
              </View>
              <Switch
                value={liveReport}
                onValueChange={setLiveReport}
                trackColor={{ false: '#334155', true: theme.accent }}
                thumbColor="#ffffff"
              />
            </View>
          </AnimatedCard>

          <View className="flex-row gap-3 mt-5">
            <ModernButton
              title={t('save')}
              variant="secondary"
              icon={<Save size={16} color={theme.text} />}
              onPress={() => handleSave(false)}
              className="flex-1"
            />
            <ModernButton
              title="Simpan & Hubungkan"
              icon={<Check size={16} color="#fff" />}
              onPress={() => handleSave(true)}
              className="flex-1"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
