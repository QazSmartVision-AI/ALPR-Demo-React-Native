import type { AlprLabel, AlprPlate, AlprResult, AlprVehicle } from 'react-native-qsvalpr';

// The text the demo shows, with the same wording as the Flutter and native demos.
export const pct = (score: number) => `${Math.round(score * 100)}%`;

/** The attributes that were read (make/model · colour · body style), or "Vehicle" when none was requested. */
export function vehicleTitle(v: AlprVehicle): string {
  const parts = [v.makeModel?.label, v.color?.label, v.bodyStyle?.label].filter((p): p is string => !!p);
  return parts.length ? parts.join(' · ') : 'Vehicle';
}

export function vehicleDetail(v: AlprVehicle): string {
  const lines = [`Vehicle · detection ${pct(v.score)}`];
  if (v.makeModel) lines.push(`  Make / model: ${v.makeModel.label} (${pct(v.makeModel.score)})`);
  if (v.color) lines.push(`  Color: ${v.color.label} (${pct(v.color.score)})`);
  if (v.bodyStyle) lines.push(`  Body style: ${v.bodyStyle.label} (${pct(v.bodyStyle.score)})`);
  return lines.join('\n');
}

export function plateDetail(p: AlprPlate): string {
  const lines = [`Plate ${p.text || 'unknown'}`, `  Detection: ${pct(p.score)}`];
  if (p.country) lines.push(`  Country: ${p.country} (${p.originScore == null ? '-' : pct(p.originScore)})`);
  if (p.region) lines.push(`  Region: ${p.region}`);
  const mean = p.meanCharScore == null ? '-' : pct(p.meanCharScore);
  const lowest = p.minCharScore == null ? '-' : pct(p.minCharScore);
  lines.push(`  Reading: overall ${pct(p.recognitionScore)} · mean character ${mean} · lowest ${lowest}`);
  if (p.needsReview) lines.push('  Needs review');
  return lines.join('\n');
}

export function plateLine(p: AlprPlate): string {
  const country = p.country ? ` · ${p.country}` : '';
  return `${p.text}${country} · reading ${pct(p.recognitionScore)}`;
}

/** The full result, as the Gallery screen lists it. */
export function summary(r: AlprResult): string {
  return [
    `${r.width}x${r.height}, ${r.processingMs} ms`,
    `Vehicles: ${r.vehicles.length}   Plates: ${r.plates.length}`,
    ...r.vehicles.map(vehicleDetail),
    ...r.plates.map(plateDetail),
  ].join('\n\n');
}

export type { AlprLabel };
