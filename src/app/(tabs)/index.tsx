import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  Activity,
  ChevronDown,
  Clock,
  Cpu,
  HardDrive,
  MemoryStick,
  Plus,
  Router,
  ScrollText,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Wifi,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  BottomSheetModal,
  GradientMetricCard,
  ProgressBar,
  ScreenContainer,
  SectionHeader,
} from '@/components/ui/ModernUI';
import { TrafficChart } from '@/components/charts/TrafficChart';
import {
  HotspotLogEntry,
  NetworkInterface,
  RouterBoardInfo,
  SystemClock,
  SystemResource,
  TrafficPoint,
} from '@/types/mikhmon';
import {
  formatBytes,
  formatCurrency,
  formatDTM,
  getTodayMikrotikDate,
} from '@/utils/formatters';

export default function DashboardScreen() {
  const {
    theme,
    client,
    activeSession,
    sessions,
    setActiveSessionById,
    idleSecondsLeft,
    t,
    showToast,
  } = useApp();

  const [refreshing, setRefreshing] = useState(false);
  const [identity, setIdentity] = useState(activeSession?.hotspotName || 'MikroTik');
  const [clock, setClock] = useState<SystemClock | null>(null);
  const [resource, setResource] = useState<SystemResource | null>(null);
  const [board, setBoard] = useState<RouterBoardInfo | null>(null);
  const [activeCount, setActiveCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [todaySales, setTodaySales] = useState({ count: 0, total: 0 });
  const [monthSales, setMonthSales] = useState({ count: 0, total: 0 });
  const [interfaces, setInterfaces] = useState<NetworkInterface[]>([]);
  const [selectedIface, setSelectedIface] = useState<string>('ether1-WAN');
  const [trafficPoints, setTrafficPoints] = useState<TrafficPoint[]>([]);
  const [logs, setLogs] = useState<HotspotLogEntry[]>([]);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!client || !activeSession) return;
    try {
      const [idName, sysClock, sysRes, rbInfo, activeList, userList, ifaceList, logList] =
        await Promise.all([
          client.getIdentity(),
          client.getSystemClock(),
          client.getSystemResource(),
          client.getRouterBoard(),
          client.getHotspotActive(),
          client.getHotspotUsers(),
          client.getInterfaces(),
          client.getHotspotLogs(),
        ]);

      setIdentity(idName);
      setClock(sysClock);
      setResource(sysRes);
      setBoard(rbInfo);
      setActiveCount(activeList.length);
      setUserCount(userList.length);
      setInterfaces(ifaceList);
      setLogs(logList.slice(0, 6));

      const defaultIface =
        ifaceList[Math.max(0, (activeSession.trafficInterface || 1) - 1)]?.name ||
        ifaceList[0]?.name ||
        'ether1';
      setSelectedIface((prev) =>
        ifaceList.some((i) => i.name === prev) ? prev : defaultIface
      );

      if (activeSession.liveReport) {
        const { idhr, idbl } = getTodayMikrotikDate();
        const monthly = await client.getSellingReports({ idbl });
        const todayRows = monthly.filter((r) => r.date === idhr || r.source === idhr);
        setTodaySales({
          count: todayRows.length,
          total: todayRows.reduce((s, r) => s + r.price, 0),
        });
        setMonthSales({
          count: monthly.length,
          total: monthly.reduce((s, r) => s + r.price, 0),
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat data router', 'error');
    }
  }, [client, activeSession, showToast]);

  useEffect(() => {
    setTrafficPoints([]);
    loadDashboard();
  }, [loadDashboard]);

  // Live traffic polling
  useEffect(() => {
    if (!client || !selectedIface) return;
    let mounted = true;
    const poll = async () => {
      try {
        const pt = await client.monitorTraffic(selectedIface);
        if (mounted) {
          setTrafficPoints((prev) => [...prev.slice(-19), pt]);
        }
      } catch {
        // silent traffic retry
      }
    };
    poll();
    const timer = setInterval(poll, 3000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [client, selectedIface]);

  // Auto reload dashboard resource & hotspot stats
  useEffect(() => {
    if (!activeSession) return;
    const ms = Math.max(10, activeSession.autoReload || 15) * 1000;
    const timer = setInterval(() => {
      loadDashboard();
    }, ms);
    return () => clearInterval(timer);
  }, [activeSession, loadDashboard]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const cpu = parseInt(resource?.['cpu-load'] || '0', 10) || 0;
  const freeMem = parseInt(resource?.['free-memory'] || '0', 10) || 0;
  const totalMem = parseInt(resource?.['total-memory'] || '1', 10) || 1;
  const usedMemPct = Math.round(((totalMem - freeMem) / totalMem) * 100);
  const freeHdd = parseInt(resource?.['free-hdd-space'] || '0', 10) || 0;
  const totalHdd = parseInt(resource?.['total-hdd-space'] || '1', 10) || 1;
  const usedHddPct = Math.round(((totalHdd - freeHdd) / totalHdd) * 100);

  const formatIdle = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <ScreenContainer>
      {/* Top Modern Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-3">
        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync();
            setSwitcherOpen(true);
          }}
          className="flex-row items-center flex-1 mr-3"
        >
          <LinearGradient
            colors={theme.gradient}
            className="w-11 h-11 rounded-2xl items-center justify-center mr-3"
          >
            <Router size={20} color="#fff" />
          </LinearGradient>
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-base font-extrabold" style={{ color: theme.text }} numberOfLines={1}>
                {activeSession?.hotspotName || identity}
              </Text>
              <ChevronDown size={15} color={theme.textMuted} />
            </View>
            <View className="flex-row items-center gap-2 mt-0.5">
              <View className="w-2 h-2 rounded-full bg-emerald-400" />
              <Text className="text-xs" style={{ color: theme.textMuted }} numberOfLines={1}>
                {identity} • {activeSession?.connectionMode === 'demo' ? 'Demo' : activeSession?.ipHost}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View className="flex-row items-center gap-2">
          {idleSecondsLeft !== null && (
            <View
              className="px-2.5 py-1.5 rounded-xl flex-row items-center gap-1"
              style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
            >
              <Clock size={12} color={theme.accent} />
              <Text className="text-[11px] font-bold" style={{ color: theme.textMuted }}>
                {formatIdle(idleSecondsLeft)}
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => router.push('/sessions')}
            className="w-10 h-10 rounded-2xl items-center justify-center"
            style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
          >
            <Plus size={18} color={theme.accent} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.accent}
          />
        }
      >
        {/* Hotspot KPI Grid */}
        <View className="flex-row gap-3 mb-3">
          <GradientMetricCard
            index={0}
            title={t('hotspotActive')}
            value={String(activeCount)}
            subtitle="Online sekarang"
            colors={['#0284C7', '#2563EB']}
            icon={<Wifi size={18} color="#fff" />}
            onPress={() => router.push('/hotspot/active')}
          />
          <GradientMetricCard
            index={1}
            title={t('hotspotUsers')}
            value={String(userCount)}
            subtitle="Total voucher"
            colors={['#059669', '#0D9488']}
            icon={<Users size={18} color="#fff" />}
            onPress={() => router.push('/hotspot/users')}
          />
        </View>

        <View className="flex-row gap-3 mb-4">
          <GradientMetricCard
            index={2}
            title={t('addUser')}
            value="+1 User"
            subtitle="Buat manual"
            colors={['#D97706', '#EA580C']}
            icon={<UserPlus size={18} color="#fff" />}
            onPress={() => router.push('/hotspot/add-user')}
          />
          <GradientMetricCard
            index={3}
            title={t('generateUsers')}
            value="Batch"
            subtitle="Hingga 500 vcr"
            colors={['#7C3AED', '#DB2777']}
            icon={<Sparkles size={18} color="#fff" />}
            onPress={() => router.push('/hotspot/generate')}
          />
        </View>

        {/* Live Income Report */}
        {activeSession?.liveReport && (
          <AnimatedCard
            index={4}
            className="mb-4"
            onPress={() => router.push('/(tabs)/reports')}
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View
                  className="w-8 h-8 rounded-xl items-center justify-center"
                  style={{ backgroundColor: 'rgba(16, 185, 129, 0.16)' }}
                >
                  <TrendingUp size={16} color="#10B981" />
                </View>
                <Text className="text-sm font-bold" style={{ color: theme.text }}>
                  {t('income')} ({t('liveReport')})
                </Text>
              </View>
              <Badge label="Live" tone="success" />
            </View>

            <View className="flex-row gap-3">
              <View
                className="flex-1 p-3 rounded-2xl"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <Text className="text-[11px] font-semibold" style={{ color: theme.textMuted }}>
                  {t('today')} ({todaySales.count} vcr)
                </Text>
                <Text className="text-base font-extrabold mt-1" style={{ color: '#10B981' }}>
                  {formatCurrency(todaySales.total, activeSession.currency)}
                </Text>
              </View>
              <View
                className="flex-1 p-3 rounded-2xl"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <Text className="text-[11px] font-semibold" style={{ color: theme.textMuted }}>
                  {t('thisMonth')} ({monthSales.count} vcr)
                </Text>
                <Text className="text-base font-extrabold mt-1" style={{ color: theme.accent }}>
                  {formatCurrency(monthSales.total, activeSession.currency)}
                </Text>
              </View>
            </View>
          </AnimatedCard>
        )}

        {/* Real-Time Traffic Monitor Card */}
        <AnimatedCard index={5} className="mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <Activity size={16} color={theme.accent} />
              <Text className="text-sm font-bold" style={{ color: theme.text }}>
                {t('trafficMonitor')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/network/traffic')}>
              <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                Full Screen →
              </Text>
            </TouchableOpacity>
          </View>

          {interfaces.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-3"
              contentContainerStyle={{ gap: 6 }}
            >
              {interfaces.map((iface) => {
                const active = iface.name === selectedIface;
                return (
                  <TouchableOpacity
                    key={iface['.id']}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedIface(iface.name);
                      setTrafficPoints([]);
                    }}
                    className="px-3 py-1.5 rounded-full"
                    style={{
                      backgroundColor: active ? theme.accent : theme.surfaceAlt,
                    }}
                  >
                    <Text
                      className="text-[11px] font-bold"
                      style={{ color: active ? '#fff' : theme.textMuted }}
                    >
                      {iface.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <TrafficChart data={trafficPoints} interfaceName={selectedIface} height={165} />
        </AnimatedCard>

        {/* System Resource & RouterBoard Card */}
        <AnimatedCard index={6} className="mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View>
              <Text className="text-sm font-bold" style={{ color: theme.text }}>
                {resource?.['board-name'] || 'MikroTik RouterOS'}
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                {board?.model || '-'} • v{resource?.version || '-'}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                {clock?.date?.toUpperCase()} {clock?.time}
              </Text>
              <Text className="text-[11px] mt-0.5" style={{ color: theme.textMuted }}>
                Up: {formatDTM(resource?.uptime)}
              </Text>
            </View>
          </View>

          <View className="gap-3">
            <View>
              <View className="flex-row justify-between mb-1">
                <View className="flex-row items-center gap-1.5">
                  <Cpu size={13} color={theme.accent} />
                  <Text className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                    {t('cpuLoad')}
                  </Text>
                </View>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>
                  {cpu}%
                </Text>
              </View>
              <ProgressBar
                percent={cpu}
                color={cpu > 80 ? theme.danger : cpu > 50 ? theme.warning : theme.accent}
              />
            </View>

            <View>
              <View className="flex-row justify-between mb-1">
                <View className="flex-row items-center gap-1.5">
                  <MemoryStick size={13} color="#38BDF8" />
                  <Text className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                    {t('freeMemory')}
                  </Text>
                </View>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>
                  {formatBytes(freeMem, 1)} / {formatBytes(totalMem, 0)}
                </Text>
              </View>
              <ProgressBar percent={usedMemPct} color="#38BDF8" />
            </View>

            <View>
              <View className="flex-row justify-between mb-1">
                <View className="flex-row items-center gap-1.5">
                  <HardDrive size={13} color="#10B981" />
                  <Text className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                    {t('freeHdd')}
                  </Text>
                </View>
                <Text className="text-xs font-bold" style={{ color: theme.text }}>
                  {formatBytes(freeHdd, 1)} / {formatBytes(totalHdd, 0)}
                </Text>
              </View>
              <ProgressBar percent={usedHddPct} color="#10B981" />
            </View>
          </View>
        </AnimatedCard>

        {/* Recent Hotspot Logs */}
        <SectionHeader
          title={t('hotspotLog')}
          actionLabel="Lihat semua →"
          onAction={() => router.push('/(tabs)/reports')}
        />
        <AnimatedCard index={7}>
          {logs.length === 0 ? (
            <Text className="text-xs text-center py-4" style={{ color: theme.textMuted }}>
              {t('noData')}
            </Text>
          ) : (
            logs.map((entry, idx) => (
              <View
                key={`${entry.time}-${idx}`}
                className="flex-row items-start py-2.5"
                style={{
                  borderBottomWidth: idx < logs.length - 1 ? 1 : 0,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  className="w-7 h-7 rounded-xl items-center justify-center mr-2.5 mt-0.5"
                  style={{ backgroundColor: theme.surfaceAlt }}
                >
                  <ScrollText size={13} color={theme.accent} />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-bold" style={{ color: theme.text }} numberOfLines={1}>
                      {entry.userOrIp}
                    </Text>
                    <Text className="text-[10px]" style={{ color: theme.textMuted }}>
                      {entry.time}
                    </Text>
                  </View>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {entry.parsedMessage}
                  </Text>
                </View>
              </View>
            ))
          )}
        </AnimatedCard>
      </ScrollView>

      {/* Quick Router Switcher Modal */}
      <BottomSheetModal
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        title="Pilih Router MikroTik"
      >
        <ScrollView style={{ maxHeight: 320 }}>
          {sessions.map((s) => {
            const active = s.id === activeSession?.id;
            return (
              <TouchableOpacity
                key={s.id}
                onPress={async () => {
                  Haptics.selectionAsync();
                  await setActiveSessionById(s.id);
                  setSwitcherOpen(false);
                  showToast(`Beralih ke ${s.hotspotName}`, 'info');
                }}
                className="flex-row items-center justify-between p-3.5 rounded-2xl mb-2"
                style={{
                  backgroundColor: active ? theme.accentSoft : theme.surfaceAlt,
                  borderWidth: 1,
                  borderColor: active ? theme.accent : 'transparent',
                }}
              >
                <View>
                  <Text
                    className="text-sm font-bold"
                    style={{ color: active ? theme.accent : theme.text }}
                  >
                    {s.hotspotName}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {s.sessionName} • {s.connectionMode === 'demo' ? 'Demo' : s.ipHost}
                  </Text>
                </View>
                <Badge label={s.connectionMode === 'demo' ? 'DEMO' : 'LIVE'} tone={active ? 'success' : 'neutral'} />
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            onPress={() => {
              setSwitcherOpen(false);
              router.push('/sessions');
            }}
            className="p-3.5 rounded-2xl items-center mt-1"
            style={{ backgroundColor: theme.accent }}
          >
            <Text className="text-white text-sm font-bold">Kelola Semua Router</Text>
          </TouchableOpacity>
        </ScrollView>
      </BottomSheetModal>
    </ScreenContainer>
  );
}
