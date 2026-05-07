import { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../api/supabaseClient';

export default function Asesores() {
  const [asesores, setAsesores] = useState([]);
  const [selected, setSelected] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [businessFilter, setBusinessFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);

    const { data: asesoresData } = await supabase
      .from('asesores')
      .select(`*, businesses(name)`);

    const { data: businessesData } = await supabase
      .from('businesses')
      .select('*');

    setAsesores(asesoresData || []);
    setBusinesses(businessesData || []);
    setLoading(false);
  }

  async function selectAsesor(asesor) {
    setSelected(asesor);

    const { data } = await supabase
      .from('lead_assignments')
      .select(`*, leads(name, phone, status)`)
      .eq('asesor_id', asesor.id)
      .order('assigned_at', { ascending: false });

    setAssignments(data || []);
  }

  const filtered =
    businessFilter === 'all'
      ? asesores
      : asesores.filter((a) => a.business_id === businessFilter);

  function statusColor(status) {
    if (status === 'disponible') return 'bg-green-500/20 text-green-400';
    if (status === 'ocupado') return 'bg-yellow-500/20 text-yellow-400';
    return 'bg-gray-500/20 text-gray-400';
  }

  return (
    <DashboardLayout>
      <div className="flex justify-between items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold">Asesores</h1>
          <p className="text-gray-400">Gestión de asesores inmobiliarios</p>
        </div>

        <select
          value={businessFilter}
          onChange={(e) => setBusinessFilter(e.target.value)}
          className="bg-[#111827] border border-gray-700 rounded-xl px-4 py-2"
        >
          <option value="all">Todas las empresas</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-gray-400">Cargando asesores...</p>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 xl:col-span-7 bg-[#111827] rounded-2xl border border-gray-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400">
                  <th className="p-4 text-left">Asesor</th>
                  <th className="p-4 text-left">Estado</th>
                  <th className="p-4 text-left">Zona</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((asesor) => (
                  <tr
                    key={asesor.id}
                    onClick={() => selectAsesor(asesor)}
                    className="border-b border-gray-800 hover:bg-[#1A1F2E] cursor-pointer"
                  >
                    <td className="p-4">
                      <div>
                        <p className="font-semibold">{asesor.name}</p>
                        <p className="text-xs text-gray-500">{asesor.email}</p>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${statusColor(asesor.status)}`}>
                        {asesor.status}
                      </span>
                    </td>

                    <td className="p-4 text-gray-400">{asesor.zone}</td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-gray-500">
                      No hay asesores para este filtro
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="col-span-12 xl:col-span-5 bg-[#111827] rounded-2xl border border-gray-800 p-6">
            {!selected ? (
              <div className="text-gray-500">Selecciona un asesor</div>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">{selected.name}</h2>
                  <p className="text-gray-400">{selected.phone}</p>
                  <p className="text-gray-500 mt-2">Zona: {selected.zone}</p>
                </div>

                <div className="space-y-3">
                  {assignments.map((a) => (
                    <div
                      key={a.id}
                      className="bg-[#0B0B0F] border border-gray-800 rounded-xl p-4"
                    >
                      <div className="flex justify-between gap-3">
                        <div>
                          <p className="font-semibold">{a.leads?.name}</p>
                          <p className="text-xs text-gray-500">{a.leads?.phone}</p>
                        </div>
                        <span className="text-xs text-purple-400">{a.status}</span>
                      </div>
                      {a.assigned_at ? (
                        <p className="text-[11px] text-gray-500 mt-2">
                          {new Date(a.assigned_at).toLocaleString('es-MX')}
                        </p>
                      ) : null}
                    </div>
                  ))}

                  {assignments.length === 0 && (
                    <p className="text-gray-500">Sin asignaciones aún</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
