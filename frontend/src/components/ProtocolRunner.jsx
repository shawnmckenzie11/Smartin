// src/components/ProtocolRunner.jsx
import React, { useState, useEffect } from 'react';
import { Play, RotateCcw, Check, Square, Clipboard, Clock } from 'lucide-react';

export default function ProtocolRunner() {
  const [protocols, setProtocols] = useState([]);
  const [activeProtocol, setActiveProtocol] = useState(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState({});
  const [loading, setLoading] = useState(false);

  // Timer states
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerIsRunning, setTimerIsRunning] = useState(false);

  useEffect(() => {
    const fetchProtocols = async () => {
      setLoading(true);
      try {
        const res = await fetch('http://localhost:8000/api/protocols');
        const data = await res.json();
        setProtocols(data);
      } catch (err) {
        console.error('Error fetching protocols:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProtocols();
  }, []);

  // Timer ticking logic
  useEffect(() => {
    let interval = null;
    if (timerIsRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerIsRunning) {
      setTimerIsRunning(false);
      alert(`⏱️ Timer Complete: Step ${currentStepIndex + 1} of "${activeProtocol.name}" finished!`);
    }
    return () => clearInterval(interval);
  }, [timerIsRunning, timerSeconds]);

  const handleStartProtocol = (proto) => {
    setActiveProtocol(proto);
    setCurrentStepIndex(0);
    setCompletedSteps({});
    setTimerIsRunning(false);
    
    // Initialize first step timer if it exists
    const firstStepTimer = proto.timers ? proto.timers[0] : 0;
    setTimerSeconds(firstStepTimer || 0);
  };

  const handleStepSelect = (idx) => {
    setCurrentStepIndex(idx);
    setTimerIsRunning(false);
    const stepTimer = activeProtocol.timers ? activeProtocol.timers[idx] : 0;
    setTimerSeconds(stepTimer || 0);
  };

  const handleCompleteStep = (idx) => {
    setCompletedSteps(prev => ({ ...prev, [idx]: true }));
    if (idx === activeProtocol.steps.length - 1) {
      alert("🎉 Protocol Complete! Excellent benchmarking.");
      setActiveProtocol(null);
    } else {
      // Advance to next step
      handleStepSelect(idx + 1);
    }
  };

  // Format seconds into MM:SS
  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: activeProtocol ? '350px 1fr' : '1fr', flex: 1, overflow: 'hidden' }}>
      
      {/* List view (if no active protocol running, or left side panel if active) */}
      <div style={{ borderRight: activeProtocol ? '1px solid var(--border-glass)' : 'none', padding: '24px', overflowY: 'auto' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: '800', marginBottom: '8px' }}>
          🧬 Lab Protocol Companion
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '24px' }}>
          Select a standard operating procedure (SOP) to guide experiments at the bench.
        </p>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '24px' }}>
            <div className="loader-spinner"></div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {protocols.map(p => (
              <div 
                key={p.id} 
                className={`glass-panel glass-panel-hover ${activeProtocol && activeProtocol.id === p.id ? 'active' : ''}`}
                style={{ 
                  padding: '16px', 
                  cursor: 'pointer',
                  border: activeProtocol && activeProtocol.id === p.id ? '1px solid var(--accent-indigo)' : '1px solid var(--border-glass)',
                  background: activeProtocol && activeProtocol.id === p.id ? 'rgba(99, 102, 241, 0.04)' : 'var(--bg-card)'
                }}
                onClick={() => handleStartProtocol(p)}
              >
                <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'white', marginBottom: '6px' }}>{p.name}</h3>
                <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{p.description}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clipboard className="w-3.5 h-3.5" /> {p.steps ? p.steps.length : 0} steps
                  </span>
                  {p.timers && p.timers.some(t => t > 0) && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock className="w-3.5 h-3.5" /> Timed protocol
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Protocol execution dashboard */}
      {activeProtocol && (
        <div style={{ padding: '32px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '24px', background: 'rgba(10, 12, 22, 0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-glass)', paddingBottom: '20px' }}>
            <div>
              <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--accent-purple)', textTransform: 'uppercase', tracking: '0.5px' }}>
                Active Bench Routine
              </span>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: '800', marginTop: '4px', color: 'white' }}>
                {activeProtocol.name}
              </h1>
            </div>
            <button className="btn-reject" style={{ padding: '8px 14px' }} onClick={() => setActiveProtocol(null)}>
              Exit Experiment
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px' }}>
            {/* Steps panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
                Procedure Checklist
              </h3>
              {activeProtocol.steps.map((step, idx) => {
                const isActive = currentStepIndex === idx;
                const isCompleted = completedSteps[idx];
                return (
                  <div 
                    key={idx}
                    className="glass-panel"
                    style={{ 
                      padding: '16px',
                      display: 'flex',
                      gap: '16px',
                      alignItems: 'center',
                      border: isActive ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border-glass)',
                      background: isActive ? 'rgba(99, 102, 241, 0.05)' : isCompleted ? 'rgba(255,255,255,0.01)' : 'var(--bg-card)',
                      opacity: isCompleted ? 0.6 : 1,
                      cursor: 'pointer'
                    }}
                    onClick={() => handleStepSelect(idx)}
                  >
                    <button 
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleCompleteStep(idx); }}
                      style={{ 
                        background: isCompleted ? 'var(--color-busywork)' : 'transparent',
                        border: isCompleted ? 'none' : '2px solid var(--border-glass)',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      {isCompleted && <Check className="w-3.5 h-3.5 text-slate-900" />}
                    </button>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: '10px', color: isActive ? 'var(--accent-indigo)' : 'var(--text-muted)', fontWeight: 'bold' }}>
                        STEP {idx + 1}
                      </span>
                      <p style={{ fontSize: '13.5px', color: isActive ? 'white' : 'var(--text-secondary)', fontWeight: isActive ? '600' : 'normal', marginTop: '2px' }}>
                        {step}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Timers / Active step summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Active Step Panel */}
              <div className="glass-panel" style={{ padding: '20px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <h3 style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px' }}>
                  Current Step
                </h3>
                <div style={{ fontSize: '14px', fontWeight: '600', color: 'white', lineHeight: '1.5', marginBottom: '16px' }}>
                  {activeProtocol.steps[currentStepIndex]}
                </div>
                
                {!completedSteps[currentStepIndex] && (
                  <button 
                    className="btn-approve" 
                    style={{ width: '100%', padding: '10px' }}
                    onClick={() => handleCompleteStep(currentStepIndex)}
                  >
                    <Check className="w-4 h-4" /> Done, Next Step
                  </button>
                )}
              </div>

              {/* Digital Countdown Timer */}
              {activeProtocol.timers && activeProtocol.timers[currentStepIndex] > 0 && (
                <div className="glass-panel" style={{ padding: '20px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.02) 0%, rgba(10, 12, 22, 0.9) 100%)' }}>
                  <h3 style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <Clock className="w-3.5 h-3.5 text-indigo-400" /> In-Lab Timer
                  </h3>
                  <div style={{ fontSize: '44px', fontWeight: '800', fontFamily: 'monospace', letterSpacing: '2px', color: 'white', margin: '12px 0' }}>
                    {formatTime(timerSeconds)}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      className="btn-approve" 
                      style={{ 
                        flex: 1, 
                        background: timerIsRunning ? 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)' : 'var(--accent-gradient)',
                        color: timerIsRunning ? '#0c0e17' : 'white',
                        padding: '10px'
                      }}
                      onClick={() => setTimerIsRunning(!timerIsRunning)}
                    >
                      {timerIsRunning ? 'Pause' : 'Start Timer'}
                    </button>
                    <button 
                      className="btn-table-action" 
                      style={{ padding: '10px 14px' }}
                      onClick={() => { setTimerIsRunning(false); setTimerSeconds(activeProtocol.timers[currentStepIndex]); }}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
