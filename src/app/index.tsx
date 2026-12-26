import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';

export default function IndexGate() {
  const { ready, isLoggedIn, theme } = useApp();

  useEffect(() => {
    if (!ready) return;
    if (isLoggedIn) {
      router.replace('/(tabs)');
    } else {
      router.replace('/login');
    }
  }, [ready, isLoggedIn]);

  return (
    <View
      className="flex-1 items-center justify-center"
      style={{ backgroundColor: theme.bg }}
    >
      <ActivityIndicator size="large" color={theme.accent} />
    </View>
  );
}
