import { useEffect, useState } from 'react';
import { supabase } from '../api/supabaseClient';
import DashboardLayout from '../components/layout/DashboardLayout';

export default function CRM() {
  const [leads, setLeads] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    fetchLeads();
  }, []);

  useEffect(() => {
    if (!selectedLead) return;
    fetchMessages(selectedLead.id);
  }, [selectedLead]);

  async function fetchLeads() {
    const { data } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    setLeads(data || []);
  }

  async function fetchMessages(leadId) {
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .eq('lead_id', leadId)
      .order('created_at', { ascending: true });
    setMessages(data || []);
  }

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-100px)] bg-transparent text-white border border-gray-800 rounded-2xl overflow-hidden">
        <div className="w-80 border-r border-gray-800 overflow-y-auto">
          <h2 className="p-4 font-bold text-lg">Leads</h2>
          {leads.map((lead) => (
            <div
              key={lead.id}
              onClick={() => setSelectedLead(lead)}
              className={`p-4 border-b border-gray-800 cursor-pointer hover:bg-[#1a1a25] transition ${selectedLead?.id === lead.id ? 'bg-purple-900/30 border-l-2 border-l-purple-500' : ''}`}
            >
              <p className="font-semibold">{lead.name || 'Sin nombre'}</p>
              <p className="text-xs text-gray-400">{lead.phone}</p>
            </div>
          ))}
        </div>

        <div className="flex-1 flex flex-col">
          {!selectedLead ? (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              Selecciona un lead para ver la conversación
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-gray-800">
                <h2 className="font-bold">{selectedLead.name || 'Lead'}</h2>
                <p className="text-xs text-gray-400">{selectedLead.phone}</p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => (
                  <div key={msg.id} className={`max-w-xs p-3 rounded-xl text-sm ${msg.role === 'user' ? 'bg-gray-800 text-gray-200' : 'bg-purple-600 text-white ml-auto'}`}>
                    {msg.message}
                  </div>
                ))}
                {messages.length === 0 && (
                  <p className="text-center text-gray-500">Sin mensajes aún</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}