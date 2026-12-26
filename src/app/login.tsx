import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Globe, Lock, LogIn, Palette, ShieldCheck, User, Wifi } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { ModernButton, ModernInput, ScreenContainer } from '@/components/ui/ModernUI';
import { THEME_LIST } from '@/constants/themes';

export default function LoginScreen() {
  const { theme, setTheme, language, setLanguage, login, t, showToast } = useApp();
  const [username, setUsername] = useState('mikhmon');
  const [password, setPassword] = useState('1234');
  const [error, setError] = useState('');

  const handleLogin = () => {
    setError('');
    const ok = login(username, password);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(t('invalidLogin'));
      showToast(t('invalidLogin'), 'error');
    }
  };

  const cycleTheme = () => {
    const idx = THEME_LIST.findIndex((th) => th.id === theme.id);
    const next = THEME_LIST[(idx + 1) % THEME_LIST.length];
    Haptics.selectionAsync();
    setTheme(next.id);
    showToast(`Theme: ${next.name}`, 'info');
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', padding: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar Controls */}
          <Animated.View
            entering={FadeInDown.delay(50)}
            className="flex-row items-center justify-between"
          >
            <View
              className="flex-row items-center px-3 py-1.5 rounded-full gap-1.5"
              style={{ backgroundColor: theme.accentSoft }}
            >
              <ShieldCheck size={14} color={theme.accent} />
              <Text className="text-xs font-bold" style={{ color: theme.accent }}>
                MIKHMON Mobile v4
              </Text>
            </View>

            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => {
                  Haptics.selectionAsync();
                  setLanguage(language === 'id' ? 'en' : 'id');
                }}
                className="flex-row items-center px-3 py-2 rounded-2xl gap-1.5"
                style={{
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Globe size={15} color={theme.accent} />
                <Text className="text-xs font-bold uppercase" style={{ color: theme.text }}>
                  {language}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={cycleTheme}
                className="w-9 h-9 rounded-2xl items-center justify-center"
                style={{
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Palette size={16} color={theme.accent} />
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Hero Logo & Form */}
          <View className="my-8">
            <Animated.View entering={FadeInDown.delay(120).springify()} className="items-center mb-8">
              <LinearGradient
                colors={theme.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-20 h-20 rounded-3xl items-center justify-center shadow-lg mb-5"
              >
                <Wifi size={38} color="#FFFFFF" strokeWidth={2.5} />
              </LinearGradient>
              <Text className="text-3xl font-extrabold tracking-tight" style={{ color: theme.text }}>
                {t('appName')}
              </Text>
              <Text
                className="text-sm text-center mt-1.5 px-6 leading-5"
                style={{ color: theme.textMuted }}
              >
                {t('loginSubtitle')}
              </Text>
            </Animated.View>

            <Animated.View
              entering={FadeInUp.delay(200).springify()}
              className="rounded-4xl p-5"
              style={{
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Text className="text-lg font-bold mb-4" style={{ color: theme.text }}>
                {t('loginTitle')}
              </Text>

              {!!error && (
                <View
                  className="px-3.5 py-2.5 rounded-2xl mb-4"
                  style={{ backgroundColor: 'rgba(239,68,68,0.14)' }}
                >
                  <Text className="text-xs font-semibold text-red-400">{error}</Text>
                </View>
              )}

              <ModernInput
                label={t('username')}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholder="mikhmon"
                icon={<User size={18} color={theme.textMuted} />}
              />

              <ModernInput
                label={t('password')}
                value={password}
                onChangeText={setPassword}
                isPassword
                placeholder="••••"
                icon={<Lock size={18} color={theme.textMuted} />}
                onSubmitEditing={handleLogin}
              />

              <ModernButton
                title={t('login')}
                size="lg"
                icon={<LogIn size={18} color="#FFFFFF" />}
                onPress={handleLogin}
                className="mt-2"
              />

              <View
                className="mt-4 px-3.5 py-2.5 rounded-2xl flex-row items-center justify-between"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <Text className="text-xs" style={{ color: theme.textMuted }}>
                  Default login: <Text className="font-bold" style={{ color: theme.text }}>mikhmon / 1234</Text>
                </Text>
                <Text className="text-[11px] font-bold" style={{ color: theme.accent }}>
                  Demo Ready
                </Text>
              </View>
            </Animated.View>
          </View>

          {/* Footer */}
          <Animated.View entering={FadeInUp.delay(280)} className="items-center pb-2">
            <Text className="text-xs" style={{ color: theme.textMuted }}>
              MikroTik Hotspot Monitor • RouterOS v6 & v7
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
