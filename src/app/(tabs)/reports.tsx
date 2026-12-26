import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  BarChart3,
  Download,
  Printer,
  ScrollText,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import {
  AnimatedCard,
  Badge,
  ConfirmModal,
  EmptyState,
  GradientMetricCard,
  ModernButton,
  ModernInput,
  ModernSelect,
  ScreenContainer,
  ScreenHeader,
} from '@/components/ui/ModernUI';
import { SalesAreaChart } from '@/components/charts/TrafficChart';
import { HotspotLogEntry, SellingRecord } from '@/types/mikhmon';
import {
  exportSellingToCsv,
  exportUserLogToCsv,
  formatCurrency,
  MONTHS_FULL,
  MONTHS_SHORT,
} from '@/utils/formatters';
import { buildPrintableReportHtml } from '@/services/voucherHtml';

export default function ReportsScreen() {
  const { theme, client, activeSession, showToast, t } = useApp();
  const now = new Date();

  const [tab, setTab] = useState<'selling' | 'userlog' | 'hotspotlog'>('selling');
  const [showResumeChart, setShowResumeChart] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [day, setDay] = useState('');
  const [month, setMonth] = useState<string>(MONTHS_SHORT[now.getMonth()]);
  const [year, setYear] = useState(String(now.getFullYear()));
  const [showAllDates, setShowAllDates] = useState(false);
  const [search, setSearch] = useState('');

  const [records, setRecords] = useState<SellingRecord[]>([]);
  const [hotspotLogs, setHotspotLogs] = useState<HotspotLogEntry[]>([]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadReports = useCallback(async () => {
    if (!client) return;
    try {
      if (tab === 'hotspotlog') {
        setHotspotLogs(await client.getHotspotLogs());
      } else {
        const filter = showAllDates
          ? undefined
          : day
          ? { idhr: `${month}/${day}/${year}` }
          : { idbl: `${month}${year}` };
        setRecords(await client.getSellingReports(filter));
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Gagal memuat laporan', 'error');
    }
  }, [client, tab, showAllDates, day, month, year, showToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filteredRecords = useMemo(() => {
    if (!search.trim()) return records;
    const raw = search.trim();
    if (raw.startsWith('!!')) {
      const comm = raw.slice(2).toLowerCase();
      return records.filter((r) => (r.comment || '').toLowerCase().includes(comm));
    }
    const q = raw.toLowerCase();
    return records.filter((r) =>
      `${r.username} ${r.profile} ${r.comment} ${r.ipAddress} ${r.macAddress} ${r.date}`
        .toLowerCase()
        .includes(q)
    );
  }, [records, search]);

  const filteredLogs = useMemo(() => {
    if (!search.trim()) return hotspotLogs;
    const q = search.toLowerCase();
    return hotspotLogs.filter((l) =>
      `${l.time} ${l.userOrIp} ${l.parsedMessage}`.toLowerCase().includes(q)
    );
  }, [hotspotLogs, search]);

  const totalRevenue = useMemo(
    () => filteredRecords.reduce((sum, r) => sum + r.price, 0),
    [filteredRecords]
  );

  // Resume per day chart series (port of report/resumereport.php!)
  const dailySeries = useMemo(() => {
    const map = new Map<string, { day: string; total: number; count: number }>();
    const monthIdx = MONTHS_SHORT.indexOf(month as (typeof MONTHS_SHORT)[number]);
    const yNum = parseInt(year, 10) || now.getFullYear();
    const maxDays =
      monthIdx === now.getMonth() && yNum === now.getFullYear()
        ? now.getDate()
        : new Date(yNum, monthIdx + 1, 0).getDate();

    for (let d = 1; d <= maxDays; d++) {
      const ds = String(d).padStart(2, '0');
      map.set(ds, { day: ds, total: 0, count: 0 });
    }
    for (const r of filteredRecords) {
      const parts = r.date.split('/');
      const ds = parts[1];
      if (ds && map.has(ds)) {
        const entry = map.get(ds)!;
        entry.total += r.price;
        entry.count += 1;
      }
    }
    return Array.from(map.values());
  }, [filteredRecords, month, year]);

  const handleExportCsv = async () => {
    const csv =
      tab === 'userlog'
        ? exportUserLogToCsv(filteredRecords)
        : exportSellingToCsv(filteredRecords);
    const filename = `mikhmon-${tab}-${showAllDates ? 'all' : day ? `${month}-${day}-${year}` : `${month}${year}`}.csv`;
    try {
      const file = new File(Paths.cache, filename);
      file.write(csv);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'text/csv' });
      } else {
        await Clipboard.setStringAsync(csv);
        showToast('CSV disalin ke clipboard', 'success');
      }
    } catch {
      await Clipboard.setStringAsync(csv);
      showToast('CSV disalin ke clipboard', 'success');
    }
  };

  const handlePrintPdf = async () => {
    if (!activeSession) return;
    const title = `${t('sellingReport')} (${
      showAllDates ? 'Semua' : day ? `${day} ${month.toUpperCase()} ${year}` : `${month.toUpperCase()} ${year}`
    })`;
    const html = buildPrintableReportHtml({
      title,
      session: activeSession,
      records: filteredRecords,
    });
    await Print.printAsync({ html });
  };

  const dayOptions = [
    { label: 'Semua Hari (1 Bulan)', value: '' },
    ...Array.from({ length: 31 }, (_, i) => {
      const d = String(i + 1).padStart(2, '0');
      return { label: `Tgl ${d}`, value: d };
    }),
  ];

  const monthOptions = MONTHS_SHORT.map((m, i) => ({
    label: MONTHS_FULL[i],
    value: m,
  }));

  const yearOptions = Array.from({ length: now.getFullYear() - 2017 }, (_, i) => {
    const y = String(now.getFullYear() - i);
    return { label: y, value: y };
  });

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t('reports')}
        subtitle={
          tab === 'hotspotlog'
            ? `${filteredLogs.length} log hotspot`
            : `${filteredRecords.length} transaksi`
        }
      />

      {/* Segmented Tab Switcher */}
      <View className="px-4 pt-3 pb-2">
        <View
          className="flex-row p-1 rounded-2xl mb-3"
          style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
        >
          {(
            [
              { key: 'selling', label: 'Penjualan' },
              { key: 'userlog', label: 'User Log' },
              { key: 'hotspotlog', label: 'Hotspot Log' },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  Haptics.selectionAsync();
                  setTab(item.key);
                }}
                className="flex-1 py-2 rounded-xl items-center"
                style={{ backgroundColor: active ? theme.accent : 'transparent' }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: active ? '#fff' : theme.textMuted }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ModernInput
          value={search}
          onChangeText={setSearch}
          placeholder={
            tab === 'selling'
              ? 'Cari username, profil, atau !!komentar...'
              : 'Cari log, IP, MAC, pesan...'
          }
          icon={<Search size={16} color={theme.textMuted} />}
          containerClassName="mb-2"
        />
      </View>

      {tab === 'hotspotlog' ? (
        <FlatList
          data={filteredLogs}
          keyExtractor={(item, idx) => item['.id'] || `${item.time}-${idx}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 110, gap: 8 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await loadReports();
                setRefreshing(false);
              }}
              tintColor={theme.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState icon={<ScrollText size={28} color={theme.accent} />} title="Belum ada log hotspot" />
          }
          renderItem={({ item, index }) => (
            <AnimatedCard index={Math.min(index, 8)}>
              <View className="flex-row items-center justify-between mb-1">
                <Text className="text-xs font-extrabold" style={{ color: theme.text }}>
                  {item.userOrIp}
                </Text>
                <Badge label={item.time} tone="neutral" />
              </View>
              <Text className="text-xs" style={{ color: theme.textMuted }}>
                {item.parsedMessage}
              </Text>
            </AnimatedCard>
          )}
        />
      ) : (
        <FlatList
          data={filteredRecords}
          keyExtractor={(item) => item['.id']}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 110, gap: 10 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await loadReports();
                setRefreshing(false);
              }}
              tintColor={theme.accent}
            />
          }
          ListHeaderComponent={
            <View className="mb-3">
              {/* Date Filter Controls */}
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <ModernSelect
                    value={day}
                    onChange={(v) => {
                      setShowAllDates(false);
                      setDay(v);
                    }}
                    options={dayOptions}
                    placeholder="Hari"
                  />
                </View>
                <View className="flex-1">
                  <ModernSelect
                    value={month}
                    onChange={(v) => {
                      setShowAllDates(false);
                      setMonth(v);
                    }}
                    options={monthOptions}
                  />
                </View>
                <View className="w-24">
                  <ModernSelect
                    value={year}
                    onChange={(v) => {
                      setShowAllDates(false);
                      setYear(v);
                    }}
                    options={yearOptions}
                  />
                </View>
              </View>

              {/* Summary KPIs */}
              {tab === 'selling' && (
                <>
                  <View className="flex-row gap-3 mb-3">
                    <GradientMetricCard
                      title="Total Pendapatan"
                      value={formatCurrency(totalRevenue, activeSession?.currency || 'Rp')}
                      subtitle={`${filteredRecords.length} voucher terjual`}
                      colors={['#059669', '#0D9488']}
                      icon={<TrendingUp size={18} color="#fff" />}
                    />
                  </View>

                  {showResumeChart && !day && !showAllDates && (
                    <AnimatedCard className="mb-3">
                      <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center gap-2">
                          <BarChart3 size={16} color={theme.accent} />
                          <Text className="text-sm font-bold" style={{ color: theme.text }}>
                            Resume Grafik {month.toUpperCase()} {year}
                          </Text>
                        </View>
                        <Badge label={`${dailySeries.length} hari`} tone="info" />
                      </View>
                      <SalesAreaChart dailyData={dailySeries} height={155} />
                    </AnimatedCard>
                  )}
                </>
              )}

              {/* Action Toolbar */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <ModernButton
                  title={showAllDates ? 'Filter Bulan' : 'Semua Data'}
                  size="sm"
                  variant={showAllDates ? 'primary' : 'secondary'}
                  onPress={() => setShowAllDates((v) => !v)}
                />
                {tab === 'selling' && (
                  <ModernButton
                    title={showResumeChart ? 'Tutup Grafik' : 'Grafik Resume'}
                    size="sm"
                    variant="secondary"
                    icon={<BarChart3 size={13} color={theme.accent} />}
                    onPress={() => setShowResumeChart((v) => !v)}
                  />
                )}
                <ModernButton
                  title="CSV"
                  size="sm"
                  variant="secondary"
                  icon={<Download size={13} color={theme.text} />}
                  onPress={handleExportCsv}
                />
                {tab === 'selling' && (
                  <>
                    <ModernButton
                      title="Cetak PDF"
                      size="sm"
                      variant="secondary"
                      icon={<Printer size={13} color={theme.accent} />}
                      onPress={handlePrintPdf}
                    />
                    {filteredRecords.length > 0 && !showAllDates && (
                      <ModernButton
                        title="Hapus Data"
                        size="sm"
                        variant="danger"
                        icon={<Trash2 size={13} color="#fff" />}
                        onPress={() => setConfirmDeleteOpen(true)}
                      />
                    )}
                  </>
                )}
              </ScrollView>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon={<BarChart3 size={28} color={theme.accent} />}
              title="Belum ada catatan laporan"
              subtitle="Laporan penjualan otomatis tercatat saat user dengan mode Record (remc/ntfc) login"
            />
          }
          renderItem={({ item, index }) => (
            <AnimatedCard index={Math.min(index, 8)}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-sm font-extrabold" style={{ color: theme.text }}>
                      {item.username}
                    </Text>
                    {!!item.profile && <Badge label={item.profile} tone="info" />}
                  </View>
                  <Text className="text-xs mt-1" style={{ color: theme.textMuted }}>
                    {item.date} • {item.time}
                    {tab === 'userlog' ? ` • ${item.ipAddress}` : ''}
                  </Text>
                  {tab === 'userlog' ? (
                    <Text className="text-[11px] mt-0.5" style={{ color: theme.textMuted }}>
                      MAC: {item.macAddress || '-'} • Validity: {item.validity || '-'}
                    </Text>
                  ) : (
                    !!item.comment && (
                      <Text className="text-[11px] mt-0.5" style={{ color: theme.textMuted }}>
                        {item.comment}
                      </Text>
                    )
                  )}
                </View>

                {tab === 'selling' && (
                  <Text className="text-sm font-extrabold" style={{ color: '#10B981' }}>
                    {formatCurrency(item.price, activeSession?.currency || 'Rp')}
                  </Text>
                )}
              </View>
            </AnimatedCard>
          )}
        />
      )}

      <ConfirmModal
        visible={confirmDeleteOpen}
        title="Hapus Data Laporan?"
        message={`Menghapus ${filteredRecords.length} data Selling Report akan menghapus User Log untuk periode ini juga. Disarankan ekspor CSV terlebih dahulu.`}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          setConfirmDeleteOpen(false);
          if (!client) return;
          await client.removeSellingRecords(filteredRecords.map((r) => r['.id']));
          showToast('Data laporan dihapus', 'success');
          loadReports();
        }}
      />
    </ScreenContainer>
  );
}
