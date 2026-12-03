import type { GarageState } from "./model";

export interface ServiceReportLabels {
  title: string;
  generatedOn: string;
  columns: { date: string; odometer: string; work: string; shop: string; cost: string };
  total: string;
  serviceTypeLabel: (id: string) => string;
  formatMoney: (value: number) => string;
  formatNumber: (value: number) => string;
  /** Mark between work items, from `listSeparator`. Defaults to ", ". */
  listSeparator?: string;
}

/** Japanese and Chinese list items with the ideographic comma; the other supported languages with ", ". */
export function listSeparator(locale: string): string {
  return /^(ja|zh)\b/.test(locale) ? "、" : ", ";
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

/** Printable service history for one vehicle, e.g. to hand to a buyer. Rendered to PDF by the app. */
export function buildServiceReportHtml(state: GarageState, vehicleId: string, labels: ServiceReportLabels): string {
  const vehicle = state.vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) throw new Error(`Unknown vehicle ${vehicleId}`);
  const services = state.services
    .filter((s) => s.vehicleId === vehicleId)
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || (a.odometer ?? 0) - (b.odometer ?? 0));
  const total = services.reduce((sum, s) => sum + (s.cost ?? 0), 0);
  const subtitle = [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");
  const rows = services
    .map((s) => {
      const work = [s.serviceTypeIds.filter((id) => id !== "other").map(labels.serviceTypeLabel).join(labels.listSeparator ?? ", "), s.title]
        .filter(Boolean)
        .join(" — ");
      const odometer = s.odometer === undefined ? "" : `${labels.formatNumber(Math.round(s.odometer))} ${vehicle.distanceUnit}`;
      return `<tr><td>${escapeHtml(s.dateIso)}</td><td class="num">${escapeHtml(odometer)}</td><td>${escapeHtml(work)}${
        s.note ? `<div class="note">${escapeHtml(s.note)}</div>` : ""
      }</td><td>${escapeHtml(s.shop ?? "")}</td><td class="num">${s.cost === undefined ? "" : escapeHtml(labels.formatMoney(s.cost))}</td></tr>`;
    })
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(labels.title)}</title><style>
body{font-family:-apple-system,Roboto,"Noto Sans",sans-serif;color:#1B1F23;margin:32px;font-size:12px}
h1{font-size:20px;margin:0 0 4px}h2{font-size:14px;font-weight:600;margin:0 0 4px}.muted{color:#6B6F72;margin:0 0 16px}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #DDD8CC;vertical-align:top}
th{background:#F6F4EE;font-size:11px}.num{text-align:right;font-variant-numeric:tabular-nums}.note{color:#6B6F72;font-size:11px}
tfoot td{font-weight:700;border-bottom:none}
</style></head><body><h1>${escapeHtml(labels.title)}</h1><h2>${escapeHtml(vehicle.name)}${subtitle ? ` · ${escapeHtml(subtitle)}` : ""}</h2>
<p class="muted">${escapeHtml(labels.generatedOn)}</p><table><thead><tr><th>${escapeHtml(labels.columns.date)}</th><th class="num">${escapeHtml(
    labels.columns.odometer,
  )}</th><th>${escapeHtml(labels.columns.work)}</th><th>${escapeHtml(labels.columns.shop)}</th><th class="num">${escapeHtml(labels.columns.cost)}</th></tr></thead>
<tbody>${rows}</tbody><tfoot><tr><td colspan="4">${escapeHtml(labels.total)}</td><td class="num">${escapeHtml(labels.formatMoney(total))}</td></tr></tfoot></table></body></html>`;
}
