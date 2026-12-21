import React, { useState } from 'react';
import { StyleSheet, View, Text, type LayoutChangeEvent } from 'react-native';
import type { AlprResult } from 'react-native-qsvalpr';
import { Brand } from './theme';
import { vehicleTitle } from './details';

/**
 * Draws a result's boxes over a picture of width x height pixels. `fill` crops the picture to fill the space
 * (the live preview); otherwise the whole picture is shown (the photo). Boxes are inclusive.
 */
export function BoxOverlay({ result, fill }: { result: AlprResult; fill: boolean }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  };
  const W = result.width;
  const H = result.height;
  const scale = size.w && size.h ? (fill ? Math.max(size.w / W, size.h / H) : Math.min(size.w / W, size.h / H)) : 0;
  const dx = (size.w - W * scale) / 2;
  const dy = (size.h - H * scale) / 2;
  const box = (b: { left: number; top: number; right: number; bottom: number }) => ({
    left: b.left * scale + dx,
    top: b.top * scale + dy,
    width: (b.right + 1 - b.left) * scale,
    height: (b.bottom + 1 - b.top) * scale,
  });

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {scale > 0 &&
        result.vehicles.map((v, i) => {
          const r = box(v.bounds);
          return (
            <React.Fragment key={`v${i}`}>
              <View style={[styles.box, { borderColor: Brand.vehicleBox, ...r }]} />
              <Label text={vehicleTitle(v)} x={r.left} y={r.top} above />
            </React.Fragment>
          );
        })}
      {scale > 0 &&
        result.plates.map((p, i) => {
          const r = box(p.bounds);
          const mark = p.needsReview ? ' ?' : '';
          return (
            <React.Fragment key={`p${i}`}>
              <View style={[styles.box, { borderColor: Brand.plateBox, ...r }]} />
              <Label text={`${p.text}${mark}${p.country ? ` · ${p.country}` : ''}`} x={r.left} y={r.top + r.height} />
            </React.Fragment>
          );
        })}
    </View>
  );
}

// A dark label next to a box.
function Label({ text, x, y, above = false }: { text: string; x: number; y: number; above?: boolean }) {
  return (
    <View style={[styles.label, { left: Math.max(0, x), top: Math.max(0, above ? y - 24 : y + 4) }]}>
      <Text style={styles.labelText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', borderWidth: 3 },
  label: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  labelText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
