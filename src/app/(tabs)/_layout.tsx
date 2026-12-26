import React from 'react';
import { Platform, View } from 'react-native';
import { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { BarChart3, Grid, LayoutDashboard, Ticket, Wifi } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

export default function TabsLayout() {
  const { theme, t } = useApp();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginTop: 2,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: Platform.OS === 'ios' ? 22 : 12,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          borderRadius: 26,
          backgroundColor: theme.tabBg,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: theme.border,
          shadowColor: '#000',
          shadowOpacity: theme.isDark ? 0.4 : 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 14,
        },
      }}
      screenListeners={{
        tabPress: () => {
          Haptics.selectionAsync();
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('dashboard'),
          tabBarIcon: ({ color, focused }) => (
            <View
              className="w-10 h-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: focused ? theme.accentSoft : 'transparent' }}
            >
              <LayoutDashboard size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="hotspot"
        options={{
          title: t('hotspot'),
          tabBarIcon: ({ color, focused }) => (
            <View
              className="w-10 h-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: focused ? theme.accentSoft : 'transparent' }}
            >
              <Wifi size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="vouchers"
        options={{
          title: t('vouchers'),
          tabBarIcon: ({ color, focused }) => (
            <View
              className="w-10 h-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: focused ? theme.accentSoft : 'transparent' }}
            >
              <Ticket size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t('reports'),
          tabBarIcon: ({ color, focused }) => (
            <View
              className="w-10 h-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: focused ? theme.accentSoft : 'transparent' }}
            >
              <BarChart3 size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('more'),
          tabBarIcon: ({ color, focused }) => (
            <View
              className="w-10 h-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: focused ? theme.accentSoft : 'transparent' }}
            >
              <Grid size={20} color={color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
