import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar    from './components/Sidebar.jsx';
import Dashboard  from './pages/Dashboard.jsx';
import History    from './pages/History.jsx';

export default function App() {
  const [selectedDevice, setSelectedDevice] = useState(null);

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar
          selectedGateway={selectedDevice}
          onSelectGateway={setSelectedDevice}
        />
        <main className="main-content">
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  gatewayId={selectedDevice?.gatewayId}
                  deviceTypeId={selectedDevice?.deviceTypeId ?? 'energy_meter_3ph'}
                />
              }
            />
            <Route
              path="/history"
              element={<History gatewayId={selectedDevice?.gatewayId} />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
