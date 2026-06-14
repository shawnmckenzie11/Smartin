// src/components/ProjectHub.jsx
import React, { useState, useEffect } from 'react';
import { Plus, Check, Clock, User, ArrowRight } from 'lucide-react';

export default function ProjectHub() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Task Form states
  const [title, setTitle] = useState('');
  const [project, setProject] = useState('');
  const [assignedTo, setAssignedTo] = useState('Alice');
  const [dueDate, setDueDate] = useState('');

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/tasks');
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await fetch(`http://localhost:8000/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchTasks();
      }
    } catch (err) {
      console.error('Error updating task status:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !project || !dueDate) {
      alert('Task title, Project name, and Due date are required.');
      return;
    }
    try {
      const res = await fetch('http://localhost:8000/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          project,
          assigned_to: assignedTo,
          due_date: dueDate,
          status: 'Pending'
        })
      });
      if (res.ok) {
        setTitle('');
        setProject('');
        setDueDate('');
        setShowAddForm(false);
        fetchTasks();
      }
    } catch (err) {
      console.error('Error creating task:', err);
    }
  };

  // Group tasks by status
  const todoTasks = tasks.filter(t => t.status === 'Pending');
  const progressTasks = tasks.filter(t => t.status === 'In Progress');
  const doneTasks = tasks.filter(t => t.status === 'Completed');

  return (
    <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: '800' }}>📋 PI Lab Operations Board</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Central Command Board. Delegate tasks, schedule ethical approvals, and track experimental cohorts.</p>
        </div>
        <button className="btn-approve" style={{ width: 'auto', padding: '10px 16px', gap: '6px' }} onClick={() => setShowAddForm(!showAddForm)}>
          <Plus className="w-4 h-4" />
          Assign New Task
        </button>
      </div>

      {showAddForm && (
        <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', fontSize: '15px' }}>Configure Lab Task Assignment</h3>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', alignItems: 'flex-end' }}>
            <div className="ingest-field">
              <label>Task Title *</label>
              <input type="text" className="ingest-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Autoclave validation logs" required />
            </div>
            <div className="ingest-field">
              <label>Project / Project Tag *</label>
              <input type="text" className="ingest-input" value={project} onChange={(e) => setProject(e.target.value)} placeholder="e.g. Compliance" required />
            </div>
            <div className="ingest-field">
              <label>Assignee</label>
              <select className="category-select" style={{ height: '40px', fontSize: '13px' }} value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                <option value="Alice">Alice (Postdoc)</option>
                <option value="Bob">Bob (Tech)</option>
                <option value="John">John (PhD Student)</option>
              </select>
            </div>
            <div className="ingest-field">
              <label>Due Date *</label>
              <input type="date" className="ingest-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button type="submit" className="btn-ingest" style={{ width: 'auto', padding: '10px 24px' }}>Assign</button>
              <button type="button" className="btn-reject" style={{ padding: '10px 16px' }} onClick={() => setShowAddForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading && tasks.length === 0 ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
          <div className="loader-spinner"></div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', alignItems: 'flex-start' }}>
          
          {/* Column 1: TODO */}
          <div className="glass-panel" style={{ padding: '16px', background: 'rgba(12, 15, 26, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>📌 TODO</span>
              <span className="folder-count" style={{ background: 'rgba(255,255,255,0.05)' }}>{todoTasks.length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {todoTasks.map(t => (
                <div key={t.id} className="glass-panel" style={{ padding: '14px', background: 'var(--bg-card-solid)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '9px', fontWeight: 'bold', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-indigo)', padding: '2px 6px', borderRadius: '4px' }}>
                      {t.project}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock className="w-3 h-3" /> {t.due_date}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '13px', color: 'white', fontWeight: '600', marginBottom: '10px', lineHeight: '1.4' }}>{t.title}</h4>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '8px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <User className="w-3.5 h-3.5" /> Assigned: {t.assigned_to}
                    </span>
                    <button className="btn-table-action" style={{ padding: '4px 8px' }} onClick={() => handleStatusChange(t.id, 'In Progress')}>
                      Start <ArrowRight className="w-3 h-3 inline ml-1" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: IN PROGRESS */}
          <div className="glass-panel" style={{ padding: '16px', background: 'rgba(12, 15, 26, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#fbbf24' }}>⚙️ IN PROGRESS</span>
              <span className="folder-count" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>{progressTasks.length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {progressTasks.map(t => (
                <div key={t.id} className="glass-panel" style={{ padding: '14px', background: 'var(--bg-card-solid)', border: '1px solid rgba(245, 158, 11, 0.1)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '9px', fontWeight: 'bold', background: 'rgba(245, 158, 11, 0.1)', color: '#fbbf24', padding: '2px 6px', borderRadius: '4px' }}>
                      {t.project}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock className="w-3 h-3" /> {t.due_date}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '13px', color: 'white', fontWeight: '600', marginBottom: '10px', lineHeight: '1.4' }}>{t.title}</h4>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '8px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <User className="w-3.5 h-3.5" /> Assigned: {t.assigned_to}
                    </span>
                    <button className="btn-table-action" style={{ padding: '4px 8px', borderColor: 'var(--color-busywork)', color: 'var(--color-busywork)' }} onClick={() => handleStatusChange(t.id, 'Completed')}>
                      Complete <Check className="w-3.5 h-3.5 inline ml-1" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: DONE */}
          <div className="glass-panel" style={{ padding: '16px', background: 'rgba(12, 15, 26, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--color-busywork)' }}>✅ COMPLETED</span>
              <span className="folder-count" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--color-busywork)' }}>{doneTasks.length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {doneTasks.map(t => (
                <div key={t.id} className="glass-panel" style={{ padding: '14px', background: 'var(--bg-card-solid)', opacity: 0.7 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '9px', fontWeight: 'bold', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-busywork)', padding: '2px 6px', borderRadius: '4px' }}>
                      {t.project}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      Completed
                    </span>
                  </div>
                  <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)', textDecoration: 'line-through', fontWeight: '500', marginBottom: '10px', lineHeight: '1.4' }}>{t.title}</h4>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '8px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <User className="w-3.5 h-3.5" /> Assigned: {t.assigned_to}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
