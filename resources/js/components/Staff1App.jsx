import React, { useState, useEffect } from 'react';

const Staff1App = () => {
  const [activeSection, setActiveSection] = useState('inventory');
  const [inventory, setInventory] = useState([]);
  const [responders, setResponders] = useState([]);
  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [currentNotification, setCurrentNotification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNotificationsMenu, setShowNotificationsMenu] = useState(false);

  // Poll for notifications
  useEffect(() => {
    const pollNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        setNotifications(data);

        // Check for unread event alerts
        const readIds = JSON.parse(localStorage.getItem('readNotifications') || '[]');
        const unreadAlerts = data.filter(n => n.type === 'event_alert' && !readIds.includes(n.id));
        
        if (unreadAlerts.length > 0) {
          setCurrentNotification(unreadAlerts[0]);
          setShowNotificationModal(true);
        }
      } catch (err) {
        console.error('Failed to poll notifications', err);
      }
    };
    
    pollNotifications();
    const interval = setInterval(pollNotifications, 10000); // 10s poll
    return () => clearInterval(interval);
  }, []);

  const dismissNotification = () => {
    if (currentNotification) {
      const readIds = JSON.parse(localStorage.getItem('readNotifications') || '[]');
      if (!readIds.includes(currentNotification.id)) {
        readIds.push(currentNotification.id);
        localStorage.setItem('readNotifications', JSON.stringify(readIds));
      }
    }
    setShowNotificationModal(false);
    setCurrentNotification(null);
  };

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ id: null, name: '', item_condition: 'New', category: 'Medical Supplies', quantity: 0, threshold: 10 });
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventFormData, setEventFormData] = useState({ id: null, title: '', description: '', location: '', event_date: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, resRes, eventRes] = await Promise.all([
        fetch('/api/inventory'),
        fetch('/api/responders'),
        fetch('/api/post_events')
      ]);
      const invData = await invRes.json();
      const resData = await resRes.json();
      const eventData = await eventRes.json();
      
      setInventory(invData);
      setResponders(resData);
      setEvents(eventData);
    } catch (err) {
      setError('Failed to fetch data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    try {
      const method = formData.id ? 'PUT' : 'POST';
      const url = formData.id ? `/api/inventory/${formData.id}` : '/api/inventory';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        setShowForm(false);
        setFormData({ id: null, name: '', item_condition: 'New', category: 'Medical Supplies', quantity: 0, threshold: 10 });
        fetchData();
      } else {
        alert('Failed to save item');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving item');
    }
  };

  const handleDeleteItem = async (id) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      const res = await fetch(`/api/inventory/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const editItem = (item) => {
    setFormData(item);
    setShowForm(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    try {
      const method = eventFormData.id ? 'PUT' : 'POST';
      const url = eventFormData.id ? `/api/post_events/${eventFormData.id}` : '/api/post_events';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(eventFormData)
      });
      
      if (res.ok) {
        setShowEventForm(false);
        setEventFormData({ id: null, title: '', description: '', location: '', event_date: '' });
        fetchData(); // This will trigger the global notification via API implicitly!
      } else {
        alert('Failed to save event');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving event');
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
      const res = await fetch(`/api/post_events/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    } catch (err) { console.error(err); }
  };

  const editEvent = (item) => {
    const formattedDate = item.event_date ? new Date(item.event_date).toISOString().slice(0,16) : '';
    setEventFormData({...item, event_date: formattedDate});
    setShowEventForm(true);
  };

  const exportToCSV = () => {
    if (inventory.length === 0) return;
    const headers = ['ID', 'Item Name', 'Condition', 'Category', 'Quantity', 'Threshold', 'Status'];
    const rows = inventory.map(i => [i.id, `"${i.name}"`, i.item_condition, i.category, i.quantity, i.threshold, i.status]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `inventory_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const lowStockItems = inventory.filter(i => i.status === 'Low Stock' || i.status === 'Out of Stock');

  const renderInventory = () => (
    <div className="module-container">
      <div className="action-bar">
        <h3>Assets & Supplies</h3>
        <div>
          <button className="btn-primary" onClick={() => { setFormData({ id: null, name: '', item_condition: 'New', category: 'Medical Supplies', quantity: 0, threshold: 10 }); setShowForm(true); }}>
            + Add New Item
          </button>
          <button className="btn-secondary" style={{marginLeft: '10px'}} onClick={exportToCSV}>
            📥 Export CSV Report
          </button>
        </div>
      </div>

      {showForm && (
        <div className="form-card">
          <h4>{formData.id ? 'Edit Item' : 'Add New Item'}</h4>
          <form onSubmit={handleSaveItem}>
            <div className="form-grid">
              <div className="form-group">
                <label>Item Name</label>
                <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                  <option value="Medical Supplies">Medical Supplies</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Vehicles">Vehicles</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Condition</label>
                <select value={formData.item_condition} onChange={e => setFormData({...formData, item_condition: e.target.value})}>
                  <option value="New">New</option>
                  <option value="Used">Used</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
              <div className="form-group">
                <label>Quantity</label>
                <input type="number" required min="0" value={formData.quantity} onChange={e => setFormData({...formData, quantity: parseInt(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label>Low Stock Threshold</label>
                <input type="number" required min="0" value={formData.threshold} onChange={e => setFormData({...formData, threshold: parseInt(e.target.value) || 0})} />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary">Save Item</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Item Name</th>
              <th>Condition</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Threshold</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {inventory.length === 0 ? (
              <tr><td colSpan="7" className="text-center">No inventory items found.</td></tr>
            ) : inventory.map(item => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td><strong>{item.name}</strong></td>
                <td><span className="badge" style={{background: 'rgba(255,255,255,0.1)', color: '#e2e8f0'}}>{item.item_condition}</span></td>
                <td><span className="badge category-badge">{item.category}</span></td>
                <td><strong style={{ fontSize: '1.1em' }}>{item.quantity}</strong></td>
                <td>{item.threshold}</td>
                <td>
                  <span className={`badge ${item.status === 'Available' ? 'badge-success' : item.status === 'Low Stock' ? 'badge-warning' : 'badge-danger'}`}>
                    {item.status}
                  </span>
                </td>
                <td>
                  <button className="btn-icon" onClick={() => editItem(item)}>✏️</button>
                  <button className="btn-icon delete" onClick={() => handleDeleteItem(item.id)}>🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAlerts = () => (
    <div className="module-container">
      <h3>Low Stock Alerts</h3>
      <p className="subtitle">Items below minimum threshold requiring immediate restocking.</p>
      
      {lowStockItems.length === 0 ? (
        <div className="empty-state">
          <span className="emoji">✅</span>
          <p>All stock levels are adequate. No low stock alerts.</p>
        </div>
      ) : (
        <div className="alerts-grid">
          {lowStockItems.map(item => (
            <div key={item.id} className="alert-card">
              <div className="alert-header">
                <strong>{item.name}</strong>
                <span className="badge badge-warning">Low Stock</span>
              </div>
              <div className="alert-body">
                <p>Current Quantity: <strong style={{color: '#f59e0b'}}>{item.quantity}</strong></p>
                <p>Minimum Threshold: {item.threshold}</p>
                <p>Category: {item.category}</p>
              </div>
              <button className="btn-secondary" onClick={() => {setActiveSection('inventory'); editItem(item);}}>Update Stock</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderPersonnel = () => (
    <div className="module-container">
      <div className="action-bar">
        <h3>Personnel Availability</h3>
        <button className="btn-secondary" onClick={fetchData}>🔄 Refresh List</button>
      </div>
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Responder Name</th>
              <th>Contact Number</th>
              <th>Current Duty Status</th>
            </tr>
          </thead>
          <tbody>
            {responders.length === 0 ? (
              <tr><td colSpan="4" className="text-center">No responders found.</td></tr>
            ) : responders.map(res => (
              <tr key={res.id}>
                <td>{res.id}</td>
                <td><strong>{res.name}</strong></td>
                <td>{res.phone || 'N/A'}</td>
                <td>
                  <span className={`badge ${res.duty_status === 'Available' ? 'badge-success' : res.duty_status === 'On Duty' ? 'badge-info' : 'badge-warning'}`}>
                    {res.duty_status || 'Available'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderEvents = () => (
    <div className="module-container">
      <div className="action-bar">
        <h3>Manage Post-Events</h3>
        <button className="btn-primary" onClick={() => { setEventFormData({ id: null, title: '', description: '', location: '', event_date: '' }); setShowEventForm(true); }}>
          + Schedule Event
        </button>
      </div>

      {showEventForm && (
        <div className="form-card">
          <h4>{eventFormData.id ? 'Edit Event' : 'Schedule New Event'}</h4>
          <form onSubmit={handleSaveEvent}>
            <div className="form-grid">
              <div className="form-group">
                <label>Event Title</label>
                <input type="text" required value={eventFormData.title} onChange={e => setEventFormData({...eventFormData, title: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Event Date & Time</label>
                <input type="datetime-local" required value={eventFormData.event_date} onChange={e => setEventFormData({...eventFormData, event_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input type="text" value={eventFormData.location} onChange={e => setEventFormData({...eventFormData, location: e.target.value})} />
              </div>
              <div className="form-group" style={{gridColumn: '1 / -1'}}>
                <label>Description</label>
                <textarea rows="3" style={{width: '100%', padding: '12px', background: '#0f1115', border: '1px solid #2d3748', borderRadius: '8px', color: '#fff'}} value={eventFormData.description} onChange={e => setEventFormData({...eventFormData, description: e.target.value})}></textarea>
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary">Save Event</button>
              <button type="button" className="btn-secondary" onClick={() => setShowEventForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Date & Time</th>
              <th>Location</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr><td colSpan="6" className="text-center">No upcoming events found.</td></tr>
            ) : events.map(ev => {
              const d = new Date(ev.event_date);
              return (
                <tr key={ev.id}>
                  <td>{ev.id}</td>
                  <td><strong>{ev.title}</strong></td>
                  <td>{d.toLocaleString()}</td>
                  <td>{ev.location || 'TBA'}</td>
                  <td><span className="badge badge-info">{ev.status}</span></td>
                  <td>
                    <button className="btn-icon" onClick={() => editEvent(ev)}>✏️</button>
                    <button className="btn-icon delete" onClick={() => handleDeleteEvent(ev.id)}>🗑️</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="staff1-dashboard">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">📦</span>
            <h1>Balansag</h1>
          </div>
          <span className="role-badge">Staff 1 - Resource Mgmt</span>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-label">INVENTORY MANAGEMENT</p>
          <button 
            className={`nav-item ${activeSection === 'inventory' ? 'active' : ''}`}
            onClick={() => setActiveSection('inventory')}
          >
            📋 Assets & Supplies
          </button>
          <button 
            className={`nav-item ${activeSection === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveSection('alerts')}
          >
            ⚠️ Low Stock Alerts
            {lowStockItems.length > 0 && <span className="notification-badge">{lowStockItems.length}</span>}
          </button>
          
          <p className="nav-label" style={{marginTop: '24px'}}>POST-EVENTS</p>
          <button 
            className={`nav-item ${activeSection === 'events' ? 'active' : ''}`}
            onClick={() => setActiveSection('events')}
          >
            📅 Manage Events
          </button>
          
          <p className="nav-label" style={{marginTop: '24px'}}>RESOURCE DISPATCH</p>
          <button 
            className={`nav-item ${activeSection === 'personnel' ? 'active' : ''}`}
            onClick={() => setActiveSection('personnel')}
          >
            👥 Personnel Availability
          </button>
        </nav>
      </div>

      <div className="main-content">
        <div className="main-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <h2>
            {activeSection === 'inventory' ? 'Assets & Supplies Management' : 
             activeSection === 'alerts' ? 'Inventory Alerts' : 
             activeSection === 'events' ? 'Manage Post-Events' : 'Personnel & Resources'}
          </h2>
          <div className="header-actions" style={{position: 'relative'}}>
            <button 
                onClick={() => setShowNotificationsMenu(!showNotificationsMenu)}
                className="btn-icon" style={{fontSize: '24px', background: 'rgba(255,255,255,0.1)', padding: '8px 12px', borderRadius: '50%', cursor: 'pointer', border: 'none'}}
            >
              🔔
              {notifications.length > 0 && <span style={{position: 'absolute', top: 0, right: 0, background: '#ef4444', color: '#fff', fontSize: '10px', padding: '2px 5px', borderRadius: '10px'}}>{notifications.length}</span>}
            </button>
            {showNotificationsMenu && (
                <div style={{position: 'absolute', top: '50px', right: '0', width: '320px', background: '#1e212b', border: '1px solid #2d3748', borderRadius: '12px', zIndex: 1000, boxShadow: '0 10px 40px rgba(0,0,0,0.5)'}}>
                    <div style={{padding: '12px', borderBottom: '1px solid #2d3748', background: '#1a1d24', color: '#fff', fontSize: '14px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between'}}>
                        <span>Notifications</span>
                        <span style={{fontSize: '12px', background: '#2d3748', padding: '2px 8px', borderRadius: '10px', color: '#cbd5e1'}}>{notifications.length} Total</span>
                    </div>
                    <div style={{maxHeight: '300px', overflowY: 'auto'}}>
                        {notifications.length === 0 ? (
                            <div style={{padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '12px'}}>No notifications yet</div>
                        ) : (
                            notifications.map(n => {
                                const isUnread = !(JSON.parse(localStorage.getItem('readNotifications') || '[]').includes(n.id));
                                return (
                                    <div key={n.id} style={{padding: '16px', borderBottom: '1px solid #2d3748', background: isUnread ? 'rgba(59,130,246,0.1)' : 'transparent'}}>
                                        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '4px'}}>
                                            <span style={{fontWeight: 'bold', color: '#fff', fontSize: '14px'}}>{n.title}</span>
                                            {isUnread && <span style={{width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%', marginTop: '4px'}}></span>}
                                        </div>
                                        <p style={{margin: '0', fontSize: '12px', color: '#cbd5e1'}}>{n.message}</p>
                                        <div style={{fontSize: '10px', color: '#64748b', marginTop: '8px'}}>{new Date(n.created_at).toLocaleString()}</div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
          </div>
        </div>
        
        <div className="content-area">
          {loading ? (
            <div className="loading-state">Loading data...</div>
          ) : error ? (
            <div className="error-state">{error}</div>
          ) : (
            <>
              {activeSection === 'inventory' && renderInventory()}
              {activeSection === 'alerts' && renderAlerts()}
              {activeSection === 'events' && renderEvents()}
              {activeSection === 'personnel' && renderPersonnel()}
            </>
          )}
        </div>
      </div>

      {showNotificationModal && currentNotification && (
        <div className="modal-overlay">
          <div className="notification-modal">
            <div className="modal-header">
              <h3>🚨 New System Alert</h3>
              <button onClick={dismissNotification} className="btn-icon">✖</button>
            </div>
            <div className="modal-body">
              <h4>{currentNotification.title}</h4>
              <p>{currentNotification.message}</p>
            </div>
            <div className="modal-footer">
              <button onClick={dismissNotification} className="btn-primary" style={{width: '100%'}}>Acknowledge</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .staff1-dashboard {
          display: flex;
          min-height: 100vh;
          background: #0f1115;
          color: #e2e8f0;
          font-family: 'Plus Jakarta Sans', sans-serif;
        }
        .sidebar {
          width: 280px;
          background: #1a1d24;
          border-right: 1px solid #2d3748;
          padding: 24px;
        }
        .sidebar-header { margin-bottom: 32px; }
        .logo { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
        .logo h1 { font-size: 24px; margin: 0; color: #fff; font-weight: 700; }
        .logo-icon { font-size: 28px; }
        .role-badge { background: rgba(59, 130, 246, 0.15); color: #60a5fa; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; display: inline-block; }
        .sidebar-nav { display: flex; flex-direction: column; gap: 8px; }
        .nav-label { font-size: 11px; color: #64748b; font-weight: 700; margin: 0 0 8px 12px; letter-spacing: 0.5px; }
        .nav-item { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: transparent; border: none; color: #94a3b8; font-size: 14px; font-weight: 500; border-radius: 8px; cursor: pointer; transition: all 0.2s; text-align: left; }
        .nav-item:hover { background: rgba(255, 255, 255, 0.05); color: #fff; }
        .nav-item.active { background: #3b82f6; color: #fff; }
        .notification-badge { background: #ef4444; color: #fff; font-size: 11px; padding: 2px 6px; border-radius: 10px; font-weight: 700; }
        .main-content { flex: 1; display: flex; flex-direction: column; }
        .main-header { padding: 24px 32px; border-bottom: 1px solid #2d3748; background: #1a1d24; }
        .main-header h2 { margin: 0; font-size: 20px; color: #f8fafc; font-weight: 600; }
        .content-area { padding: 32px; overflow-y: auto; flex: 1; }
        .module-container { background: #1e212b; border: 1px solid #2d3748; border-radius: 12px; padding: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.2); }
        .action-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .action-bar h3 { margin: 0; font-size: 18px; color: #fff; }
        .btn-primary { background: #3b82f6; color: white; border: none; padding: 10px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; transition: 0.2s; }
        .btn-primary:hover { background: #2563eb; }
        .btn-secondary { background: rgba(255, 255, 255, 0.1); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.1); padding: 10px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; transition: 0.2s; }
        .btn-secondary:hover { background: rgba(255, 255, 255, 0.15); }
        .btn-icon { background: none; border: none; cursor: pointer; font-size: 16px; opacity: 0.7; transition: 0.2s; }
        .btn-icon:hover { opacity: 1; transform: scale(1.1); }
        .table-responsive { overflow-x: auto; }
        .data-table { width: 100%; border-collapse: collapse; }
        .data-table th { text-align: left; padding: 16px; color: #94a3b8; font-size: 13px; font-weight: 600; border-bottom: 1px solid #2d3748; }
        .data-table td { padding: 16px; border-bottom: 1px solid #2d3748; font-size: 14px; }
        .data-table tbody tr:hover { background: rgba(255,255,255,0.02); }
        .badge { padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
        .category-badge { background: #334155; color: #cbd5e1; }
        .badge-success { background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16,185,129,0.3); }
        .badge-warning { background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245,158,11,0.3); }
        .badge-danger { background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.3); }
        .badge-info { background: rgba(59, 130, 246, 0.15); color: #3b82f6; border: 1px solid rgba(59,130,246,0.3); }
        .form-card { background: #1a1d24; border: 1px solid #2d3748; border-radius: 12px; padding: 24px; margin-bottom: 24px; }
        .form-card h4 { margin: 0 0 20px 0; font-size: 16px; color: #fff; }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
        .form-group { display: flex; flex-direction: column; gap: 8px; }
        .form-group label { font-size: 13px; color: #cbd5e1; font-weight: 500; }
        .form-group input, .form-group select { padding: 12px; background: #0f1115; border: 1px solid #2d3748; border-radius: 8px; color: #fff; font-size: 14px; outline: none; }
        .form-group input:focus, .form-group select:focus { border-color: #3b82f6; }
        .form-actions { display: flex; gap: 12px; }
        .subtitle { color: #94a3b8; font-size: 14px; margin-top: 0; margin-bottom: 24px; }
        .alerts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
        .alert-card { background: rgba(245, 158, 11, 0.05); border: 1px solid rgba(245, 158, 11, 0.2); border-radius: 12px; padding: 20px; }
        .alert-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .alert-header strong { font-size: 16px; color: #fff; }
        .alert-body p { margin: 4px 0; font-size: 13px; color: #cbd5e1; }
        .alert-card button { width: 100%; margin-top: 16px; }
        .empty-state { text-align: center; padding: 40px; background: rgba(16, 185, 129, 0.05); border-radius: 12px; border: 1px dashed rgba(16,185,129,0.3); }
        .empty-state .emoji { font-size: 40px; display: block; margin-bottom: 12px; }
        .empty-state p { color: #10b981; font-weight: 500; margin: 0; }
        
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000; }
        .notification-modal { background: #1e212b; border: 2px solid #ef4444; border-radius: 12px; width: 400px; max-width: 90%; box-shadow: 0 10px 40px rgba(239, 68, 68, 0.2); animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px; border-bottom: 1px solid #2d3748; background: rgba(239, 68, 68, 0.1); border-radius: 10px 10px 0 0; }
        .modal-header h3 { margin: 0; color: #ef4444; font-size: 18px; }
        .modal-body { padding: 24px 20px; }
        .modal-body h4 { margin: 0 0 10px 0; color: #fff; font-size: 16px; }
        .modal-body p { margin: 0; color: #cbd5e1; font-size: 14px; line-height: 1.5; }
        .modal-footer { padding: 20px; border-top: 1px solid #2d3748; }
        
        @keyframes popIn {
          0% { transform: scale(0.8); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Staff1App;
