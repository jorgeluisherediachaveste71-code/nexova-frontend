import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../api/supabaseClient';
import { Users, Building2, TrendingUp, TrendingDown, Download } from 'lucide-react';
import ExcelJS from 'exceljs';

export default function DirectorDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState('todas');
  const [rangeDays, setRangeDays] = useState(30);
  const [leadsRange, setLeadsRange] = useState([]);
  const [stats, setStats] = useState({
    totalLeads: 0,
    nuevos: 0,
    enCalificacion: 0,
    calificados: 0,
    cierres: 0,
    recientes: [],
  });

  useEffect(() => {
    async function fetchData() {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const desde = new Date();
      desde.setDate(desde.getDate() - rangeDays);

      const [
        { count: totalLeads },
        { count: nuevos },
        { count: enCalificacion },
        { count: calificados },
        { count: cierres },
        { data: recientes },
        { data: leadsPeriodo },
      ] = await Promise.all([
        supabase.from('leads').select('*', { count: 'exact', head: true }),
        supabase.from('leads').select('*', { count: 'exact', head: true }).gte('created_at', hoy.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'qualifying'),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'qualified'),
        supabase.from('businesses').select('*', { count: 'exact', head: true }),
        supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(5),
        supabase
          .from('leads')
          .select('id,name,phone,status,property_type,zone,created_at')
          .gte('created_at', desde.toISOString())
          .order('created_at', { ascending: false })
          .limit(2000),
      ]);

      setStats({
        totalLeads: totalLeads || 0,
        nuevos: nuevos || 0,
        enCalificacion: enCalificacion || 0,
        calificados: calificados || 0,
        cierres: cierres || 0,
        recientes: recientes || [],
      });
      setLeadsRange(leadsPeriodo || []);

      setLoading(false);
    }

    fetchData();
  }, [rangeDays]);

  const percentage = stats.totalLeads
    ? Math.round((stats.calificados / stats.totalLeads) * 100)
    : 0;

  const periodStatusCounts = leadsRange.reduce(
    (acc, l) => {
      const s = (l?.status || 'unknown').toLowerCase();
      acc[s] = (acc[s] || 0) + 1;
      acc.total += 1;
      return acc;
    },
    { total: 0 }
  );

  const topN = (rows, key, n = 5) => {
    const map = new Map();
    for (const r of rows) {
      const k = (r?.[key] ?? '—').toString().trim() || '—';
      map.set(k, (map.get(k) || 0) + 1);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([label, value]) => ({ label, value }));
  };

  const topZonas = topN(leadsRange, 'zone', 5);
  const topTipos = topN(leadsRange, 'property_type', 5);

  const exportExcel = async () => {
    const desde = new Date();
    desde.setDate(desde.getDate() - rangeDays);
    const desdeStr = desde.toLocaleDateString('es-MX');

    const resumen = [
      { Métrica: 'Rango (días)', Valor: rangeDays },
      { Métrica: 'Desde', Valor: desdeStr },
      { Métrica: 'Leads totales (global)', Valor: stats.totalLeads },
      { Métrica: 'Nuevos hoy (global)', Valor: stats.nuevos },
      { Métrica: 'En calificación (global)', Valor: stats.enCalificacion },
      { Métrica: 'Calificados (global)', Valor: stats.calificados },
      { Métrica: 'Cierres (global)', Valor: stats.cierres },
      { Métrica: 'Conversión a calificado (global)', Valor: `${percentage}%` },
      { Métrica: `Leads en rango (${rangeDays}d)`, Valor: leadsRange.length },
    ];

    const leadsSheet = leadsRange.map((l) => ({
      id: l.id,
      nombre: l.name ?? '',
      telefono: l.phone ?? '',
      estado: l.status ?? '',
      interes: l.property_type ?? '',
      zona: l.zone ?? '',
      fecha: l.created_at ? new Date(l.created_at).toLocaleString('es-MX') : '',
    }));

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Nexova';
    workbook.created = new Date();

    const wsResumen = workbook.addWorksheet('Resumen');
    wsResumen.columns = [
      { header: 'Métrica', key: 'Métrica', width: 34 },
      { header: 'Valor', key: 'Valor', width: 28 },
    ];
    wsResumen.addRows(resumen);
    wsResumen.getRow(1).font = { bold: true };

    const wsLeads = workbook.addWorksheet(`Leads_${rangeDays}d`);
    wsLeads.columns = [
      { header: 'id', key: 'id', width: 18 },
      { header: 'nombre', key: 'nombre', width: 22 },
      { header: 'telefono', key: 'telefono', width: 18 },
      { header: 'estado', key: 'estado', width: 14 },
      { header: 'interes', key: 'interes', width: 16 },
      { header: 'zona', key: 'zona', width: 16 },
      { header: 'fecha', key: 'fecha', width: 22 },
    ];
    wsLeads.addRows(leadsSheet);
    wsLeads.getRow(1).font = { bold: true };
    wsLeads.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: wsLeads.columns.length },
    };

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexova_dashboard_${rangeDays}d.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { title: 'Leads Totales', value: stats.totalLeads, icon: <Users size={18} />, trend: '+12%', up: true },
    { title: 'Nuevos Hoy', value: stats.nuevos, icon: <TrendingUp size={18} />, trend: '+5%', up: true },
    { title: 'Calificados', value: stats.calificados, icon: <TrendingUp size={18} />, trend: `${percentage}%`, up: true },
    { title: 'Cierres', value: stats.cierres, icon: <Building2 size={18} />, trend: '+1', up: true },
  ];

  const embudo = [
    { label: 'Nuevos', value: stats.nuevos, color: 'bg-sky-500', href: '/leads?status=new' },
    { label: 'En calificación', value: stats.enCalificacion, color: 'bg-purple-600', href: '/leads?status=qualifying' },
    { label: 'Calificados', value: stats.calificados, color: 'bg-purple-500', href: '/leads?status=qualified' },
    { label: 'Cierre', value: stats.cierres, color: 'bg-green-500', href: '/leads?status=qualified' },
  ];

  return (
    <DashboardLayout>
      {/* HEADER */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <select
            value={empresaSeleccionada}
            onChange={(e) => setEmpresaSeleccionada(e.target.value)}
            className="bg-[#111827] border border-gray-700 rounded-lg px-4 py-2 text-sm text-white"
          >
            <option value="todas">Todas las empresas</option>
            <option value="vna">VNA World Company</option>
            <option value="gareva">Gareva Zenith</option>
          </select>
          <span className="text-xs text-green-400">● Sistema activo</span>
          <select
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            className="bg-[#111827] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            title="Rango de métricas"
          >
            <option value={7}>7 días</option>
            <option value={30}>30 días</option>
            <option value={90}>90 días</option>
          </select>
          <button
            type="button"
            onClick={exportExcel}
            className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
          >
            <Download size={16} />
            Exportar Excel
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-semibold">Jorge Heredia</p>
            <p className="text-xs text-gray-400">Director</p>
          </div>
          <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-sm font-bold">
            JH
          </div>
        </div>
      </div>

      {/* CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        {cards.map((c, i) => (
          <div key={i} className="bg-gradient-to-br from-[#111827] to-[#0B0B0F] border border-gray-800 hover:border-purple-500/30 hover:shadow-purple-500/10 rounded-2xl p-5 transition-all duration-200">
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-400 text-sm">{c.title}</p>
              {c.icon}
            </div>
            <h2 className="text-3xl font-bold">{loading ? '...' : c.value}</h2>
            <div className="flex items-center gap-1 mt-2 text-xs">
              {c.up ? <TrendingUp size={14} className="text-green-400" /> : <TrendingDown size={14} className="text-red-400" />}
              <span className={c.up ? 'text-green-400' : 'text-red-400'}>{c.trend}</span>
              <span className="text-gray-500 ml-1">vs semana pasada</span>
            </div>
          </div>
        ))}
      </div>

      {/* EMBUDO */}
      <div className="bg-gradient-to-br from-[#111827] to-[#0B0B0F] border border-gray-800 rounded-2xl p-6 mb-8">
        <div className="flex items-center justify-between mb-6 gap-4">
          <h2 className="text-lg font-semibold">Pipeline inmobiliario</h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-400">Conversión a calificado</span>
            <span className="px-2 py-1 rounded-full bg-white/5 border border-gray-800 text-purple-300">
              {loading ? '...' : `${percentage}%`}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {embudo.map((e, i) => (
            <button
              key={i}
              type="button"
              onClick={() => navigate(e.href)}
              className="flex flex-col items-center group"
            >
              <div className={`w-full ${e.color} rounded-xl p-4 text-center mb-2 ring-1 ring-white/0 group-hover:ring-white/20 group-hover:brightness-110 transition`}>
                <p className="text-2xl font-bold">{e.value}</p>
              </div>
              <p className="text-sm text-gray-400 group-hover:text-white transition">{e.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* METRICAS PRO */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-[#111827] to-[#0B0B0F] border border-gray-800 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">Distribución por estado (rango)</h3>
          <div className="space-y-3">
            {['new', 'qualifying', 'qualified', 'unknown'].map((s) => {
              const v = periodStatusCounts[s] || 0;
              const pct = periodStatusCounts.total ? Math.round((v / periodStatusCounts.total) * 100) : 0;
              return (
                <div key={s}>
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                    <span className="capitalize">{s === 'new' ? 'Nuevos' : s === 'qualifying' ? 'En calificación' : s === 'qualified' ? 'Calificados' : 'Otros'}</span>
                    <span className="text-gray-300">{v} · {pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/30 border border-gray-800 overflow-hidden">
                    <div className="h-full bg-purple-600" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-gray-500">Base: {loading ? '...' : `${leadsRange.length} leads (últimos ${rangeDays} días)`}</p>
        </div>

        <div className="bg-gradient-to-br from-[#111827] to-[#0B0B0F] border border-gray-800 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">Top zonas (rango)</h3>
          <div className="space-y-3">
            {(topZonas.length ? topZonas : [{ label: '—', value: 0 }]).map((z) => (
              <div key={z.label} className="flex items-center justify-between text-sm">
                <span className="text-gray-300 truncate pr-3">{z.label}</span>
                <span className="text-gray-400">{z.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#111827] to-[#0B0B0F] border border-gray-800 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">Top interés (rango)</h3>
          <div className="space-y-3">
            {(topTipos.length ? topTipos : [{ label: '—', value: 0 }]).map((t) => (
              <div key={t.label} className="flex items-center justify-between text-sm">
                <span className="text-gray-300 truncate pr-3">{t.label}</span>
                <span className="text-gray-400">{t.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TABLA */}
      <div className="bg-gradient-to-br from-[#111827] to-[#0B0B0F] border border-gray-800 rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4">Leads recientes</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 border-b border-gray-800">
              <th className="text-left py-2">Nombre</th>
              <th className="text-left">Teléfono</th>
              <th className="text-left">Estado</th>
              <th className="text-left">Interés</th>
              <th className="text-left">Zona</th>
              <th className="text-left">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {stats.recientes.map((lead) => (
              <tr
                key={lead.id}
                className="border-b border-gray-800 hover:bg-[#1a1a25] cursor-pointer transition-all duration-200"
                onClick={() => navigate(`/conversations/${lead.id}`)}
              >
                <td className="py-3">{lead.name || 'Sin nombre'}</td>
                <td>{lead.phone}</td>
                <td className="text-purple-400">{lead.status}</td>
                <td className="text-gray-300">{lead.property_type || '—'}</td>
                <td className="text-gray-300">{lead.zone || '—'}</td>
                <td className="text-gray-400 text-xs">{new Date(lead.created_at).toLocaleString('es-MX')}</td>
              </tr>
            ))}
            {stats.recientes.length === 0 && (
              <tr><td colSpan="6" className="py-6 text-center text-gray-500">No hay leads aún</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}