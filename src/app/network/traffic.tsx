import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowDownLeft, ArrowUpRight, Pause, Play, RotateCcw } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  GradientMetricCard,
  ModernButton,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { TrafficChart } from '@/components/charts/TrafficChart';
import { NetworkInterface, TrafficPoint } from '@/types/mikhmon';
import { formatBits } from '@/utils/formatters';

export default function TrafficMonitorScreen() {
  const { theme, client, activeSession, t } = useApp();
  const [interfaces, setInterfaces] = useState<NetworkInterface[]>([]);
  const [selected, setSelected] = useState('');
  const [points, setPoints] = useState<TrafficPoint[]>([]);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!client) return;
    client.getInterfaces().then((list) => {
      setInterfaces(list);
      const def =
        list[Math.max(0, (activeSession?.trafficInterface || 1) - 1)]?.name ||
        list[0]?.name ||
        '';
      setSelected(def);
    });
  }, [client, activeSession?.trafficInterface]);

  useEffect(() => {
    if (!client || !selected || paused) return;
    let mounted = true;
    const poll = async () => {
      try {
        const pt = await client.monitorTraffic(selected);
        if (mounted) setPoints((prev) => [...prev.slice(-29), pt]);
      } catch {
        // ignore transient error
      }
    };
    poll();
    const timer = setInterval(poll, 2000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [client, selected, paused]);

  const latest = points[points.length - 1] || { tx: 0, rx: 0, timestamp: Date.now() };
  const peakRx = Math.max(...points.map((p) => p.rx), 0);
  const peakTx = Math.max(...points.map((p) => p.tx), 0);
  const avgRx = points.length ? points.reduce((s, p) => s + p.rx, 0) / points.length : 0;
  const avgTx = points.length ? points.reduce((s, p) => s + p.tx, 0) / points.length : 0;

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('trafficMonitor')}
        subtitle={selected || 'Memuat interface...'}
        onBack={() => router.back()}
      />

      <ScrollView
        className="flex-1 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Interface Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-4"
          contentContainerStyle={{ gap: 8 }}
        >
          {interfaces.map((iface, idx) => {
            const active = iface.name === selected;
            return (
              <TouchableOpacity
                key={iface['.id']}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelected(iface.name);
                  setPoints([]);
                }}
                className="px-4 py-2 rounded-2xl"
                style={{
                  backgroundColor: active ? theme.accent : theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: active ? '#fff' : theme.text }}
                >
                  [{idx + 1}] {iface.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Live Rx / Tx Cards */}
        <View className="flex-row gap-3 mb-4">
          <GradientMetricCard
            title="Download (Rx)"
            value={formatBits(latest.rx, 2)}
            subtitle={`Peak ${formatBits(peakRx, 1)}`}
            colors={['#0284C7', '#2563EB']}
            icon={<ArrowDownLeft size={18} color="#fff" />}
          />
          <GradientMetricCard
            title="Upload (Tx)"
            value={formatBits(latest.tx, 2)}
            subtitle={`Peak ${formatBits(peakTx, 1)}`}
            colors={['#7C3AED', '#DB2777']}
            icon={<ArrowUpRight size={18} color="#fff" />}
          />
        </View>

        {/* Big Real-time Chart */}
        <AnimatedCard className="mb-4">
          <TrafficChart data={points} interfaceName={selected} height={240} />
          <View className="flex-row gap-3 mt-4">
            <ModernButton
              title={paused ? 'Lanjutkan' : 'Jeda'}
              variant={paused ? 'primary' : 'secondary'}
              icon={paused ? <Play size={15} color="#fff" /> : <Pause size={15} color={theme.text} />}
              onPress={() => setPaused((p) => !p)}
              className="flex-1"
            />
            <ModernButton
              title="Reset Grafik"
              variant="outline"
              icon={<RotateCcw size={15} color={theme.accent} />}
              onPress={() => setPoints([])}
            />
          </View>
        </AnimatedCard>

        {/* Averages */}
        <AnimatedCard index={2}>
          <Text className="text-sm font-bold mb-3" style={{ color: theme.text }}>
            Statistik Sesi Monitoring ({points.length} sampel)
          </Text>
          <View className="flex-row justify-between py-2 border-b" style={{ borderColor: theme.border }}>
            <Text className="text-xs" style={{ color: theme.textMuted }}>Rata-rata Rx</Text>
            <Text className="text-xs font-bold text-sky-400">{formatBits(avgRx, 2)}</Text>
          </View>
          <View className="flex-row justify-between py-2 border-b" style={{ borderColor: theme.border }}>
            <Text className="text-xs" style={{ color: theme.textMuted }}>Rata-rata Tx</Text>
            <Text className="text-xs font-bold text-purple-400">{formatBits(avgTx, 2)}</Text>
          </View>
          <View className="flex-row justify-between py-2">
            <Text className="text-xs" style={{ color: theme.textMuted }}>Interval Sampling</Text>
            <Text className="text-xs font-bold" style={{ color: theme.text }}>Setiap 2 detik</Text>
          </View>
        </AnimatedCard>
      </ScrollView>
    </ScreenContainer>
  );
}
