import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import { supabase } from '../api/supabaseClient';

export default function Conversations() {
  const { leadId } = useParams();
  const [messages, setMessages] = useState([]);
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchConversation() {
      try {
        const { data: leadData, error: leadError } = await supabase
          .from('leads')
          .select('*')
          .eq('id', leadId)
          .single();

        if (leadError) throw leadError;
        setLead(leadData);

        const { data: convoData, error: convoError } = await supabase
          .from('conversations')
          .select('*')
          .eq('lead_id', leadId)
          .order('created_at', { ascending: true });

        if (convoError) throw convoError;
        setMessages(convoData || []);
      } catch (error) {
        console.error('Error cargando conversación:', error);
      } finally {
        setLoading(false);
      }
    }

    if (leadId) fetchConversation();
  }, [leadId]);

  return (
    <DashboardLayout>
      {loading ? (
        <p className="text-gray-400">Cargando conversación...</p>
      ) : (
        <div className="flex flex-col h-[calc(100vh-100px)]">
          <div className="mb-6 border-b border-gray-800 pb-4">
            <h1 className="text-xl font-semibold text-white">
              {lead?.name || 'Sin nombre'}
            </h1>
            <p className="text-sm text-gray-500">{lead?.phone}</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'assistant' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] px-4 py-3 rounded-2xl text-sm shadow ${msg.role === 'assistant' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-200'}`}>
                  {msg.message}
                  <div className="text-[10px] text-gray-400 mt-2 text-right">
                    {new Date(msg.created_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            {messages.length === 0 && (
              <p className="text-center text-gray-500 mt-10">No hay mensajes aún</p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}