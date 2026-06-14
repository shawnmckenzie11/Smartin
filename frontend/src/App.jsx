// src/App.jsx
import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import InventoryLog from './components/InventoryLog';
import WiseAdvisor from './components/WiseAdvisor';
import Stockroom from './components/Stockroom';
import ProtocolRunner from './components/ProtocolRunner';
import ProjectHub from './components/ProjectHub';
import { 
  Mail, 
  ShoppingCart, 
  MessageSquare, 
  Sparkles, 
  Package, 
  Play, 
  Clipboard, 
  Users 
} from 'lucide-react';

export default function App() {
  const [role, setRole] = useState('pi'); // 'pi' or 'member'
  const [activeTab, setActiveTab] = useState('triage');

  const handleRoleToggle = (newRole) => {
    setRole(newRole);
    if (newRole === 'pi') {
      setActiveTab('triage');
    } else {
      setActiveTab('stockroom');
    }
  };

  return (
    <div className="app-container">
      {/* 1. Sidebar Navigation */}
      <div className="nav-sidebar">
        <div className="app-logo">
          <Sparkles className="w-6 h-6 text-indigo-400" />
          <span>Smartin</span>
        </div>

        {/* Role Switcher Widget */}
        <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-glass)', borderRadius: '10px', padding: '10px', marginBottom: '24px' }}>
          <div style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Users className="w-3.5 h-3.5" />
            <span>Select Workspace Role</span>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button 
              style={{ 
                flex: 1, 
                padding: '6px', 
                fontSize: '11px', 
                fontWeight: '700', 
                borderRadius: '6px', 
                border: 'none', 
                cursor: 'pointer',
                background: role === 'pi' ? 'var(--accent-gradient)' : 'transparent',
                color: role === 'pi' ? 'white' : 'var(--text-secondary)'
              }}
              onClick={() => handleRoleToggle('pi')}
            >
              PI Mode
            </button>
            <button 
              style={{ 
                flex: 1, 
                padding: '6px', 
                fontSize: '11px', 
                fontWeight: '700', 
                borderRadius: '6px', 
                border: 'none', 
                cursor: 'pointer',
                background: role === 'member' ? 'var(--accent-gradient)' : 'transparent',
                color: role === 'member' ? 'white' : 'var(--text-secondary)'
              }}
              onClick={() => handleRoleToggle('member')}
            >
              Bench iPad
            </button>
          </div>
        </div>

        {/* Dynamic Navigation Menu */}
        <div className="nav-menu">
          {role === 'pi' ? (
            <>
              <button 
                className={`nav-item ${activeTab === 'triage' ? 'active' : ''}`}
                onClick={() => setActiveTab('triage')}
              >
                <Mail className="w-4 h-4" />
                <span>Email Triage</span>
              </button>
              
              <button 
                className={`nav-item ${activeTab === 'procurement' ? 'active' : ''}`}
                onClick={() => setActiveTab('procurement')}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Procurement Log</span>
              </button>

              <button 
                className={`nav-item ${activeTab === 'hub' ? 'active' : ''}`}
                onClick={() => setActiveTab('hub')}
              >
                <Clipboard className="w-4 h-4" />
                <span>PI Project Hub</span>
              </button>
            </>
          ) : (
            <>
              <button 
                className={`nav-item ${activeTab === 'stockroom' ? 'active' : ''}`}
                onClick={() => setActiveTab('stockroom')}
              >
                <Package className="w-4 h-4" />
                <span>Stockroom Stock</span>
              </button>
              
              <button 
                className={`nav-item ${activeTab === 'runner' ? 'active' : ''}`}
                onClick={() => setActiveTab('runner')}
              >
                <Play className="w-4 h-4" />
                <span>Protocol Runner</span>
              </button>

              <button 
                className={`nav-item ${activeTab === 'hub' ? 'active' : ''}`}
                onClick={() => setActiveTab('hub')}
              >
                <Clipboard className="w-4 h-4" />
                <span>My Todo List</span>
              </button>
            </>
          )}

          <button 
            className={`nav-item ${activeTab === 'advisor' ? 'active' : ''}`}
            onClick={() => setActiveTab('advisor')}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Wise Tech Chat</span>
          </button>
        </div>

        {/* User Profile */}
        <div className="sidebar-footer">
          <div className="pi-profile">
            <div className="pi-avatar" style={{ background: role === 'pi' ? 'var(--accent-gradient)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
              {role === 'pi' ? 'SM' : 'LM'}
            </div>
            <div className="pi-info">
              <span className="pi-name">{role === 'pi' ? 'Dr. McKenzie' : 'Lab Member'}</span>
              <span className="pi-role">{role === 'pi' ? 'Tenure-track PI' : 'Student / Postdoc'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main content viewport */}
      <div className="main-content">
        <div className="view-header">
          <h1 className="view-title">
            {activeTab === 'triage' && '📨 Intelligent Email Triage'}
            {activeTab === 'procurement' && '📋 Laboratory Purchase Orders'}
            {activeTab === 'hub' && (role === 'pi' ? '📋 PI Lab Operations Board' : '📋 Assigned Todo Items')}
            {activeTab === 'advisor' && '💬 Smartin Lab Tech Advisor'}
            {activeTab === 'stockroom' && '📱 Stockroom Inventory Editor'}
            {activeTab === 'runner' && '🧬 Protocol Bench Checklist'}
          </h1>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'rgba(255, 255, 255, 0.03)', padding: '5px 12px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            Biomedical Sciences Lab OS
          </span>
        </div>

        {/* View content routing */}
        {activeTab === 'triage' && <Dashboard />}
        {activeTab === 'procurement' && <InventoryLog />}
        {activeTab === 'hub' && <ProjectHub />}
        {activeTab === 'advisor' && <WiseAdvisor />}
        {activeTab === 'stockroom' && <Stockroom />}
        {activeTab === 'runner' && <ProtocolRunner />}
      </div>
    </div>
  );
}
