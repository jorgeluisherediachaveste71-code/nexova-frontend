import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DirectorDashboard from './pages/DirectorDashboard';
import Leads from './pages/Leads';
import Conversations from './pages/Conversations';
import CRM from './pages/CRM.jsx';
import Asesores from './pages/Asesores';
import Mapa from './pages/Mapa';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DirectorDashboard />} />
        <Route path="/leads" element={<Leads />} />
        <Route path="/conversations/:leadId" element={<Conversations />} />
        <Route path="/crm" element={<CRM />} />
        <Route path="/asesores" element={<Asesores />} />
        <Route path="/mapa" element={<Mapa />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;