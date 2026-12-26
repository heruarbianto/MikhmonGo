import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  ChevronRight,
  Cookie,
  Laptop,
  Layers,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  Wifi,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';

export default function HotspotHubScreen() {
  const { theme, client, activeSession, t } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState({
    users: 0,
    profiles: 0,
    active: 0,
    hosts: 0,
    bindings: 0,
    cookies: 0,
  });

  const loadCounts = useCallback(async () => {
    if (!client) return;
    try {
      const [users, profiles, active, hosts, bindings, cookies] = await Promise.all([
        client.getHotspotUsers(),
        client.getUserProfiles(),
        client.getHotspotActive(),
        client.getHotspotHosts(),
        client.getIpBindings(),
        client.getHotspotCookies(),
      ]);
      setCounts({
        users: users.length,
        profiles: profiles.length,
        active: active.length,
        hosts: hosts.length,
        bindings: bindings.length,
        cookies: cookies.length,
      });
    } catch {
      // silent
    }
  }, [client]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCounts();
    setRefreshing(false);
  };

  const userActions = [
    {
      title: t('userList'),
      subtitle: 'Kelola, filter, ekspor & cetak semua user hotspot',
      badge: `${counts.users}`,
      tone: 'info' as const,
      icon: <Users size={20} color="#38BDF8" />,
      bg: 'rgba(56, 189, 248, 0.15)',
      route: '/hotspot/users',
    },
    {
      title: t('addUser'),
      subtitle: 'Buat satu akun hotspot atau voucher manual',
      icon: <UserPlus size={20} color="#10B981" />,
      bg: 'rgba(16, 185, 129, 0.15)',
      route: '/hotspot/add-user',
    },
    {
      title: t('generateUsers'),
      subtitle: 'Generate batch hingga 500 voucher otomatis',
      icon: <Sparkles size={20} color="#A855F7" />,
      bg: 'rgba(168, 85, 247, 0.15)',
      route: '/hotspot/generate',
    },
    {
      title: t('userProfiles'),
      subtitle: 'Atur kecepatan, validity, harga, lock MAC & monitor expired',
      badge: `${counts.profiles}`,
      tone: 'purple' as const,
      icon: <Layers size={20} color="#EC4899" />,
      bg: 'rgba(236, 72, 153, 0.15)',
      route: '/hotspot/profiles',
    },
  ];

  const networkActions = [
    {
      title: t('hotspotActive'),
      subtitle: 'Pantau user online real-time, uptime & putuskan koneksi',
      badge: `${counts.active} online`,
      tone: 'success' as const,
      icon: <Wifi size={20} color="#10B981" />,
      bg: 'rgba(16, 185, 129, 0.15)',
      route: '/hotspot/active',
    },
    {
      title: t('hosts'),
      subtitle: 'Perangkat terdeteksi (A/P/D/H) & jadikan IP Binding cepat',
      badge: `${counts.hosts}`,
      tone: 'info' as const,
      icon: <Laptop size={20} color="#0EA5E9" />,
      bg: 'rgba(14, 165, 233, 0.15)',
      route: '/hotspot/hosts',
    },
    {
      title: t('ipBindings'),
      subtitle: 'Bypass atau blokir perangkat berdasarkan IP / MAC',
      badge: `${counts.bindings}`,
      tone: 'warning' as const,
      icon: <Shield size={20} color="#F59E0B" />,
      bg: 'rgba(245, 158, 11, 0.15)',
      route: '/hotspot/ip-bindings',
    },
    {
      title: t('cookies'),
      subtitle: 'Sesi login otomatis perangkat (MAC / HTTP cookies)',
      badge: `${counts.cookies}`,
      tone: 'neutral' as const,
      icon: <Cookie size={20} color="#94A3B8" />,
      bg: 'rgba(148, 163, 184, 0.15)',
      route: '/hotspot/cookies',
    },
  ];

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('hotspot')}
        subtitle={activeSession?.hotspotName || 'Hotspot Management'}
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />
        }
      >
        <SectionHeader title="Manajemen User & Profil" />
        <View className="gap-2.5">
          {userActions.map((item, idx) => (
            <AnimatedCard
              key={item.route}
              index={idx}
              onPress={() => router.push(item.route as never)}
            >
              <View className="flex-row items-center">
                <View
                  className="w-12 h-12 rounded-2xl items-center justify-center mr-3.5"
                  style={{ backgroundColor: item.bg }}
                >
                  {item.icon}
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold" style={{ color: theme.text }}>
                    {item.title}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {item.subtitle}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  {item.badge && <Badge label={item.badge} tone={item.tone} />}
                  <ChevronRight size={18} color={theme.textMuted} />
                </View>
              </View>
            </AnimatedCard>
          ))}
        </View>

        <SectionHeader title="Sesi Aktif & Kontrol Jaringan" />
        <View className="gap-2.5">
          {networkActions.map((item, idx) => (
            <AnimatedCard
              key={item.route}
              index={idx + 4}
              onPress={() => router.push(item.route as never)}
            >
              <View className="flex-row items-center">
                <View
                  className="w-12 h-12 rounded-2xl items-center justify-center mr-3.5"
                  style={{ backgroundColor: item.bg }}
                >
                  {item.icon}
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold" style={{ color: theme.text }}>
                    {item.title}
                  </Text>
                  <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {item.subtitle}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  {item.badge && <Badge label={item.badge} tone={item.tone} />}
                  <ChevronRight size={18} color={theme.textMuted} />
                </View>
              </View>
            </AnimatedCard>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
