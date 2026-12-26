import React from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Image as ImageIcon, Trash2, Upload, Wifi } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ModernButton,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';

export default function UploadLogoScreen() {
  const { theme, activeSession, saveSession, showToast, t } = useApp();

  const handlePickLogo = async () => {
    if (!activeSession) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Izin akses galeri diperlukan untuk memilih logo', 'warning');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const dataUri = asset.base64
        ? `data:image/png;base64,${asset.base64}`
        : asset.uri;
      await saveSession({ ...activeSession, logoUri: dataUri });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Logo voucher berhasil diperbarui!', 'success');
    }
  };

  const handleRemoveLogo = async () => {
    if (!activeSession) return;
    await saveSession({ ...activeSession, logoUri: undefined });
    Haptics.selectionAsync();
    showToast('Logo voucher dihapus', 'info');
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('uploadLogo')}
        subtitle={`logo-${activeSession?.sessionName || 'hotspot'}.png`}
        onBack={() => router.back()}
      />

      <ScrollView className="flex-1 px-4 pt-4">
        <AnimatedCard className="items-center py-6 mb-4">
          {activeSession?.logoUri ? (
            <Image
              source={{ uri: activeSession.logoUri }}
              className="w-28 h-28 rounded-3xl mb-4"
              resizeMode="contain"
            />
          ) : (
            <View
              className="w-28 h-28 rounded-3xl items-center justify-center mb-4"
              style={{ backgroundColor: theme.surfaceAlt }}
            >
              <ImageIcon size={40} color={theme.textMuted} />
            </View>
          )}

          <Text className="text-base font-bold" style={{ color: theme.text }}>
            {activeSession?.hotspotName}
          </Text>
          <Text className="text-xs text-center mt-1 px-6" style={{ color: theme.textMuted }}>
            Logo ini akan otomatis ditampilkan di bagian header setiap voucher saat dicetak ke PDF atau printer.
          </Text>

          <View className="flex-row gap-3 mt-5 w-full">
            <ModernButton
              title="Pilih dari Galeri"
              icon={<Upload size={16} color="#fff" />}
              onPress={handlePickLogo}
              className="flex-1"
            />
            {!!activeSession?.logoUri && (
              <ModernButton
                title={t('delete')}
                variant="danger"
                icon={<Trash2 size={16} color="#fff" />}
                onPress={handleRemoveLogo}
              />
            )}
          </View>
        </AnimatedCard>

        {/* Preview Header Voucher */}
        <AnimatedCard index={1}>
          <Text className="text-xs font-bold uppercase mb-3" style={{ color: theme.textMuted }}>
            Pratinjau Header Voucher
          </Text>
          <View className="rounded-2xl bg-white p-3 border border-slate-300 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              {activeSession?.logoUri ? (
                <Image
                  source={{ uri: activeSession.logoUri }}
                  className="w-8 h-8 rounded-lg"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-8 h-8 rounded-lg bg-slate-900 items-center justify-center">
                  <Wifi size={16} color="#38BDF8" />
                </View>
              )}
              <Text className="text-slate-900 font-extrabold text-sm">
                {activeSession?.hotspotName}
              </Text>
            </View>
            <Text className="text-slate-400 text-xs font-bold">#1</Text>
          </View>
        </AnimatedCard>
      </ScrollView>
    </ScreenContainer>
  );
}
