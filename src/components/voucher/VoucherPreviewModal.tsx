import React, { useState } from 'react';
import { Image, Linking, Platform, ScrollView, Share, Text, TouchableOpacity, View } from 'react-native';
import * as Print from 'expo-print';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Bluetooth, Copy, Printer, QrCode, Share2, Wifi } from 'lucide-react-native';
import { HotspotUser } from '@/types/mikhmon';
import { useApp } from '@/context/AppContext';
import { BottomSheetModal, ModernButton } from '@/components/ui/ModernUI';
import { QrCodeView } from '@/components/voucher/QrCodeView';
import {
  buildQuickPrinterIntentUrl,
  buildWhatsAppVoucherText,
  formatBytes,
  formatCurrency,
} from '@/utils/formatters';
import { buildPrintableVouchersHtml } from '@/services/voucherHtml';

export function VoucherPreviewModal({
  visible,
  onClose,
  users,
  validity = '',
  price = 0,
  initialTemplate = 'default',
  initialQr = true,
}: {
  visible: boolean;
  onClose: () => void;
  users: HotspotUser[];
  validity?: string;
  price?: number;
  initialTemplate?: 'default' | 'thermal' | 'small';
  initialQr?: boolean;
}) {
  const { theme, activeSession, templates, adminConfig, showToast, t } = useApp();
  const [templateType, setTemplateType] = useState<'default' | 'thermal' | 'small'>(initialTemplate);
  const [showQr, setShowQr] = useState(initialQr);
  const [printing, setPrinting] = useState(false);

  if (!activeSession || users.length === 0) return null;

  const first = users[0];
  const isVc = first.name === first.password;
  const loginUrl = `http://${activeSession.dnsName}/login?username=${first.name}&password=${first.password}`;
  const dataLimitBytes = parseInt(first['limit-bytes-total'] || '0', 10) || 0;

  const handlePrintPdf = async () => {
    setPrinting(true);
    try {
      const html = await buildPrintableVouchersHtml({
        users,
        session: activeSession,
        validity,
        price,
        templateType,
        showQr,
        customTemplates: templates,
      });
      await Print.printAsync({ html });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Print failed', 'error');
    } finally {
      setPrinting(false);
    }
  };

  const handleQuickPrinterBt = async () => {
    const intentUrl = buildQuickPrinterIntentUrl({
      hotspotName: activeSession.hotspotName,
      dnsName: activeSession.dnsName,
      username: first.name,
      password: first.password,
      validity,
      timeLimit: first['limit-uptime'],
      dataLimitBytes,
      price,
      currency: activeSession.currency,
      includeQr: adminConfig.quickPrintQr,
    });
    if (Platform.OS === 'android') {
      try {
        await Linking.openURL(intentUrl);
        return;
      } catch {
        showToast('Install Quick Printer app atau gunakan Cetak PDF / Thermal', 'warning');
      }
    }
    await handlePrintPdf();
  };

  const handleShareWhatsApp = async () => {
    const msg = buildWhatsAppVoucherText({
      hotspotName: activeSession.hotspotName,
      dnsName: activeSession.dnsName,
      username: first.name,
      password: first.password,
      validity,
      timeLimit: first['limit-uptime'],
      dataLimitBytes,
      price,
      currency: activeSession.currency,
    });
    const waUrl = `whatsapp://send?text=${encodeURIComponent(msg)}`;
    try {
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) {
        await Linking.openURL(waUrl);
      } else {
        await Share.share({ message: msg });
      }
    } catch {
      await Share.share({ message: msg });
    }
  };

  const handleCopy = async () => {
    const msg = buildWhatsAppVoucherText({
      hotspotName: activeSession.hotspotName,
      dnsName: activeSession.dnsName,
      username: first.name,
      password: first.password,
      validity,
      timeLimit: first['limit-uptime'],
      dataLimitBytes,
      price,
      currency: activeSession.currency,
    });
    await Clipboard.setStringAsync(msg);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('Voucher disalin ke clipboard', 'success');
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={`${t('print')} Voucher (${users.length})`}
    >
      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
        {/* Style switcher */}
        <View className="flex-row gap-2 mb-4">
          {(['default', 'thermal', 'small'] as const).map((tpl) => {
            const active = templateType === tpl;
            return (
              <TouchableOpacity
                key={tpl}
                onPress={() => {
                  Haptics.selectionAsync();
                  setTemplateType(tpl);
                }}
                className="flex-1 py-2 rounded-xl items-center"
                style={{
                  backgroundColor: active ? theme.accent : theme.surfaceAlt,
                }}
              >
                <Text
                  className="text-xs font-bold capitalize"
                  style={{ color: active ? '#fff' : theme.textMuted }}
                >
                  {tpl}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setShowQr((q) => !q);
            }}
            className="px-3 py-2 rounded-xl flex-row items-center gap-1"
            style={{
              backgroundColor: showQr ? theme.accentSoft : theme.surfaceAlt,
              borderWidth: 1,
              borderColor: showQr ? theme.accent : 'transparent',
            }}
          >
            <QrCode size={14} color={showQr ? theme.accent : theme.textMuted} />
            <Text className="text-xs font-bold" style={{ color: showQr ? theme.accent : theme.textMuted }}>
              QR
            </Text>
          </TouchableOpacity>
        </View>

        {/* Visual Voucher Preview Card */}
        <View
          className="rounded-3xl p-4 mb-4 self-center w-full"
          style={{
            backgroundColor: '#FFFFFF',
            borderWidth: 2,
            borderColor: '#0F172A',
            maxWidth: templateType === 'small' ? 240 : 320,
          }}
        >
          <View className="flex-row items-center justify-between pb-2.5 border-b border-slate-200">
            <View className="flex-row items-center gap-2 flex-1">
              {activeSession.logoUri ? (
                <Image
                  source={{ uri: activeSession.logoUri }}
                  className="w-7 h-7 rounded-lg"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-7 h-7 rounded-lg bg-slate-900 items-center justify-center">
                  <Wifi size={14} color="#38BDF8" />
                </View>
              )}
              <Text className="text-slate-900 font-extrabold text-sm" numberOfLines={1}>
                {activeSession.hotspotName}
              </Text>
            </View>
            <Text className="text-slate-400 text-xs font-bold">#1</Text>
          </View>

          <View className="flex-row items-center justify-between py-3 gap-3">
            <View className="flex-1">
              {isVc ? (
                <View className="items-center">
                  <Text className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Kode Voucher
                  </Text>
                  <View className="mt-1 px-3 py-2 rounded-xl border border-dashed border-slate-400 bg-slate-50 w-full items-center">
                    <Text className="text-slate-900 font-extrabold text-lg tracking-widest">
                      {first.name}
                    </Text>
                  </View>
                </View>
              ) : (
                <View className="gap-2">
                  <View>
                    <Text className="text-[10px] uppercase text-slate-500 font-semibold">Username</Text>
                    <View className="px-2.5 py-1.5 rounded-lg border border-dashed border-slate-400 bg-slate-50">
                      <Text className="text-slate-900 font-extrabold text-sm">{first.name}</Text>
                    </View>
                  </View>
                  <View>
                    <Text className="text-[10px] uppercase text-slate-500 font-semibold">Password</Text>
                    <View className="px-2.5 py-1.5 rounded-lg border border-dashed border-slate-400 bg-slate-50">
                      <Text className="text-slate-900 font-extrabold text-sm">{first.password}</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
            {showQr && templateType !== 'small' && (
              <QrCodeView value={loginUrl} size={92} />
            )}
          </View>

          <View className="pt-2.5 border-t border-slate-200 items-center">
            <Text className="text-slate-900 font-extrabold text-sm">
              {[
                validity,
                first['limit-uptime'] && first['limit-uptime'] !== '0' ? first['limit-uptime'] : '',
                dataLimitBytes > 0 ? formatBytes(dataLimitBytes, 1) : '',
                price > 0 ? formatCurrency(price, activeSession.currency) : '',
              ]
                .filter(Boolean)
                .join(' • ')}
            </Text>
            <Text className="text-slate-500 text-[11px] mt-1">
              Login: http://{activeSession.dnsName}
            </Text>
          </View>
        </View>

        {users.length > 1 && (
          <Text className="text-xs text-center mb-3" style={{ color: theme.textMuted }}>
            +{users.length - 1} voucher lainnya siap dicetak dalam 1 dokumen
          </Text>
        )}

        {/* Action Buttons */}
        <View className="gap-2.5">
          <ModernButton
            title={`${t('print')} PDF / Printer (${users.length})`}
            icon={<Printer size={18} color="#fff" />}
            onPress={handlePrintPdf}
            loading={printing}
          />
          <View className="flex-row gap-2.5">
            <ModernButton
              title={t('printBt')}
              variant="secondary"
              icon={<Bluetooth size={16} color={theme.accent} />}
              onPress={handleQuickPrinterBt}
              className="flex-1"
            />
            <ModernButton
              title={t('shareWa')}
              variant="success"
              icon={<Share2 size={16} color="#fff" />}
              onPress={handleShareWhatsApp}
              className="flex-1"
            />
            <ModernButton
              title={t('copy')}
              variant="outline"
              icon={<Copy size={16} color={theme.accent} />}
              onPress={handleCopy}
            />
          </View>
        </View>
      </ScrollView>
    </BottomSheetModal>
  );
}
