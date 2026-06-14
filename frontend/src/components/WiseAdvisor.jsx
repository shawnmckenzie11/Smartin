// src/components/WiseAdvisor.jsx
import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  "How do I get vendor start-up discounts?",
  "Tips for setting up an NIH R01 lab budget?",
  "Create student rotation onboarding checklist",
  "What do biosafety inspectors look for?"
];

export default function WiseAdvisor() {
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      content: "Hello Dr. McKenzie! I'm Smartin, your virtual Lab Technician & Manager. Since you're setting up your first tenure-track lab at the University Hospital, I'm here to handle the institutional bureaucracy. Need a discount code for ThermoFisher? Drafting a budget justification for an NIH grant? Setting up autoclave logs? Ask away. I've seen it all in my 35 years at the bench." 
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (textToSend) => {
    if (!textToSend.trim()) return;
    
    const newMessages = [...messages, { role: 'user', content: textToSend }];
    setMessages(newMessages);
    setInputText('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages })
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, Doctor. My network connections got crossed. Let me check the Wi-Fi router in the hallway." }]);
      }
    } catch (err) {
      console.error('Error sending message:', err);
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, Doctor. I couldn't reach the server. Let me know if you want me to troubleshoot the local database." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  return (
    <div className="chat-container">
      <div className="chat-banner">
        <div className="advisor-avatar">👨‍🔬</div>
        <div className="advisor-details">
          <h3>Smartin, Lab Technician Emeritus</h3>
          <p>35 Years Experience • Grant & Compliance Specialist • procurement negotiation</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#fbbf24', background: 'rgba(245, 158, 11, 0.08)', padding: '6px 12px', borderRadius: '20px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
          <Sparkles className="w-3.5 h-3.5" />
          <span>Active Advisor Engine</span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-bubble ${msg.role}`}>
            {msg.content}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>Smartin is typing</span>
            <div className="loader-spinner" style={{ width: '12px', height: '12px', borderWidth: '2px' }}></div>
          </div>
        )}
      </div>

      <div className="chat-suggestions">
        {SUGGESTIONS.map((sug, idx) => (
          <button 
            key={idx} 
            className="suggestion-chip"
            onClick={() => sendMessage(sug)}
            disabled={loading}
          >
            {sug}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="chat-input-row">
        <input
          type="text"
          className="chat-input"
          placeholder="Ask Smartin for advice on grants, biosafety, hospital procurement, or student rotation check-lists..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="btn-send" disabled={loading}>
          <Send className="w-4 h-4 inline mr-2" /> Send
        </button>
      </form>
    </div>
  );
}
