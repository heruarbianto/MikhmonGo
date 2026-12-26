import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Eye, RotateCcw, Save } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  ModernButton,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui/ModernUI';
import { VoucherPreviewModal } from '@/components/voucher/VoucherPreviewModal';
import { VOUCHER_TEMPLATE_VARIABLES } from '@/services/voucherHtml';
import { HotspotUser, VoucherTemplates } from '@/types/mikhmon';

const SAMPLE_USER: HotspotUser = {
  '.id': '*sample',
  server: 'hotspot1',
  name: 'VC84K2',
  password: 'VC84K2',
  profile: '1Hari-10K',
  uptime: '0s',
  'bytes-in': '0',
  'bytes-out': '0',
  'limit-uptime': '1d',
  'limit-bytes-total': '0',
  comment: 'vc-123-12.26.26-sample',
  disabled: 'false',
};

export default function TemplateEditorScreen() {
  const { theme, templates, updateTemplate, resetTemplate, showToast, t } = useApp();
  const [activeKey, setActiveKey] = useState<keyof VoucherTemplates>('default');
  const [code, setCode] = useState(templates.default);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setCode(templates[activeKey]);
  }, [activeKey, templates]);

  const handleSave = async () => {
    await updateTemplate(activeKey, code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast(`Template "${activeKey}" disimpan`, 'success');
  };

  const handleReset = async () => {
    await resetTemplate(activeKey);
    Haptics.selectionAsync();
    showToast(`Template "${activeKey}" dikembalikan ke default`, 'info');
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader
        title={t('templateEditor')}
        subtitle="HTML Template Voucher (Default / Thermal / Small)"
        onBack={() => router.back()}
      />

      <ScrollView
        className="flex-1 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Template Selector */}
        <View className="flex-row gap-2 mb-3">
          {(['default', 'thermal', 'small'] as const).map((key) => {
            const active = activeKey === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => {
                  Haptics.selectionAsync();
                  setActiveKey(key);
                }}
                className="flex-1 py-2.5 rounded-2xl items-center"
                style={{
                  backgroundColor: active ? theme.accent : theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Text
                  className="text-xs font-bold capitalize"
                  style={{ color: active ? '#fff' : theme.textMuted }}
                >
                  {key}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <AnimatedCard className="mb-3.5">
          <TextInput
            value={code}
            onChangeText={setCode}
            multiline
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              minHeight: 230,
              color: theme.text,
              backgroundColor: theme.surfaceAlt,
              borderRadius: 16,
              padding: 12,
              fontFamily: 'monospace',
              fontSize: 12,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          />

          <View className="flex-row gap-2 mt-3">
            <ModernButton
              title={t('save')}
              size="sm"
              icon={<Save size={14} color="#fff" />}
              onPress={handleSave}
              className="flex-1"
            />
            <ModernButton
              title="Preview"
              size="sm"
              variant="secondary"
              icon={<Eye size={14} color={theme.accent} />}
              onPress={() => setPreviewOpen(true)}
            />
            <ModernButton
              title={t('reset')}
              size="sm"
              variant="outline"
              icon={<RotateCcw size={14} color={theme.accent} />}
              onPress={handleReset}
            />
          </View>
        </AnimatedCard>

        <SectionHeader title="Daftar Variabel Template" />
        <AnimatedCard index={1}>
          {VOUCHER_TEMPLATE_VARIABLES.map((line, i) => (
            <Text
              key={i}
              className="text-xs py-1.5"
              style={{
                color: theme.textMuted,
                borderBottomWidth: i < VOUCHER_TEMPLATE_VARIABLES.length - 1 ? 1 : 0,
                borderBottomColor: theme.border,
              }}
            >
              {line}
            </Text>
          ))}
        </AnimatedCard>
      </ScrollView>

      <VoucherPreviewModal
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
        users={[SAMPLE_USER]}
        validity="1d"
        price={10000}
        initialTemplate={activeKey}
        initialQr
      />
    </ScreenContainer>
  );
}
