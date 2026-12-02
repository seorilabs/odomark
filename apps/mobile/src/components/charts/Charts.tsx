import React, { useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from "react-native-svg";

/** SVG text falls back to a serif face on the web; native draws with the system font. */
const CHART_FONT = Platform.OS === "web" ? "system-ui, -apple-system, Roboto, sans-serif" : undefined;
const LABEL_SIZE = 11;
import { SPACE, TYPE, usePalette } from "../../theme/tokens";

export interface LinePoint {
  label: string;
  value: number;
}

/** A floor on the span keeps a 0.2 mpg wobble from looking like a cliff. */
function niceRange(values: number[]): [number, number] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, Math.abs(max) * 0.2, 1) * 1.3;
  const mid = (min + max) / 2;
  const lo = Math.max(0, mid - span / 2);
  return [lo, lo + span];
}

/**
 * Economy per full-to-full segment. The summary sentence is the accessible version of the chart.
 */
/**
 * Axis labels that don't collide. `priority` labels go first, then the first and last, then any
 * in between that fit. Widths are estimated from the label length, which is close enough for
 * short dates in every supported script. `x` is where each label is drawn: with `anchoredEnds`
 * the first label starts there and the last ends there; otherwise every label is centred on it.
 */
function pickAxisLabels(labels: string[], x: (i: number) => number, plotWidth: number, anchoredEnds = true, priority: number[] = []): Set<number> {
  const shown = new Set<number>();
  if (labels.length === 0 || plotWidth <= 0) return shown;
  const last = labels.length - 1;
  const span = (i: number): [number, number] => {
    const w = (labels[i]?.length ?? 0) * LABEL_SIZE * 0.62 + 12;
    if (anchoredEnds && i === 0) return [x(0), x(0) + w];
    if (anchoredEnds && i === last) return [x(last) - w, x(last)];
    return [x(i) - w / 2, x(i) + w / 2];
  };
  const taken: Array<[number, number]> = [];
  const middle = Array.from({ length: Math.max(0, last - 1) }, (_, k) => k + 1);
  for (const i of [...priority, 0, last, ...middle]) {
    if (i < 0 || i > last || shown.has(i)) continue;
    const [a, b] = span(i);
    if (taken.some(([c, d]) => a < d && c < b)) continue;
    shown.add(i);
    taken.push([a, b]);
  }
  return shown;
}

export function LineChart({
  points,
  color,
  formatValue,
  summary,
  averageLabel,
  average,
  testID,
}: {
  points: LinePoint[];
  color: string;
  formatValue: (v: number) => string;
  summary: string;
  averageLabel: string;
  average: number | null;
  testID?: string;
}) {
  const p = usePalette();
  const [width, setWidth] = useState(0);
  const height = 180;
  const left = 8;
  const right = 8;
  const top = 16;
  const bottom = 24;
  const values = points.map((pt) => pt.value);
  const [lo, hi] = niceRange(average === null ? values : [...values, average]);
  const x = (i: number) => left + (points.length === 1 ? (width - left - right) / 2 : (i / (points.length - 1)) * (width - left - right));
  const y = (v: number) => top + (1 - (v - lo) / (hi - lo || 1)) * (height - top - bottom);
  const path = points.map((pt, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(pt.value).toFixed(1)}`).join(" ");
  const shownLabels = pickAxisLabels(points.map((pt) => pt.label), x, width - left - right);

  return (
    <View testID={testID} accessible accessibilityRole="image" accessibilityLabel={summary} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[0, 0.5, 1].map((f) => (
            <Line key={f} x1={left} x2={width - right} y1={top + f * (height - top - bottom)} y2={top + f * (height - top - bottom)} stroke={p.line} strokeWidth={1} />
          ))}
          {[hi, lo].map((v, i) => (
            <SvgText key={`axis${i}`} x={width - right} y={y(v) - 4} fill={p.textMuted} fontSize={LABEL_SIZE} fontFamily={CHART_FONT} textAnchor="end">
              {formatValue(v)}
            </SvgText>
          ))}
          {average !== null ? (
            <>
              <Line x1={left} x2={width - right} y1={y(average)} y2={y(average)} stroke={p.textMuted} strokeWidth={1} strokeDasharray="4 4" />
            </>
          ) : null}
          <Path d={path} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
          {points.map((pt, i) => (
            <Circle key={`${pt.label}${i}`} cx={x(i)} cy={y(pt.value)} r={3.5} fill={p.surface} stroke={color} strokeWidth={2} />
          ))}
          {points.map((pt, i) =>
            shownLabels.has(i) ? (
              <SvgText key={`l${i}`} x={x(i)} y={height - 6} fill={p.textMuted} fontSize={LABEL_SIZE} fontFamily={CHART_FONT} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>
                {pt.label}
              </SvgText>
            ) : null,
          )}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      {average !== null ? (
        <View style={styles.legend} aria-hidden>
          <View style={styles.legendItem}>
            <View style={[styles.dash, { borderColor: p.textMuted }]} />
            <Text style={[TYPE.caption, { color: p.textMuted }]}>{`${averageLabel} ${formatValue(average)}`}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface StackSeries {
  key: string;
  label: string;
  color: string;
}

export interface StackBar {
  label: string;
  values: Record<string, number>;
}

/** Monthly cost stacked by kind, with a legend that repeats the colours in words. */
export function StackedBars({
  bars,
  series,
  formatValue,
  summary,
  testID,
}: {
  bars: StackBar[];
  series: StackSeries[];
  formatValue: (v: number) => string;
  summary: string;
  testID?: string;
}) {
  const p = usePalette();
  const [width, setWidth] = useState(0);
  const height = 170;
  const top = 18;
  const bottom = 22;
  const totals = bars.map((b) => series.reduce((sum, s) => sum + (b.values[s.key] ?? 0), 0));
  const max = Math.max(...totals, 1);
  const slot = bars.length > 0 ? width / bars.length : width;
  const barWidth = Math.min(28, slot * 0.6);
  const scale = (v: number) => (v / max) * (height - top - bottom);
  const maxIndex = totals.indexOf(Math.max(...totals));
  // Centred labels on the first and last bar are pulled in so they are never clipped.
  const labelX = (cx: number, label: string) => {
    const half = (label.length * LABEL_SIZE * 0.62) / 2;
    return Math.min(Math.max(cx, half), width - half);
  };
  // The tallest bar carries the amount, so its month is labelled first.
  const shownLabels = pickAxisLabels(
    bars.map((b) => b.label),
    (i) => labelX(slot * i + slot / 2, bars[i]!.label),
    width,
    false,
    totals[maxIndex]! > 0 ? [maxIndex] : [],
  );

  return (
    <View testID={testID}>
      <View accessible accessibilityRole="image" accessibilityLabel={summary} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Line x1={0} x2={width} y1={height - bottom} y2={height - bottom} stroke={p.line} strokeWidth={1} />
            {bars.map((bar, i) => {
              let yCursor = height - bottom;
              const cx = slot * i + slot / 2;
              return (
                <React.Fragment key={bar.label + i}>
                  {series.map((s) => {
                    const h = scale(bar.values[s.key] ?? 0);
                    if (h <= 0) return null;
                    yCursor -= h;
                    return <Rect key={s.key} x={cx - barWidth / 2} y={yCursor} width={barWidth} height={Math.max(1, h - 1)} fill={s.color} rx={2} />;
                  })}
                  {i === maxIndex && totals[i]! > 0 ? (
                    <SvgText x={cx} y={height - bottom - scale(totals[i]!) - 5} fill={p.text} fontSize={LABEL_SIZE} fontFamily={CHART_FONT} fontWeight="700" textAnchor="middle">
                      {formatValue(totals[i]!)}
                    </SvgText>
                  ) : null}
                  {shownLabels.has(i) ? (
                    <SvgText x={labelX(cx, bar.label)} y={height - 6} fill={p.textMuted} fontSize={LABEL_SIZE} fontFamily={CHART_FONT} textAnchor="middle">
                      {bar.label}
                    </SvgText>
                  ) : null}
                </React.Fragment>
              );
            })}
          </Svg>
        ) : (
          <View style={{ height }} />
        )}
      </View>
      <View style={styles.legend}>
        {series.map((s) => (
          <View key={s.key} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <Text style={[TYPE.caption, { color: p.text }]}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.md, marginTop: SPACE.sm },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  dash: { width: 18, borderTopWidth: 1.5, borderStyle: "dashed" },
});
