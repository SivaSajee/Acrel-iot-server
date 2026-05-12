import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { fetchDevices, fetchDeviceTypes } from '../api/client.js';

const NAV_LINKS = [
  { to: '/',        label: 'Live Dashboard', icon: '⚡' },
  { to: '/history', label: 'History',        icon: '📈' },
];

export default function Sidebar({ onSelectGateway, selectedGateway }) {
  const [devices,     setDevices]     = useState([]);
  const [deviceTypes, setDeviceTypes] = useState({});

  const loadDevices = async () => {
    try {
      const [devs, types] = await Promise.all([fetchDevices(), fetchDeviceTypes()]);
      setDevices(devs);
      // Build typeId → definition map
      const typeMap = Object.fromEntries(types.map(t => [t.typeId, t]));
      setDeviceTypes(typeMap);
      // Auto-select first device if none selected
      if (!selectedGateway && devs.length > 0) onSelectGateway(devs[0]);
    } catch {}
  };

  useEffect(() => {
    loadDevices();
    const t = setInterval(loadDevices, 15000);
    return () => clearInterval(t);
  }, []);

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-icon">⚡</div>
        <div>
          <div className="brand-name">Acrel IoT</div>
          <div className="brand-sub">Multi-Device Monitor</div>
        </div>
      </div>

      {/* Navigation */}
      <div className="sidebar-section-label">NAVIGATION</div>
      <nav className="sidebar-nav">
        {NAV_LINKS.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      {/* Gateway list */}
      <div className="sidebar-section-label" style={{ marginTop: 24 }}>GATEWAYS</div>
      <div className="sidebar-gateways">
        {devices.length === 0 ? (
          <div style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            No devices found
          </div>
        ) : (
          devices.map(dev => {
            const typeDef = deviceTypes[dev.deviceTypeId];
            const isSelected = selectedGateway?.gatewayId === dev.gatewayId;
            return (
              <button
                key={dev.gatewayId}
                className={`gateway-item ${isSelected ? 'active' : ''}`}
                onClick={() => onSelectGateway(dev)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`dot ${dev.online ? 'dot-green dot-pulse' : ''}`}
                        style={{ background: dev.online ? undefined : 'var(--text-muted)' }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {dev.label || dev.gatewayId}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {dev.gatewayId}
                    </div>
                  </div>
                </div>
                {/* Device type badge */}
                {typeDef && (
                  <div style={{
                    marginTop: 6, fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4,
                    background: (typeDef.color ?? '#3b82f6') + '22',
                    color: typeDef.color ?? '#3b82f6',
                    border: `1px solid ${(typeDef.color ?? '#3b82f6')}44`,
                    borderRadius: 12, padding: '2px 8px',
                  }}>
                    <span>{typeDef.icon}</span>
                    <span>{typeDef.name}</span>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="sidebar-footer">
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>MQTT Broker</div>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>localhost:1883</div>
      </div>
    </aside>
  );
}
