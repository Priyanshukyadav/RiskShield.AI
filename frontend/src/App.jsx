import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DemoTriggerModal from './components/DemoTriggerModal';
import DashboardPage from './pages/DashboardPage';
import IncidentsPage from './pages/IncidentsPage';
import IncidentDetailPage from './pages/IncidentDetailPage';
import SimulatorPage from './pages/SimulatorPage';
import AuditLogPage from './pages/AuditLogPage';

function App() {
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);

  return (
    <Router>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
        <Navbar onOpenDemoModal={() => setIsDemoModalOpen(true)} />

        <div className="flex-1 flex overflow-hidden">
          <Sidebar />

          <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/incidents" element={<IncidentsPage />} />
              <Route path="/incidents/:id" element={<IncidentDetailPage />} />
              <Route path="/simulator" element={<SimulatorPage />} />
              <Route path="/audit" element={<AuditLogPage />} />
            </Routes>
          </main>
        </div>

        <DemoTriggerModal
          isOpen={isDemoModalOpen}
          onClose={() => setIsDemoModalOpen(false)}
          onScenarioTriggered={() => {
            // Optional callback
          }}
        />
      </div>
    </Router>
  );
}

export default App;
