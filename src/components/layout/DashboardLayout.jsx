import { useNavigate } from 'react-router-dom';

export default function DashboardLayout({ children }) {
  const navigate = useNavigate();

  return (
    <div className="flex h-screen bg-[#0B0B0F] text-white">
      <aside className="w-64 bg-black/60 backdrop-blur border-r border-gray-800 p-6 flex flex-col justify-between">
        <div>
          <h1 className="text-2xl font-bold text-purple-500 mb-10 cursor-pointer" onClick={() => navigate('/')}>
            NEXOVA
          </h1>
          <nav className="space-y-4 text-gray-400">
            <button onClick={() => navigate('/')} className="block w-full text-left hover:text-white transition">Dashboard</button>
            <button onClick={() => navigate('/leads')} className="block w-full text-left hover:text-white transition">Leads</button>
            <button onClick={() => navigate('/crm')} className="block w-full text-left hover:text-white transition">Conversaciones</button>
            <button onClick={() => navigate('/asesores')} className="block w-full text-left hover:text-white transition">Asesores</button>
            <button onClick={() => navigate('/mapa')} className="block w-full text-left hover:text-white transition">Mapa</button>
          </nav>
        </div>
        <div className="text-xs text-gray-500">v1.0 — AI CRM</div>
      </aside>
      <main className="flex-1 p-8 overflow-auto">
        {children}
      </main>
    </div>
  );
}