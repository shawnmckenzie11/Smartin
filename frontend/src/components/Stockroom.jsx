// src/components/Stockroom.jsx
import React, { useState, useEffect } from 'react';
import { Minus, Plus, Search, Package, AlertTriangle } from 'lucide-react';

export default function Stockroom() {
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchStock = async () => {
    setLoading(true);
    try {
      // Re-use inventory items but filter for stock room (Received status)
      const res = await fetch('http://localhost:8000/api/inventory');
      const data = await res.json();
      setItems(data);
    } catch (err) {
      console.error('Error fetching stock:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, []);

  const handleQtyChange = async (itemId, change) => {
    try {
      const res = await fetch(`http://localhost:8000/api/inventory/${itemId}/quantity`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ change })
      });
      if (res.ok) {
        // Optimistic UI update or quick fetch
        const updated = await res.json();
        setItems(prev => prev.map(item => item.id === itemId ? updated.item : item));
      }
    } catch (err) {
      console.error('Error updating quantity:', err);
    }
  };

  const filteredItems = items.filter(item => {
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.vendor.toLowerCase().includes(q) ||
      (item.catalog_number && item.catalog_number.toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: '800' }}>📱 Stockroom Inventory</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>iPad Touch Screen Interface. Increment/decrement physical reagent stocks directly at the bench.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '8px 12px', width: '300px' }}>
          <Search className="w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search catalog or reagent..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ background: 'transparent', border: 'none', color: 'white', width: '100%', outline: 'none', fontSize: '13px' }}
          />
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
          <div className="loader-spinner"></div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
          {filteredItems.map(item => {
            const isLowStock = item.quantity <= 2;
            return (
              <div 
                key={item.id} 
                className="glass-panel" 
                style={{ 
                  padding: '20px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justifyContent: 'space-between',
                  border: isLowStock ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid var(--border-glass)',
                  background: isLowStock ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.02) 0%, rgba(18, 22, 36, 0.8) 100%)' : 'var(--bg-card)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {item.vendor}
                    </span>
                    {isLowStock && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#fbbf24', fontWeight: '700', textTransform: 'uppercase' }}>
                        <AlertTriangle className="w-3 h-3" /> Low Stock
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'white', marginBottom: '8px', lineHeight: '1.4' }}>
                    {item.name}
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace', marginBottom: '16px' }}>
                    Cat #: {item.catalog_number || 'N/A'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px', background: 'rgba(0,0,0,0.2)', padding: '8px 12px', borderRadius: '10px' }}>
                  <button 
                    className="btn-table-action" 
                    style={{ padding: '12px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    onClick={() => handleQtyChange(item.id, -1)}
                  >
                    <Minus className="w-4 h-4 text-slate-200" />
                  </button>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ fontSize: '20px', fontWeight: '800', color: 'white' }}>{item.quantity}</span>
                    <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>In Stock</span>
                  </div>
                  <button 
                    className="btn-table-action" 
                    style={{ padding: '12px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    onClick={() => handleQtyChange(item.id, 1)}
                  >
                    <Plus className="w-4 h-4 text-slate-200" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <Package className="empty-icon" />
              <h3>No Reagents Found</h3>
              <p>Try searching for a different vendor or catalog item name.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
