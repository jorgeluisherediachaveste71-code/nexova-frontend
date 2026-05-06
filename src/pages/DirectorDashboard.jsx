import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../api/supabaseClient';
import { Users, Building2, TrendingUp, TrendingDown } from 'lucide-react';

export default function DirectorDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState('todas');
  const [stats, setStats] = useState({
    totalLeads: 0,
    nuevos: 0,
    calificados: 0,
    negocios: 0,
    recientes: [],
  });

  useEffect(() => {
    async function fetchData() {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);

      const [
        { count: totalLeads },
        { count: nuevos },
        { count: calificados },
        { count: negocios },
        { data: recientes }
      ] = await Promise.all([
        supabase.from('leads').select('*', { count: 'exact', head: true }),
        supabase.from('leads').select('*', { count: 'exact', head: true }).gte('created_at', hoy.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'qualifying'),
        supabase.from('businesses').select('*', { count: 'exact', head: true }),
        supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(5),
      ]);

      setStats({
        totalLeads: totalLeads || 0,
        nuevos: nuevos || 0,
        calificados: calificados || 0,
        negocios: negocios || 0,
        recientes: recientes || [],
      });

      setLoading(false);
    }

    fetchData();
  }, []);

  const percentage = stats.totalLeads
    ? Math.round((stats.calificados / stats.totalLeads) * 100)
    : 0;

  const cards = [
    { title: 'Leads Totales', value: stats.totalLeads, icon: <Users size={18} />, trend: '+12%', up: true },
    { title: 'Nuevos Hoy', value: stats.nuevos, icon: <TrendingUp size={18} />, trend: '+5%', up: true },
    { title: 'Calificados', value: stats.calificados, icon: <TrendingDown size={18} />, trend: '-2%', up: false },
    { title: 'Negocios', value: stats.negocios, icon: <Building2 size={18} />, trend: '+1', up: true },
  ];

  const embudo = [
    { label: 'Leads', value: stats.totalLeads, color: 'bg-purple-600' },
    { label: 'Calificados', value: stats.calificados, color: 'bg-purple-500' },
    { label: 'Citas', value: 0, color: 'bg-purple-400' },
    { label: 'Ventas', value: 0, color: 'bg-green-500' },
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
        <h2 className="text-lg font-semibold mb-6">Pipeline de ventas</h2>
        <div className="grid grid-cols-4 gap-4">
          {embudo.map((e, i) => (
            <div key={i} className="flex flex-col items-center">
              <div className={`w-full ${e.color} rounded-xl p-4 text-center mb-2`}>
                <p className="text-2xl font-bold">{e.value}</p>
              </div>
              <p className="text-sm text-gray-400">{e.label}</p>
            </div>
          ))}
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
              <th className="text-left">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {stats.recientes.map((lead) => (
              <tr
                key={lead.id}
                className="border-b border-gray-800 hover:bg-[#1a1a25] cursor-pointer transition-all duration-200"
                onClick={() => navigate('/crm')}
              >
                <td className="py-3">{lead.name || 'Sin nombre'}</td>
                <td>{lead.phone}</td>
                <td className="text-purple-400">{lead.status}</td>
                <td className="text-gray-400 text-xs">{new Date(lead.created_at).toLocaleString('es-MX')}</td>
              </tr>
            ))}
            {stats.recientes.length === 0 && (
              <tr><td colSpan="4" className="py-6 text-center text-gray-500">No hay leads aún</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}