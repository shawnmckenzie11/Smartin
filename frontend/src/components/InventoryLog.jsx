// src/components/InventoryLog.jsx
import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Check } from 'lucide-react';

export default function InventoryLog() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [vendor, setVendor] = useState('');
  const [catalogNumber, setCatalogNumber] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState('');

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/inventory');
      const data = await res.json();
      setItems(data);
    } catch (err) {
      console.error('Error fetching inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleStatusChange = async (itemId, newStatus) => {
    try {
      const res = await fetch(`http://localhost:8000/api/inventory/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchInventory();
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !vendor) {
      alert('Item Name and Vendor are required.');
      return;
    }
    try {
      const res = await fetch('http://localhost:8000/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          vendor,
          catalog_number: catalogNumber || null,
          quantity: parseInt(quantity) || 1,
          price: price ? parseFloat(price) : null,
          status: 'Draft'
        })
      });
      if (res.ok) {
        setName('');
        setVendor('');
        setCatalogNumber('');
        setQuantity(1);
        setPrice('');
        setShowAddForm(false);
        fetchInventory();
      }
    } catch (err) {
      console.error('Error creating inventory item:', err);
    }
  };

  return (
    <div className="inventory-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: '800' }}>Lab Procurement & Order Log</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Tracks materials, cell culture reagents, and equipment purchases approved by Smartin.</p>
        </div>
        <button className="btn-approve" style={{ width: 'auto', padding: '10px 16px', gap: '6px' }} onClick={() => setShowAddForm(!showAddForm)}>
          <Plus className="w-4 h-4" />
          Add Manual Order
        </button>
      </div>

      {showAddForm && (
        <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '16px', fontSize: '16px' }}>Add Order Request</h3>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div className="ingest-field">
              <label>Item Name *</label>
              <input type="text" className="ingest-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. DMEM High Glucose Media" required />
            </div>
            <div className="ingest-field">
              <label>Vendor *</label>
              <input type="text" className="ingest-input" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="e.g. ThermoFisher" required />
            </div>
            <div className="ingest-field">
              <label>Catalog #</label>
              <input type="text" className="ingest-input" value={catalogNumber} onChange={(e) => setCatalogNumber(e.target.value)} placeholder="e.g. 11965092" />
            </div>
            <div className="ingest-field">
              <label>Quantity</label>
              <input type="number" min="1" className="ingest-input" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="ingest-field">
              <label>Unit Price ($)</label>
              <input type="number" step="0.01" className="ingest-input" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 64.50" />
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
              <button type="submit" className="btn-ingest" style={{ flex: 1, height: '40px' }}>Save Order</button>
              <button type="button" className="btn-reject" style={{ flex: 1, height: '40px', padding: '0' }} onClick={() => setShowAddForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-card">
        {loading && items.length === 0 ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
            <div className="loader-spinner"></div>
          </div>
        ) : items.length > 0 ? (
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Vendor</th>
                <th>Catalog #</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th>Requested By</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td style={{ fontWeight: '500' }}>{item.name}</td>
                  <td>{item.vendor}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{item.catalog_number || 'N/A'}</td>
                  <td>{item.quantity}</td>
                  <td>{item.price ? `$${item.price.toFixed(2)}` : 'N/A'}</td>
                  <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                    {item.price ? `$${(item.price * item.quantity).toFixed(2)}` : 'N/A'}
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.requested_by || 'Manual'}</td>
                  <td>
                    <span className={`badge-status ${item.status.toLowerCase()}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="inventory-actions">
                    {item.status === 'Draft' && (
                      <button className="btn-table-action" onClick={() => handleStatusChange(item.id, 'Ordered')}>
                        Place Order
                      </button>
                    )}
                    {item.status === 'Ordered' && (
                      <button className="btn-table-action" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-busywork)' }} onClick={() => handleStatusChange(item.id, 'Received')}>
                        <Check className="w-3 h-3" /> Mark Received
                      </button>
                    )}
                    {item.status === 'Received' && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Completed {item.ordered_at ? new Date(item.ordered_at).toLocaleDateString() : ''}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <ShoppingCart className="empty-icon" />
            <h3>No Orders Placed</h3>
            <p>Approved procurement emails or manual items will show up here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
