import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop, Line, Circle } from 'react-native-svg';
import { TrafficPoint } from '@/types/mikhmon';
import { formatBits } from '@/utils/formatters';
import { useApp } from '@/context/AppContext';

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function TrafficChart({
  data,
  height = 175,
  interfaceName,
}: {
  data: TrafficPoint[];
  height?: number;
  interfaceName?: string;
}) {
  const { theme } = useApp();
  const width = 320;
  const padTop = 14;
  const padBottom = 10;
  const chartHeight = height - padTop - padBottom;

  const latest = data[data.length - 1] || { tx: 0, rx: 0, timestamp: Date.now() };

  const { txPath, rxPath, txArea, rxArea, maxVal, lastTxPt, lastRxPt } = useMemo(() => {
    const safeData = data.length >= 2 ? data : [{ timestamp: 0, tx: 0, rx: 0 }, ...data];
    const maxRaw = Math.max(...safeData.map((d) => Math.max(d.tx, d.rx)), 1000);
    const maxV = maxRaw * 1.18;

    const toPts = (key: 'tx' | 'rx') =>
      safeData.map((d, idx) => ({
        x: (idx / Math.max(1, safeData.length - 1)) * width,
        y: padTop + chartHeight - (d[key] / maxV) * chartHeight,
      }));

    const txPts = toPts('tx');
    const rxPts = toPts('rx');
    const tPath = buildSmoothPath(txPts);
    const rPath = buildSmoothPath(rxPts);
    const bottomY = padTop + chartHeight;

    return {
      txPath: tPath,
      rxPath: rPath,
      txArea: tPath ? `${tPath} L ${width} ${bottomY} L 0 ${bottomY} Z` : '',
      rxArea: rPath ? `${rPath} L ${width} ${bottomY} L 0 ${bottomY} Z` : '',
      maxVal: maxV,
      lastTxPt: txPts[txPts.length - 1],
      lastRxPt: rxPts[rxPts.length - 1],
    };
  }, [data, chartHeight]);

  return (
    <View>
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-xs font-semibold" style={{ color: theme.textMuted }}>
            {interfaceName || 'Interface'}
          </Text>
          <Text className="text-[11px]" style={{ color: theme.textMuted }}>
            Peak: {formatBits(maxVal / 1.18, 1)}
          </Text>
        </View>
        <View className="flex-row gap-2">
          <View
            className="px-2.5 py-1.5 rounded-xl flex-row items-center gap-1.5"
            style={{ backgroundColor: 'rgba(56, 189, 248, 0.14)' }}
          >
            <View className="w-2 h-2 rounded-full bg-sky-400" />
            <Text className="text-[11px] font-bold text-sky-400">
              Rx {formatBits(latest.rx, 1)}
            </Text>
          </View>
          <View
            className="px-2.5 py-1.5 rounded-xl flex-row items-center gap-1.5"
            style={{ backgroundColor: 'rgba(168, 85, 247, 0.14)' }}
          >
            <View className="w-2 h-2 rounded-full bg-purple-400" />
            <Text className="text-[11px] font-bold text-purple-400">
              Tx {formatBits(latest.tx, 1)}
            </Text>
          </View>
        </View>
      </View>

      <View className="w-full overflow-hidden rounded-2xl">
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <LinearGradient id="rxGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#38BDF8" stopOpacity="0.38" />
              <Stop offset="1" stopColor="#38BDF8" stopOpacity="0.02" />
            </LinearGradient>
            <LinearGradient id="txGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#A855F7" stopOpacity="0.32" />
              <Stop offset="1" stopColor="#A855F7" stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + chartHeight * ratio;
            return (
              <Line
                key={ratio}
                x1="0"
                y1={y}
                x2={width}
                y2={y}
                stroke={theme.border}
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            );
          })}

          {!!rxArea && <Path d={rxArea} fill="url(#rxGrad)" />}
          {!!txArea && <Path d={txArea} fill="url(#txGrad)" />}
          {!!rxPath && <Path d={rxPath} fill="none" stroke="#38BDF8" strokeWidth="2.5" />}
          {!!txPath && <Path d={txPath} fill="none" stroke="#A855F7" strokeWidth="2.2" />}

          {lastRxPt && <Circle cx={lastRxPt.x} cy={lastRxPt.y} r="4" fill="#38BDF8" />}
          {lastTxPt && <Circle cx={lastTxPt.x} cy={lastTxPt.y} r="4" fill="#A855F7" />}
        </Svg>
      </View>
    </View>
  );
}

export function SalesAreaChart({
  dailyData,
  height = 190,
}: {
  dailyData: Array<{ day: string; total: number; count: number }>;
  height?: number;
}) {
  const { theme } = useApp();
  const width = 320;
  const padTop = 16;
  const padBottom = 10;
  const chartHeight = height - padTop - padBottom;

  const { linePath, areaPath, pts } = useMemo(() => {
    const safe = dailyData.length >= 2 ? dailyData : [{ day: '01', total: 0, count: 0 }, ...dailyData];
    const maxV = Math.max(...safe.map((d) => d.total), 1) * 1.15;
    const points = safe.map((d, idx) => ({
      x: (idx / Math.max(1, safe.length - 1)) * width,
      y: padTop + chartHeight - (d.total / maxV) * chartHeight,
    }));
    const lPath = buildSmoothPath(points);
    const bottomY = padTop + chartHeight;
    return {
      linePath: lPath,
      areaPath: lPath ? `${lPath} L ${width} ${bottomY} L 0 ${bottomY} Z` : '',
      pts: points,
    };
  }, [dailyData, chartHeight]);

  return (
    <View className="w-full overflow-hidden">
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.accent} stopOpacity="0.45" />
            <Stop offset="1" stopColor={theme.accent} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <Line
            key={r}
            x1="0"
            y1={padTop + chartHeight * r}
            x2={width}
            y2={padTop + chartHeight * r}
            stroke={theme.border}
            strokeDasharray="3 4"
            strokeWidth="1"
          />
        ))}
        {!!areaPath && <Path d={areaPath} fill="url(#salesGrad)" />}
        {!!linePath && <Path d={linePath} fill="none" stroke={theme.accent} strokeWidth="2.8" />}
        {pts.length <= 32 &&
          pts.map((p, i) =>
            i % Math.max(1, Math.floor(pts.length / 8)) === 0 || i === pts.length - 1 ? (
              <Circle key={i} cx={p.x} cy={p.y} r="3" fill={theme.accent} />
            ) : null
          )}
      </Svg>
    </View>
  );
}
