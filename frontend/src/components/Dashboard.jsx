// src/components/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, 
  Settings, 
  Bookmark, 
  Inbox, 
  Trash2, 
  Check, 
  X, 
  Plus, 
  Send, 
  Mail, 
  Calendar, 
  UserPlus, 
  DollarSign, 
  FileText,
  CheckSquare
} from 'lucide-react';

const FOLDERS = [
  { id: 'Urgent', name: '🚨 Urgent', icon: AlertCircle, colorClass: 'urgent' },
  { id: 'Admin Busywork', name: '⚙️ Admin Busywork', icon: Settings, colorClass: 'busywork' },
  { id: 'Important', name: '📌 Important', icon: Bookmark, colorClass: 'important' },
  { id: 'Other', name: '📥 Other', icon: Inbox, colorClass: 'other' },
  { id: 'Junk', name: '🗑️ Junk', icon: Trash2, colorClass: 'junk' },
];

export default function Dashboard() {
  const [activeFolder, setActiveFolder] = useState('Admin Busywork');
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [actions, setActions] = useState([]);
  const [folderCounts, setFolderCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Ingestion Form State
  const [showIngest, setShowIngest] = useState(false);
  const [ingestSender, setIngestSender] = useState('');
  const [ingestSubject, setIngestSubject] = useState('');
  const [ingestBody, setIngestBody] = useState('');

  // Edit draft state
  const [draftReplyText, setDraftReplyText] = useState('');

  // Fetch emails and calculate folder counts
  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch all emails to calculate counts
      const resAll = await fetch('http://localhost:8000/api/emails');
      const dataAll = await resAll.json();
      
      const counts = {
        'Urgent': 0,
        'Admin Busywork': 0,
        'Important': 0,
        'Other': 0,
        'Junk': 0
      };
      
      dataAll.forEach(em => {
        if (!em.is_reviewed && em.category in counts) {
          counts[em.category] += 1;
        }
      });
      setFolderCounts(counts);

      // Fetch emails for the active folder
      const resFolder = await fetch(`http://localhost:8000/api/emails?category=${encodeURIComponent(activeFolder)}`);
      const dataFolder = await resFolder.json();
      setEmails(dataFolder);

      // Auto-select first email if available and selectedEmail is null or not in the new list
      if (dataFolder.length > 0) {
        // Keep selected email if it's still in the list, otherwise select first
        const stillExists = dataFolder.find(e => selectedEmail && e.id === selectedEmail.id);
        if (!stillExists) {
          handleSelectEmail(dataFolder[0]);
        } else {
          // Refresh selected email details
          const refreshed = dataFolder.find(e => e.id === selectedEmail.id);
          setSelectedEmail(refreshed);
        }
      } else {
        setSelectedEmail(null);
        setActions([]);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [activeFolder]);

  const handleSelectEmail = async (email) => {
    setSelectedEmail(email);
    setActions([]);
    setDraftReplyText('');
    
    if (email.category === 'Admin Busywork') {
      try {
        const res = await fetch(`http://localhost:8000/api/emails/${email.id}/actions`);
        const data = await res.json();
        setActions(data);
        if (data.length > 0 && data[0].payload) {
          setDraftReplyText(data[0].payload.proposed_email_draft || '');
        }
      } catch (err) {
        console.error('Error fetching actions:', err);
      }
    }
  };

  const handleCategoryChange = async (emailId, newCategory) => {
    try {
      const res = await fetch(`http://localhost:8000/api/emails/${emailId}/category`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newCategory })
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error('Error updating category:', err);
    }
  };

  const handleMarkReviewed = async (emailId) => {
    try {
      const res = await fetch(`http://localhost:8000/api/emails/${emailId}/reviewed`, {
        method: 'POST'
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error('Error marking as reviewed:', err);
    }
  };

  const handleApproveAction = async (actionId) => {
    setActionLoading(true);
    try {
      // If draftReplyText was modified, we should update the payload draft before approving.
      // But for simplicity in this MVP, we execute. If we had an update endpoint, we'd call it.
      // We will mock approval execution.
      const res = await fetch(`http://localhost:8000/api/actions/${actionId}/approve`, {
        method: 'POST'
      });
      if (res.ok) {
        const resultData = await res.json();
        alert(resultData.result || 'Action approved and executed!');
        fetchAllData();
      }
    } catch (err) {
      console.error('Error approving action:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectAction = async (actionId) => {
    if (!confirm('Are you sure you want to reject this automated proposal?')) return;
    try {
      const res = await fetch(`http://localhost:8000/api/actions/${actionId}/reject`, {
        method: 'POST'
      });
      if (res.ok) {
        fetchAllData();
      }
    } catch (err) {
      console.error('Error rejecting action:', err);
    }
  };

  const handleIngestSubmit = async (e) => {
    e.preventDefault();
    if (!ingestSender || !ingestSubject || !ingestBody) {
      alert('Please fill out all fields.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/emails/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: ingestSender,
          subject: ingestSubject,
          body: ingestBody
        })
      });
      if (res.ok) {
        setIngestSender('');
        setIngestSubject('');
        setIngestBody('');
        setShowIngest(false);
        fetchAllData();
      }
    } catch (err) {
      console.error('Error ingesting email:', err);
    } finally {
      setLoading(false);
    }
  };

  // Helper to get action icon
  const getActionIcon = (type) => {
    switch (type.toLowerCase()) {
      case 'procurement': return <DollarSign className="w-4 h-4 text-emerald-400" />;
      case 'scheduling': return <Calendar className="w-4 h-4 text-blue-400" />;
      case 'onboarding': return <UserPlus className="w-4 h-4 text-purple-400" />;
      default: return <FileText className="w-4 h-4 text-slate-400" />;
    }
  };

  // Preset email templates for the mock ingestion button
  const loadPresetEmail = (type) => {
    if (type === 'procurement') {
      setIngestSender('postdoc.alice@universityhospital.org');
      setIngestSubject('ThermoFisher order request for lab');
      setIngestBody('Hi Dr. McKenzie,\n\nCould we order 3 units of the ThermoFisher culture media plates? The catalog number is #140675, and they are listed at $85.00 each.\n\nAlso, we need 1 bottle of Dulbecco\'s Phosphate Buffered Saline (DPBS), catalog #14190144, which is $42.00.\n\nThank you,\nAlice');
    } else if (type === 'scheduling') {
      setIngestSender('dean.office@universityhospital.org');
      setIngestSubject('Schedule tenure-track lab space review');
      setIngestBody('Dear Dr. McKenzie,\n\nCongratulations on starting your tenure-track position! We need to schedule a 45-minute walkthrough of your lab space next Wednesday to review compliance guidelines. Please let me know what times work for you between 9:00 AM and noon.\n\nBest,\nDean\'s Office');
    } else if (type === 'onboarding') {
      setIngestSender('student.john@university.edu');
      setIngestSubject('Joining lab rotation - John Doe');
      setIngestBody('Dear Dr. McKenzie,\n\nI am excited to start my laboratory rotation next Monday as a new PhD student. Could you send me the list of safety trainings I need to complete before my first day on the bench?\n\nBest regards,\nJohn Doe');
    }
  };

  return (
    <div className="triage-grid">
      {/* 1. Folders Sidebar */}
      <div className="folder-sidebar">
        <h4 style={{ padding: '0 14px 12px 14px', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Triage Folders
        </h4>
        {FOLDERS.map(folder => {
          const IconComponent = folder.icon;
          const count = folderCounts[folder.id] || 0;
          return (
            <div 
              key={folder.id} 
              className={`folder-item ${folder.colorClass} ${activeFolder === folder.id ? 'active' : ''}`}
              onClick={() => setActiveFolder(folder.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <IconComponent className="w-4 h-4" />
                <span>{folder.id}</span>
              </div>
              {count > 0 && <span className="folder-count">{count}</span>}
            </div>
          );
        })}
        
        <div style={{ marginTop: 'auto', padding: '12px' }}>
          <button 
            className="btn-approve" 
            style={{ width: '100%', gap: '6px', padding: '10px', fontSize: '13px' }}
            onClick={() => setShowIngest(!showIngest)}
          >
            <Plus className="w-4 h-4" />
            Ingest Email
          </button>
        </div>
      </div>

      {/* 2. Email List Panel */}
      <div className="email-list-panel">
        <div className="panel-header">
          <span>{activeFolder}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{emails.length} emails</span>
        </div>
        
        <div className="email-items-container">
          {emails.map(email => (
            <div 
              key={email.id} 
              className={`email-item ${selectedEmail && selectedEmail.id === email.id ? 'selected' : ''}`}
              onClick={() => handleSelectEmail(email)}
            >
              {!email.is_reviewed && <div className="unread-dot"></div>}
              <div className="email-item-header">
                <span className="email-sender">{email.sender}</span>
                <span className="email-time">
                  {new Date(email.received_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="email-subject">{email.subject}</div>
              <div className="email-snippet">{email.body}</div>
            </div>
          ))}
          
          {emails.length === 0 && (
            <div className="empty-state">
              <Mail className="empty-icon" />
              <h3>Folder Empty</h3>
              <p>Everything in this folder is caught up!</p>
            </div>
          )}
        </div>
      </div>

      {/* 3. Email Details & Action Center */}
      <div className="email-detail-panel">
        {showIngest ? (
          <div className="glass-panel ingest-card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', fontSize: '18px' }}>Simulate Incoming Email</h3>
            
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button className="btn-table-action" type="button" onClick={() => loadPresetEmail('procurement')}>
                🧪 Load Purchase Req
              </button>
              <button className="btn-table-action" type="button" onClick={() => loadPresetEmail('scheduling')}>
                📅 Load Scheduling Req
              </button>
              <button className="btn-table-action" type="button" onClick={() => loadPresetEmail('onboarding')}>
                🧬 Load Onboarding Req
              </button>
            </div>

            <form onSubmit={handleIngestSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="ingest-grid">
                <div className="ingest-field">
                  <label>Sender Email</label>
                  <input 
                    type="email" 
                    className="ingest-input" 
                    placeholder="student@hospital.org"
                    value={ingestSender}
                    onChange={(e) => setIngestSender(e.target.value)}
                  />
                </div>
                <div className="ingest-field">
                  <label>Subject</label>
                  <input 
                    type="text" 
                    className="ingest-input" 
                    placeholder="Urgent Reagent Request"
                    value={ingestSubject}
                    onChange={(e) => setIngestSubject(e.target.value)}
                  />
                </div>
              </div>
              <div className="ingest-field">
                <label>Email Body</label>
                <textarea 
                  className="ingest-textarea" 
                  placeholder="Paste raw email text here..."
                  value={ingestBody}
                  onChange={(e) => setIngestBody(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" className="btn-ingest">
                  Process Email with Smartin
                </button>
                <button 
                  type="button" 
                  className="btn-reject" 
                  style={{ padding: '10px 16px' }}
                  onClick={() => setShowIngest(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        ) : selectedEmail ? (
          <>
            <div className="email-detail-header">
              <div className="email-detail-subject">{selectedEmail.subject}</div>
              <div className="email-meta-row">
                <div className="meta-sender-info">
                  <div className="sender-avatar">
                    {selectedEmail.sender.substring(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className="detail-sender">{selectedEmail.sender}</div>
                    <div className="detail-recipient">to {selectedEmail.recipient}</div>
                  </div>
                </div>
                <div className="detail-time">
                  {new Date(selectedEmail.received_at).toLocaleDateString()} at{' '}
                  {new Date(selectedEmail.received_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>

            <div className="email-detail-body">{selectedEmail.body}</div>

            {/* Actions Panel */}
            {selectedEmail.category === 'Admin Busywork' && actions.length > 0 && (
              <div className="action-card">
                {actions.map(action => (
                  <div key={action.id}>
                    <div className="action-card-header">
                      <div className="action-badge">
                        {getActionIcon(action.type)}
                        <span>{action.type} Proposal</span>
                      </div>
                      <span className={`action-status-pill ${action.status.toLowerCase()}`}>
                        {action.status}
                      </span>
                    </div>

                    <div className="action-title">
                      Smartin parsed these parameters:
                    </div>

                    {/* Display parsed details based on action type */}
                    <div className="action-details-box">
                      {action.type.toLowerCase() === 'procurement' && action.payload && (
                        <div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">Vendor:</span>
                            <span className="detail-val">{action.payload.vendor || 'Not parsed'}</span>
                          </div>
                          <table className="procurement-items-table">
                            <thead>
                              <tr>
                                <th>Item</th>
                                <th>Catalog #</th>
                                <th>Qty</th>
                                <th>Price</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(action.payload.items || []).map((it, idx) => (
                                <tr key={idx}>
                                  <td>{it.name}</td>
                                  <td>{it.catalog_number || 'N/A'}</td>
                                  <td>{it.quantity}</td>
                                  <td>{it.price ? `$${it.price.toFixed(2)}` : 'N/A'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {action.payload.total_estimated_cost && (
                            <div className="detail-label-value" style={{ marginTop: '12px', fontWeight: 'bold' }}>
                              <span className="detail-lbl">Est. Total Cost:</span>
                              <span className="detail-val text-emerald-400">${action.payload.total_estimated_cost.toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {action.type.toLowerCase() === 'scheduling' && action.payload && (
                        <div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">Meeting Topic:</span>
                            <span className="detail-val">{action.payload.meeting_purpose || 'Tenure-track meeting'}</span>
                          </div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">With:</span>
                            <span className="detail-val">{(action.payload.participants || []).join(', ')}</span>
                          </div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">Times Suggested:</span>
                            <span className="detail-val">{action.payload.proposed_dates_times || 'Next week'}</span>
                          </div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">Duration:</span>
                            <span className="detail-val">{action.payload.duration_minutes || 30} minutes</span>
                          </div>
                        </div>
                      )}

                      {action.type.toLowerCase() === 'onboarding' && action.payload && (
                        <div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">Candidate:</span>
                            <span className="detail-val">{action.payload.candidate_name || 'Lab rotation student'}</span>
                          </div>
                          <div className="detail-label-value">
                            <span className="detail-lbl">Role:</span>
                            <span className="detail-val">{action.payload.role || 'Student'}</span>
                          </div>
                          <div style={{ marginTop: '10px' }}>
                            <span className="detail-lbl" style={{ display: 'block', marginBottom: '4px' }}>Safety Checklists:</span>
                            <ul className="onboarding-list">
                              {(action.payload.checklist || []).map((ch, idx) => (
                                <li key={idx}>
                                  <CheckSquare className="w-3.5 h-3.5 inline mr-2 text-purple-400" style={{ verticalAlign: 'middle' }} />
                                  <span>{ch}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* Fallback details */}
                      {action.type.toLowerCase() !== 'procurement' && action.type.toLowerCase() !== 'scheduling' && action.type.toLowerCase() !== 'onboarding' && (
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                          Custom execution template loaded. Smartin has configured custom variables.
                        </div>
                      )}
                    </div>

                    {/* Email reply draft box */}
                    {action.payload && action.payload.proposed_email_draft && (
                      <div className="draft-container">
                        <div className="draft-label">Proposed Response Draft</div>
                        <textarea 
                          className="draft-textarea"
                          value={draftReplyText}
                          onChange={(e) => setDraftReplyText(e.target.value)}
                        />
                      </div>
                    )}

                    {/* Action buttons */}
                    {action.status === 'Pending' ? (
                      <div className="action-buttons-row">
                        <button 
                          className="btn-approve" 
                          onClick={() => handleApproveAction(action.id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? <div className="loader-spinner"></div> : 'Approve & Execute Automation ⚡'}
                        </button>
                        <button className="btn-reject" onClick={() => handleRejectAction(action.id)}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <div style={{ marginTop: '16px', fontSize: '13px', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
                        <strong>Result:</strong> {action.result}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* If not Admin Busywork, or action was not generated, allow changing folder category or manual archive */}
            <div className="category-change-row">
              <span>Not categorised correctly? Move to:</span>
              <select 
                className="category-select" 
                value={selectedEmail.category}
                onChange={(e) => handleCategoryChange(selectedEmail.id, e.target.value)}
              >
                {FOLDERS.map(f => (
                  <option key={f.id} value={f.id}>{f.id}</option>
                ))}
              </select>

              {!selectedEmail.is_reviewed && (
                <button 
                  className="btn-table-action" 
                  style={{ marginLeft: 'auto', gap: '4px', display: 'flex', alignItems: 'center' }}
                  onClick={() => handleMarkReviewed(selectedEmail.id)}
                >
                  <Check className="w-3.5 h-3.5" /> Mark Reviewed
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="empty-state" style={{ height: '100%' }}>
            <Mail className="empty-icon" style={{ fontSize: '60px' }} />
            <h3>No Email Selected</h3>
            <p>Choose an email from the list to view its contents and automation actions.</p>
          </div>
        )}
      </div>
    </div>
  );
}
