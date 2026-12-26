import { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import type { AlertePanne, Engin, Maintenance, Profil, SaisieQuotidienne } from '../types/domain';
import {
  buildReportData,
  exportReportExcel,
  exportReportPDF,
  REPORT_LABELS,
  type ReportType,
} from '../lib/reports';

interface RapportsViewProps {
  engins: Engin[];
  saisies: SaisieQuotidienne[];
  maintenances: Maintenance[];
  alertes: AlertePanne[];
  profils: Profil[];
}

const REPORT_TYPES: ReportType[] = [
  'journalier',
  'pannes',
  'reparations',
  'maintenances',
  'immobilises',
  'disponibilite',
];

export function RapportsView({ engins, saisies, maintenances, alertes, profils }: RapportsViewProps) {
  const [reportType, setReportType] = useState<ReportType>('journalier');
  const [enginFilter, setEnginFilter] = useState('tous');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const report = useMemo(
    () =>
      buildReportData({
        type: reportType,
        engins,
        saisies,
        maintenances,
        alertes,
        profils,
        enginIdFilter: enginFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [reportType, engins, saisies, maintenances, alertes, profils, enginFilter, dateFrom, dateTo]
  );

  const fileName = `tata-tc-${reportType}-${new Date().toISOString().slice(0, 10)}`;

  return (
    <div className="space-y-5">
      {/* Sélection du type de rapport */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[#E5E7EB]/70 rounded-xl w-fit">
        {REPORT_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setReportType(t)}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
              reportType === t ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            {REPORT_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Filtres & boutons d'export */}
      <div className="rounded-2xl border border-[#D8DEE6] bg-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Engin</label>
            <select
              value={enginFilter}
              onChange={(e) => setEnginFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#D8DEE6] bg-white px-3 text-xs font-semibold"
            >
              <option value="tous">Tous les engins</option>
              {engins.map((e) => (
                <option key={e.id} value={e.id}>{e.numero}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Date début</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Date fin</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#D8DEE6] px-3 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportReportPDF(report, fileName)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] whitespace-nowrap"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            Exporter PDF
          </button>
          <button
            type="button"
            onClick={() => exportReportExcel(report, fileName)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Exporter Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Aperçu du rapport */}
      <section className="overflow-hidden rounded-2xl border border-[#D8DEE6] bg-white">
        <div className="px-5 py-4 border-b border-[#E5E7EB]">
          <h3 className="text-base font-bold text-[#111827]">{report.title}</h3>
          <p className="text-xs text-[#4B5563]">{report.subtitle}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#4B5563]">
              <tr>
                {report.columns.map((col) => (
                  <th key={col} className="px-4 py-3 font-semibold whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {report.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F9FAFB]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-3 text-[#111827] tabular-nums whitespace-nowrap max-w-[260px] truncate">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              {report.rows.length === 0 && (
                <tr>
                  <td colSpan={report.columns.length} className="px-4 py-8 text-center text-[#6B7280]">
                    Aucune donnée sur cette période.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
