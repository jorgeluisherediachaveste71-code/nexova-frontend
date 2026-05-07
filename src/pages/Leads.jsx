import { useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../api/supabaseClient';

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');

  useEffect(() => {
    async function fetchLeads() {
      try {
        let query = supabase.from('leads').select('*').order('created_at', { ascending: false });
        if (status) query = query.eq('status', status);

        const { data, error } = await query;

        if (error) throw error;
        setLeads(data || []);
      } catch (error) {
        console.error('Error cargando leads:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchLeads();
  }, [status]);

  const statusColor = (status) => {
    if (status === 'new') return 'text-blue-400';
    if (status === 'qualifying') return 'text-yellow-400';
    if (status === 'qualified') return 'text-green-400';
    return 'text-gray-400';
  };

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold mb-2">
        Leads{status ? <span className="text-gray-400 text-base font-semibold ml-3">({status})</span> : null}
      </h1>
      <p className="text-gray-400 mb-8">Leads capturados automáticamente desde WhatsApp con IA</p>

      {loading ? (
        <p className="text-gray-400">Cargando leads...</p>
      ) : (
        <div className="bg-[#111] border border-gray-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase tracking-wider">
                <th className="text-left p-4">Lead</th>
                <th className="text-left p-4">Estado</th>
                <th className="text-left p-4">Interés</th>
                <th className="text-left p-4">Zona</th>
                <th className="text-left p-4">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr
                  key={lead.id}
                  className="border-b border-gray-800 hover:bg-[#1a1a1a] cursor-pointer transition"
                  onClick={() => navigate(`/conversations/${lead.id}`)}
                >
                  <td className="p-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-white">{lead.name || 'Sin nombre'}</span>
                      <span className="text-xs text-gray-500">{lead.phone}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${statusColor(lead.status)} bg-white/5`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="p-4 text-gray-300">{lead.property_type || '—'}</td>
                  <td className="p-4 text-gray-300">{lead.zone || '—'}</td>
                  <td className="p-4 text-gray-500 text-xs">{new Date(lead.created_at).toLocaleString('es-MX')}</td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-gray-500">No hay leads aún</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}