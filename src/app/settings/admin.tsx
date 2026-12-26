import React, { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Lock, Save, User } from 'lucide-react-native';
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
import { THEME_LIST } from '@/constants/themes';
import { LanguageCode, ThemeId } from '@/types/mikhmon';

export default function AdminSettingsScreen() {
  const { theme, adminConfig, updateAdminConfig, showToast, t } = useApp();

  const [username, setUsername] = useState(adminConfig.username);
  const [password, setPassword] = useState(adminConfig.password);
  const [quickPrintQr, setQuickPrintQr] = useState(adminConfig.quickPrintQr);
  const [paperSize, setPaperSize] = useState(adminConfig.defaultPaperSize);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(adminConfig.theme);
  const [language, setLanguage] = useState<LanguageCode>(adminConfig.language);

  const handleSave = async () => {
    if (!username.trim() || !password.trim()) {
      showToast('Username & password admin wajib diisi', 'warning');
      return;
    }
    await updateAdminConfig({
      username: username.trim(),
      password,
      quickPrintQr,
      defaultPaperSize: paperSize,
      theme: selectedTheme,
      language,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('Pengaturan admin disimpan', 'success');
    router.back();
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader title={t('adminSettings')} subtitle="Keamanan & preferensi aplikasi" onBack={() => router.back()} />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader title="Akun Login Admin" />
        <AnimatedCard>
          <ModernInput
            label="Username Admin"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            icon={<User size={16} color={theme.textMuted} />}
          />
          <ModernInput
            label="Password Admin"
            value={password}
            onChangeText={setPassword}
            isPassword
            icon={<Lock size={16} color={theme.textMuted} />}
          />
        </AnimatedCard>

        <SectionHeader title="Cetak & Tampilan" />
        <AnimatedCard index={1}>
          <View
            className="flex-row items-center justify-between px-3.5 py-3 rounded-2xl mb-3.5"
            style={{ backgroundColor: theme.surfaceAlt }}
          >
            <View className="flex-1 mr-3">
              <Text className="text-sm font-semibold" style={{ color: theme.text }}>
                {t('quickPrintQr')}
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                Sertakan QR Code otomatis saat cetak cepat / Bluetooth
              </Text>
            </View>
            <Switch
              value={quickPrintQr}
              onValueChange={setQuickPrintQr}
              trackColor={{ false: '#334155', true: theme.accent }}
              thumbColor="#ffffff"
            />
          </View>

          <ModernSelect
            label="Ukuran Kertas Default"
            value={paperSize}
            onChange={(v) => setPaperSize(v as '58mm' | '80mm' | 'a4')}
            options={[
              { label: 'Thermal 58mm', value: '58mm' },
              { label: 'Thermal 80mm', value: '80mm' },
              { label: 'Kertas A4 (Grid)', value: 'a4' },
            ]}
          />

          <ModernSelect
            label={t('theme')}
            value={selectedTheme}
            onChange={(v) => setSelectedTheme(v as ThemeId)}
            options={THEME_LIST.map((th) => ({ label: th.name, value: th.id }))}
          />

          <ModernSelect
            label={t('language')}
            value={language}
            onChange={(v) => setLanguage(v as LanguageCode)}
            options={[
              { label: 'Bahasa Indonesia', value: 'id' },
              { label: 'English', value: 'en' },
            ]}
          />

          <ModernButton
            title={t('save')}
            size="lg"
            icon={<Save size={18} color="#fff" />}
            onPress={handleSave}
            className="mt-2"
          />
        </AnimatedCard>
      </ScrollView>
    </ScreenContainer>
  );
}
