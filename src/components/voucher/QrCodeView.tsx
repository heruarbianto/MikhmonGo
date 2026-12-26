import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import QRCode from 'qrcode';

export function QrCodeView({
  value,
  size = 132,
  bgColor = '#FFFFFF',
  fgColor = '#0F172A',
}: {
  value: string;
  size?: number;
  bgColor?: string;
  fgColor?: string;
}) {
  const matrix = useMemo(() => {
    try {
      const qr = QRCode.create(value || 'mikhmon', { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const cells: Array<{ x: number; y: number }> = [];
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.modules.get(r, c)) {
            cells.push({ x: c, y: r });
          }
        }
      }
      return { count, cells };
    } catch {
      return { count: 1, cells: [] };
    }
  }, [value]);

  const quietZone = 2;
  const totalUnits = matrix.count + quietZone * 2;

  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: bgColor,
        borderRadius: 12,
        overflow: 'hidden',
        padding: 4,
      }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${totalUnits} ${totalUnits}`}>
        <Rect x={0} y={0} width={totalUnits} height={totalUnits} fill={bgColor} />
        {matrix.cells.map((cell, idx) => (
          <Rect
            key={idx}
            x={cell.x + quietZone}
            y={cell.y + quietZone}
            width={1.04}
            height={1.04}
            fill={fgColor}
          />
        ))}
      </Svg>
    </View>
  );
}
