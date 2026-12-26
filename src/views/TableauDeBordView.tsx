import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  TYPE_ENGIN_LABELS,
  type AlertePanne,
  type Engin,
  type Maintenance,
  type SaisieQuotidienne,
  type TypeEngin,
} from '../types/domain';
import { computeMaintenanceStatus } from '../lib/db';

interface TableauDeBordViewProps {
  engins: Engin[];
  saisies: SaisieQuotidienne[];
  maintenances: Maintenance[];
  alertes: AlertePanne[];
}

export function TableauDeBordView({ engins, saisies, maintenances, alertes }: TableauDeBordViewProps) {
  const enginMap = useMemo(() => new Map(engins.map((e) => [e.id, e])), [engins]);

  const kpis = useMemo(() => {
    const total = engins.length;
    const enMarche = engins.filter((e) => e.etat === 'en_marche').length;
    const aLArret = engins.filter((e) => e.etat === 'a_l_arret').length;
    const enMaintenance = engins.filter((e) => e.etat === 'en_maintenance').length;
    const pannes = alertes.filter((a) => a.statut !== 'resolue').length;
    const reparations = saisies.filter((s) => s.type === 'reparation').length;
    const maintAVenir = maintenances.filter(
      (m) => computeMaintenanceStatus(m, enginMap.get(m.enginId)) === 'a_venir'
    ).length;
    const maintRetard = maintenances.filter(
      (m) => computeMaintenanceStatus(m, enginMap.get(m.enginId)) === 'en_retard'
    ).length;
    const dispoPct = total > 0 ? Math.round((enMarche / total) * 100) : 0;

    return { total, enMarche, aLArret, enMaintenance, pannes, reparations, maintAVenir, maintRetard, dispoPct };
  }, [engins, alertes, saisies, maintenances, enginMap]);

  // Graphique 1 : Engins par type
  const byTypeData = useMemo(() => {
    const counts = new Map<TypeEngin, number>();
    for (const e of engins) {
      counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([type, count]) => ({
      name: TYPE_ENGIN_LABELS[type],
      count,
    }));
  }, [engins]);

  // Graphique 2 : Évolution pannes et réparations (6 derniers jours)
  const evolutionData = useMemo(() => {
    const buckets: { key: string; label: string; pannes: number; reparations: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
      buckets.push({
        key,
        label,
        pannes: saisies.filter((s) => s.type === 'panne' && s.dateHeure.slice(0, 10) === key).length,
        reparations: saisies.filter((s) => s.type === 'reparation' && s.dateHeure.slice(0, 10) === key).length,
      });
    }
    return buckets;
  }, [saisies]);

  // Graphique 3 : Disponibilité du parc
  const dispoData = useMemo(
    () => [
      { name: 'En marche', value: kpis.enMarche, color: '#15803D' },
      { name: 'En maintenance', value: kpis.enMaintenance, color: '#D97706' },
      { name: 'À l\'arrêt', value: kpis.aLArret, color: '#B91C1C' },
    ],
    [kpis]
  );

  // Graphique 4 : Historique des maintenances par statut
  const maintHistoryData = useMemo(() => {
    const counts = {
      terminee: 0,
      en_cours: 0,
      a_venir: 0,
      en_retard: 0,
      planifiee: 0,
    };
    for (const m of maintenances) {
      const st = computeMaintenanceStatus(m, enginMap.get(m.enginId));
      if (st in counts) counts[st as keyof typeof counts] += 1;
    }
    return [
      { name: 'Terminées', total: counts.terminee },
      { name: 'En cours', total: counts.en_cours },
      { name: 'À venir', total: counts.a_venir },
      { name: 'En retard', total: counts.en_retard },
      { name: 'Planifiées', total: counts.planifiee },
    ];
  }, [maintenances, enginMap]);

  const cards = [
    { label: 'Total des engins', value: kpis.total, tone: 'text-[#111827]' },
    { label: 'En marche', value: kpis.enMarche, tone: 'text-[#15803D]' },
    { label: 'À l\'arrêt', value: kpis.aLArret, tone: 'text-[#B91C1C]' },
    { label: 'En maintenance', value: kpis.enMaintenance, tone: 'text-[#B45309]' },
    { label: 'Pannes ouvertes', value: kpis.pannes, tone: 'text-[#B91C1C]' },
    { label: 'Réparations saisies', value: kpis.reparations, tone: 'text-[#111827]' },
    { label: 'Maintenances à venir', value: kpis.maintAVenir, tone: 'text-[#B45309]' },
    { label: 'Maintenances en retard', value: kpis.maintRetard, tone: 'text-[#B91C1C]' },
  ];

  return (
    <div className="space-y-6">
      {/* 8 indicateurs clés */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-[#D8DEE6] bg-white p-4">
            <div className="text-xs font-medium text-[#4B5563]">{c.label}</div>
            <div className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums ${c.tone}`}>
              {c.value}
            </div>
          </div>
        ))}
      </section>

      {/* 4 graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#111827]">Disponibilité du parc</h3>
            <p className="text-xs text-[#4B5563]">
              Taux instantané : <span className="font-mono font-bold text-[#111827] tabular-nums">{kpis.dispoPct} %</span> d'engins opérationnels
            </p>
          </div>
          <div className="h-64 w-full">
            {kpis.total === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#6B7280] text-center px-4">
                Ajoutez vos engins pour afficher la disponibilité du parc.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dispoData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {dispoData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={32} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#111827]">Engins par type</h3>
            <p className="text-xs text-[#4B5563]">Répartition complète du matériel actif</p>
          </div>
          <div className="h-64 w-full">
            {byTypeData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#6B7280] text-center px-4">
                Aucun engin enregistré pour le moment.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byTypeData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5563' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Engins" fill="#111827" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#111827]">Évolution pannes et réparations</h3>
            <p className="text-xs text-[#4B5563]">Activité enregistrée sur les 6 derniers jours</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evolutionData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4B5563' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5563' }} />
                <Tooltip />
                <Legend verticalAlign="bottom" height={28} />
                <Area
                  type="monotone"
                  dataKey="pannes"
                  name="Pannes"
                  stroke="#B91C1C"
                  fill="#FEE2E2"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="reparations"
                  name="Réparations"
                  stroke="#15803D"
                  fill="#DCFCE7"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#D8DEE6] bg-white p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#111827]">Historique des maintenances</h3>
            <p className="text-xs text-[#4B5563]">Répartition par statut calculé (date et index horaire)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={maintHistoryData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5563' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5563' }} />
                <Tooltip />
                <Bar dataKey="total" name="Interventions" fill="#B45309" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
