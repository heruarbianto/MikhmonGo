import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckCircle2, Cpu, Shield, Terminal, Wifi } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';

export default function AboutScreen() {
  const { theme, t } = useApp();

  return (
    <ScreenContainer>
      <ScreenHeader title={t('about')} subtitle="MIKHMON Mobile v4.0" onBack={() => router.back()} />

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <AnimatedCard className="items-center py-6 mb-4">
          <LinearGradient
            colors={theme.gradient}
            className="w-16 h-16 rounded-3xl items-center justify-center mb-3"
          >
            <Wifi size={32} color="#fff" />
          </LinearGradient>
          <Text className="text-xl font-extrabold" style={{ color: theme.text }}>
            MIKHMON Mobile
          </Text>
          <Text className="text-xs mt-1" style={{ color: theme.accent }}>
            React Native Expo • Modern Port of Mikhmon v3
          </Text>
          <Text className="text-xs text-center mt-2 px-4 leading-5" style={{ color: theme.textMuted }}>
            Aplikasi manajemen MikroTik Hotspot & PPPoE modern dengan dukungan penuh Voucher Generator, Quick Print, Thermal/PDF/QR Print, Live Traffic, Selling Report, dan Multi-Router.
          </Text>
        </AnimatedCard>

        <SectionHeader title="Cara Koneksi RouterOS v7 (Langsung dari HP)" />
        <AnimatedCard index={1} className="mb-3">
          <View className="flex-row items-center gap-2 mb-2">
            <Cpu size={16} color="#10B981" />
            <Text className="text-sm font-bold" style={{ color: theme.text }}>
              MikroTik RouterOS v7.1+ (REST API)
            </Text>
          </View>
          <Text className="text-xs leading-5" style={{ color: theme.textMuted }}>
            1. Buka Winbox → IP → Services{'\n'}
            2. Aktifkan service <Text className="font-bold" style={{ color: theme.text }}>www</Text> (port 80) atau <Text className="font-bold" style={{ color: theme.text }}>www-ssl</Text> (port 443){'\n'}
            3. Pastikan HP berada di jaringan WiFi/VPN yang dapat menjangkau IP MikroTik{'\n'}
            4. Tambahkan router di menu Daftar Router dan pilih mode REST API HTTP/HTTPS.
          </Text>
        </AnimatedCard>

        <SectionHeader title="Cara Koneksi RouterOS v6 (Port API 8728)" />
        <AnimatedCard index={2} className="mb-3">
          <View className="flex-row items-center gap-2 mb-2">
            <Terminal size={16} color="#F59E0B" />
            <Text className="text-sm font-bold" style={{ color: theme.text }}>
              MikroTik RouterOS v6 (via Bridge)
            </Text>
          </View>
          <Text className="text-xs leading-5" style={{ color: theme.textMuted }}>
            1. Aktifkan IP → Services → api (port 8728) di MikroTik{'\n'}
            2. Jalankan bridge ringan bawaan di PC/STB/Termux:{'\n'}
            <Text className="font-bold" style={{ color: theme.accent }}>   node bridge/server.js</Text>{'\n'}
            3. Pilih mode "RouterOS v6 Binary API (via Bridge)" di pengaturan sesi dan masukkan URL bridge (contoh: http://192.168.88.10:8788).
          </Text>
        </AnimatedCard>

        <SectionHeader title="Fitur Lengkap yang Tersedia" />
        <AnimatedCard index={3}>
          {[
            'Dashboard real-time: Resource, CPU/RAM/HDD, Live Traffic SVG, Live Income',
            'Hotspot Users: Add, Edit, Generate 1–500, Filter Batch, Export CSV & Script',
            'User Profiles: Generator script on-login & Monitor Profile scheduler otomatis',
            'Hotspot Active, Hosts (+ Make IP Binding), IP Bindings CRUD, Cookies',
            'Quick Print 1-Tap, Voucher by Profile, Cek Status Voucher',
            'Cetak PDF/Printer, Thermal 58/80mm, Quick Printer Bluetooth & Share WA',
            'PPP / PPPoE lengkap: Secrets, Profiles & Active Connections',
            'DHCP Leases (+ Make Static), Traffic Monitor Full-Screen, System Scheduler',
            'Laporan Penjualan, Resume Grafik Harian, User Log & Hotspot Log',
            'Upload Logo, Editor Template HTML, 5 Tema Modern, Bahasa Indonesia & Inggris',
          ].map((feat, i) => (
            <View key={i} className="flex-row items-start gap-2 py-1.5">
              <CheckCircle2 size={14} color="#10B981" style={{ marginTop: 2 }} />
              <Text className="text-xs flex-1 leading-4" style={{ color: theme.textMuted }}>
                {feat}
              </Text>
            </View>
          ))}
        </AnimatedCard>

        <View className="items-center mt-5 mb-2 flex-row justify-center gap-1.5">
          <Shield size={13} color={theme.textMuted} />
          <Text className="text-[11px]" style={{ color: theme.textMuted }}>
            GPLv2 • Terinspirasi dari MIKHMON v3 oleh Laksamadi Guko
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
