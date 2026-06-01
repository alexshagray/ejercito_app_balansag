import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Circle, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Custom Leaflet DivIcon for emojis
const createEmojiIcon = (emoji, typeColor) => {
  return L.divIcon({
    html: `
      <div style="
        background: ${typeColor};
        border: 2px solid #ffffff;
        border-radius: 50%;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.5);
        animation: pulse-marker 2s infinite;
      ">
        ${emoji}
      </div>
    `,
    className: 'custom-emoji-marker',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18]
  });
};

const Staff2App = () => {
  const [activeSection, setActiveSection] = useState('incidents');
  const [incidents, setIncidents] = useState([]);
  const [pcrReports, setPcrReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPcr, setSelectedPcr] = useState(null);
  const [selectedMapIncident, setSelectedMapIncident] = useState(null);
  const [simulateOpol, setSimulateOpol] = useState(false);
  const [locationState, setLocationState] = useState({
    lat: null,
    lng: null,
    isAllowed: false,
    status: 'checking',
    error: null
  });
  const [hazardFilter, setHazardFilter] = useState({
    flood: true,
    landslide: true,
    stormSurge: true,
    incidents: true
  });
  const [taggingMode, setTaggingMode] = useState(false);
  const [selectedIncidentArea, setSelectedIncidentArea] = useState(null);
  const [newIncidentMarker, setNewIncidentMarker] = useState(null);
  const [areaSelectionOpen, setAreaSelectionOpen] = useState(false);

  // Global Notifications
  const [notifications, setNotifications] = useState([]);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [currentNotification, setCurrentNotification] = useState(null);
  const [showNotificationsMenu, setShowNotificationsMenu] = useState(false);

  useEffect(() => {
    const pollNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        setNotifications(data);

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
    const interval = setInterval(pollNotifications, 10000);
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

  const getEmojiForEmergency = (type) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('flood') || t.includes('water')) return '🌊';
    if (t.includes('fire')) return '🔥';
    if (t.includes('accident') || t.includes('crash')) return '🚗';
    if (t.includes('heart') || t.includes('cardiac')) return '❤️';
    if (t.includes('landslide') || t.includes('earthquake')) return '⛰️';
    return '⚠️';
  };

  const getColorForEmergency = (type) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('flood')) return '#3b82f6';
    if (t.includes('fire')) return '#ef4444';
    if (t.includes('heart') || t.includes('cardiac')) return '#ef4444';
    if (t.includes('accident')) return '#f59e0b';
    return '#a855f7';
  };

  const clusteredIncidents = React.useMemo(() => {
    const clusters = {};
    incidents.forEach(inc => {
      const lat = parseFloat(inc.latitude);
      const lng = parseFloat(inc.longitude);
      
      if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
        const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
        if (!clusters[key]) {
          clusters[key] = {
            id: inc.id || inc.incident_id,
            coords: [lat, lng],
            incidentsList: [inc],
            count: 1,
            title: inc.emergency_type || "Emergency Incident",
            emoji: getEmojiForEmergency(inc.emergency_type),
            color: getColorForEmergency(inc.emergency_type),
            barangay: inc.location || "Unknown",
            status: inc.status || "active",
            reportedAt: inc.created_at || "Recently",
            latestIncident: inc
          };
        } else {
          clusters[key].incidentsList.push(inc);
          clusters[key].count += 1;
        }
      }
    });
    return Object.values(clusters);
  }, [incidents]);


  const isWithinOpol = (lat, lng) => {
    // Opol bounding box: Latitude [8.35, 8.60], Longitude [124.45, 124.62]
    // return lat >= 8.35 && lat <= 8.60 && lng >= 124.45 && lng <= 124.62;
    // Bypassed for development and remote access:
    return true;
  };

  const handleMapClick = (e) => {
    if (!taggingMode || !locationState.isAllowed) return;

    const { lat, lng } = e.latlng;
    setNewIncidentMarker({
      position: [lat, lng],
      lat: lat,
      lng: lng,
      title: "New Incident Report",
      emoji: "📍",
      color: "#a855f7", // Default purple color for new incidents
      type: selectedIncidentArea || "other",
      barangay: "To be determined"
    });
  };

  useEffect(() => {
    if (activeSection !== 'hazard_map') return;

    if (simulateOpol) {
      setLocationState({
        lat: 8.5204,
        lng: 124.5772,
        isAllowed: true,
        status: 'allowed',
        error: null
      });
      return;
    }

    if (!navigator.geolocation) {
      setLocationState({
        lat: null,
        lng: null,
        isAllowed: false,
        status: 'error',
        error: 'Geolocation is not supported by this browser.'
      });
      return;
    }

    setLocationState(prev => ({ ...prev, status: 'checking', error: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const allowed = isWithinOpol(latitude, longitude);
        setLocationState({
          lat: latitude,
          lng: longitude,
          isAllowed: allowed,
          status: allowed ? 'allowed' : 'denied',
          error: null
        });
      },
      (err) => {
        let msg = 'Failed to retrieve location.';
        if (err.code === 1) { // PERMISSION_DENIED
          msg = 'Location access was denied. Please enable location permissions.';
        }
        setLocationState({
          lat: null,
          lng: null,
          isAllowed: false,
          status: 'error',
          error: msg
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [activeSection, simulateOpol]);

  // Fetch incidents
  const fetchIncidents = async () => {
    try {
      const response = await fetch('/api/incidents');
      const data = await response.json();
      setIncidents(data);
    } catch (err) {
      console.error('Error fetching incidents:', err);
      setError('Failed to fetch incidents');
    }
  };

  // Fetch PCR reports
  const fetchPcrReports = async () => {
    try {
      const response = await fetch('/api/patient_care_reports');
      const data = await response.json();
      setPcrReports(data);
    } catch (err) {
      console.error('Error fetching PCR reports:', err);
      setError('Failed to fetch PCR reports');
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchIncidents(), fetchPcrReports()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const renderIncidents = () => (
    <div className="content-section">
      <h2>Manage Incident Reports</h2>
      {incidents.length === 0 ? (
        <p className="no-data">No incident reports found</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name of Caller</th>
              <th>Emergency Type</th>
              <th>Phone Number</th>
              <th>Location</th>
              <th>Date/Time Reported</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id || incident.incident_id}>
                <td>{incident.caller_name || 'Unknown'}</td>
                <td>{incident.emergency_type || 'Not specified'}</td>
                <td>{incident.caller_number}</td>
                <td>{incident.location || incident.incident_address || 'Not specified'}</td>
                <td>{incident.created_at || new Date().toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  const renderPcrReports = () => (
    <div className="content-section">
      <h2>Manage Patient Care Records</h2>
      {pcrReports.length === 0 ? (
        <p className="no-data">No patient care records found</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>Emergency Type</th>
              <th>Contact Number</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pcrReports.map((report) => (
              <tr key={report.id || report.incident_id}>
                <td>{report.full_name || report.patient_name || 'Unknown'}</td>
                <td>{report.emergency_type}</td>
                <td>{report.contact_number || report.caller_number}</td>
                <td>
                  <span className={`status ${report.status}`}>
                    {report.status}
                  </span>
                </td>
                <td>
                  <button className="btn-view" onClick={() => setSelectedPcr(report)}>
                    📋 View PCR Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  const renderAccessDenied = () => {
    return (
      <div className="access-denied-container">
        <div className="access-denied-card">
          <div className="access-denied-icon">🔒</div>
          <h1>Access Denied</h1>
          <p className="denied-message-primary">
            Hazard map is only available within Opol, Misamis Oriental.
          </p>
          <div className="denied-details">
            <p>Access denied: Hazard map is limited to Opol, Misamis Oriental area only.</p>
            <p>This hazard map is restricted to Opol, Misamis Oriental.</p>
            <p className="location-warning">
              Your current location is outside the supported area. Hazard map is only available in Opol, Misamis Oriental.
            </p>
          </div>

          {locationState.lat && locationState.lng && (
            <div className="detected-coords">
              <strong>Your detected location:</strong>
              <div>Lat: {locationState.lat.toFixed(4)}°, Lng: {locationState.lng.toFixed(4)}°</div>
            </div>
          )}

          {locationState.status === 'error' && (
            <div className="detected-coords error-coords">
              <strong>Location status:</strong>
              <div>{locationState.error}</div>
            </div>
          )}

          <div className="simulation-panel">
            <p className="simulation-note">Are you testing outside of Opol?</p>
            <button
              className="btn-simulate"
              onClick={() => setSimulateOpol(true)}
            >
              📍 Simulate Location inside Opol
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderHazardMap = () => {
    if (locationState.status === 'checking') {
      return (
        <div className="map-loading-container">
          <div className="spinner"></div>
          <p>Verifying location geofence...</p>
        </div>
      );
    }

    if (!locationState.isAllowed) {
      return renderAccessDenied();
    }

    const hazardZones = [
      {
        name: "Barra Coastline",
        type: "flood",
        level: "high",
        center: [8.5085, 124.5995],
        radius: 450,
        color: "#ef4444",
        description: "Frequent coastal flooding and high vulnerability to storm surge during typhoons.",
        image: "/images/flood_snapshot.png",
        history: ["Dec 2025: Flooded up to 1.2 meters.", "Nov 2024: Storm surge damaged 5 houses."]
      },
      {
        name: "Igpit Lowlands",
        type: "flood",
        level: "medium",
        center: [8.5098, 124.5821],
        radius: 550,
        color: "#f59e0b",
        description: "Low-lying area prone to flash floods during continuous intense rains.",
        image: "/images/flood_snapshot.png",
        history: ["Jan 2026: Road blockage due to canal overflow.", "Oct 2025: Submerged streets during rain."]
      },
      {
        name: "Malanang Slopes",
        type: "landslide",
        level: "high",
        center: [8.4878, 124.5602],
        radius: 600,
        color: "#ef4444",
        description: "Mountainous area with unstable soil, high risk of landslide during heavy rain.",
        image: "/images/landslide_snapshot.png",
        history: ["Feb 2026: Minor landslide, road cleared in 4 hours.", "Jan 2025: Ground cracks observed."]
      },
      {
        name: "Tingalan Hills",
        type: "landslide",
        level: "medium",
        center: [8.4552, 124.5248],
        radius: 800,
        color: "#f59e0b",
        description: "Moderate landslide hazard. Slanted terrain with sparse vegetation.",
        image: "/images/landslide_snapshot.png",
        history: ["Nov 2025: Soil erosion near creek bed.", "Sep 2024: Minor slope sliding."]
      },
      {
        name: "Luyong Bonbon Coastal Area",
        type: "stormSurge",
        level: "high",
        center: [8.5240, 124.5898],
        radius: 350,
        color: "#3b82f6",
        description: "High exposure to wave action and storm surge hazards.",
        image: "/images/flood_snapshot.png",
        history: ["Aug 2025: Storm surge wave height 2.5 meters.", "Jul 2024: Coastal evacuation ordered."]
      }
    ];


    return (
      <div className="hazard-map-container">
        <div className="hazard-map-wrapper">
          <MapContainer
            center={[8.5204, 124.5772]}
            zoom={13}
            scrollWheelZoom={true}
            onClick={handleMapClick}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />

            {hazardZones.map((zone, idx) => {
              if (zone.type === 'flood' && !hazardFilter.flood) return null;
              if (zone.type === 'landslide' && !hazardFilter.landslide) return null;
              if (zone.type === 'stormSurge' && !hazardFilter.stormSurge) return null;

              return (
                <Circle
                  key={`zone-${idx}`}
                  center={zone.center}
                  radius={zone.radius}
                  pathOptions={{
                    color: zone.color,
                    fillColor: zone.color,
                    fillOpacity: 0.35,
                    weight: 2
                  }}
                >
                  <Popup>
                    <div className="map-popup">
                      <h3>{zone.name}</h3>
                      <p><strong>Location:</strong> Barangay {zone.name.split(' ')[0]}</p>
                      <p><strong>Hazard Type:</strong> {zone.type === 'flood' ? 'Flooding' : zone.type === 'landslide' ? 'Landslide' : 'Storm Surge'}</p>
                      <p><strong>Risk Level:</strong> <span className={`badge ${zone.level}`}>{zone.level.toUpperCase()}</span></p>

                      {zone.image && (
                        <div className="popup-image-container">
                          <strong>CCTV Live Snapshot:</strong>
                          <img src={zone.image} alt={zone.name} className="popup-snapshot" />
                        </div>
                      )}

                      <div className="popup-history">
                        <strong>History:</strong>
                        <ul>
                          {zone.history.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </Popup>
                </Circle>
              );
            })}

            {hazardFilter.incidents && clusteredIncidents.map((cluster) => (
              <Marker
                key={`inc-${cluster.id}`}
                position={cluster.coords}
                icon={createEmojiIcon(cluster.emoji, cluster.color)}
                eventHandlers={{
                  click: () => {
                    setSelectedMapIncident(cluster);
                  }
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <h3>{cluster.title}</h3>
                    <p><strong>Location:</strong> {cluster.barangay}</p>
                    <p><strong>Hazard Type:</strong> Active Incident ({cluster.emoji})</p>
                    <p><strong>Risk Level:</strong> <span className={`badge ${cluster.status}`}>{cluster.status.toUpperCase()}</span></p>
                    
                    <div style={{ marginTop: '12px', padding: '8px', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                      <p style={{ color: '#f59e0b', fontWeight: 'bold', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>🔥</span> Historical Accident Count: {cluster.count}
                      </p>
                    </div>
                    
                    <p style={{ fontSize: '0.85em', color: '#8e8e93', marginTop: '12px', fontStyle: 'italic', textAlign: 'center' }}>
                      Tap marker to view full incident details below.
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          
          {selectedMapIncident && (
            <div className="incident-details-module">
              <div className="module-header">
                <h3>Incident Details & History</h3>
                <button className="close-btn" onClick={() => setSelectedMapIncident(null)}>✕</button>
              </div>
              <div className="module-content">
                <div className="module-stats">
                  <div className="stat-box">
                    <span className="stat-val">{selectedMapIncident.count}</span>
                    <span className="stat-label">Total Accidents at Location</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-val" style={{color: selectedMapIncident.color}}>{selectedMapIncident.emoji}</span>
                    <span className="stat-label">Primary Hazard Type</span>
                  </div>
                </div>

                <h4>Report Log</h4>
                <div className="report-list">
                  {selectedMapIncident.incidentsList.map((inc, i) => (
                    <div key={i} className="report-card">
                      <div className="report-header">
                        <strong>{inc.emergency_type || 'Emergency'}</strong>
                        <span className="report-time">{inc.created_at || new Date().toLocaleString()}</span>
                      </div>
                      <p><strong>Caller:</strong> {inc.caller_name || 'Unknown'}</p>
                      <p><strong>Contact:</strong> {inc.caller_number || 'Unknown'}</p>
                      <p><strong>Status:</strong> <span className={`badge ${inc.status}`}>{inc.status || 'pending'}</span></p>
                      {inc.incident_data?.description && (
                        <p className="report-desc">"{inc.incident_data.description}"</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="map-floating-controls">
            <h3>Hazard Layers</h3>
            <div className="control-group">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={hazardFilter.flood}
                  onChange={(e) => setHazardFilter(prev => ({ ...prev, flood: e.target.checked }))}
                />
                <span className="checkbox-custom flood-color"></span>
                🌊 Flooding Risk Zones
              </label>
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={hazardFilter.landslide}
                  onChange={(e) => setHazardFilter(prev => ({ ...prev, landslide: e.target.checked }))}
                />
                <span className="checkbox-custom landslide-color"></span>
                ⛰️ Landslide Hazard
              </label>
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={hazardFilter.stormSurge}
                  onChange={(e) => setHazardFilter(prev => ({ ...prev, stormSurge: e.target.checked }))}
                />
                <span className="checkbox-custom surge-color"></span>
                🌀 Storm Surge Risk
              </label>
              <label className="toggle-label border-top">
                <input
                  type="checkbox"
                  checked={hazardFilter.incidents}
                  onChange={(e) => setHazardFilter(prev => ({ ...prev, incidents: e.target.checked }))}
                />
                <span className="checkbox-custom incident-color"></span>
                ⚠️ Active Incidents
              </label>
            </div>

            <div className="map-legend">
              <h4>Risk Level</h4>
              <div className="legend-item"><span className="legend-color high"></span> High Risk</div>
              <div className="legend-item"><span className="legend-color medium"></span> Moderate Risk</div>
            </div>

            {simulateOpol && (
              <button
                className="btn-reset-location"
                onClick={() => setSimulateOpol(false)}
              >
                🔄 Reset to Real Location
              </button>
            )}
          </div>

          {/* Tagging Mode Controls */}
          {locationState.isAllowed && !simulateOpol && (
            <div className="tagging-controls">
              <button
                className={`btn-tag ${taggingMode ? 'active' : ''}`}
                onClick={() => setTaggingMode(!taggingMode)}
              >
                {taggingMode ? '✅ Tagging Active' : '📍 Tag Incident Location'}
              </button>

              {taggingMode && (
                <>
                  <div className="tagging-instructions">
                    <p>Click on the map to tag incident location</p>
                    <p>Current coordinates: {locationState.lat && locationState.lng ?
                      `Lat: ${locationState.lat.toFixed(6)}, Lng: ${locationState.lng.toFixed(6)}` : 'Getting location...'}
                    </p>
                  </div>

                  {/* Incident Area Selection Modal Trigger */}
                  <button
                    className="btn-select-area"
                    onClick={() => { /* Will open modal */ }}
                  >
                    📍 Select Incident Area
                  </button>
                </>
              )}
            </div>
          )}

          {/* Incident Area Selection Modal */}
          {selectedIncidentArea && (
            <div className="modal-overlay" onClick={() => setSelectedIncidentArea(null)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Select Incident Area</h2>
                  <button className="modal-close" onClick={() => setSelectedIncidentArea(null)}>✕</button>
                </div>
                <div className="modal-body">
                  <h3>Choose the type of incident area:</h3>
                  <div className="area-options">
                    <div className="area-option" onClick={() => {
                      setSelectedIncidentArea('accident-prone');
                      if (newIncidentMarker) {
                        setNewIncidentMarker(prev => ({
                          ...prev,
                          type: 'accident-prone',
                          emoji: '⚠️',
                          color: '#ef4444' // Red for accident-prone
                        }));
                      }
                    }}>
                      <div className="area-icon">⚠️</div>
                      <div className="area-info">
                        <h4>Accident-Prone Area</h4>
                        <p>Areas with frequent incidents requiring attention</p>
                      </div>
                    </div>

                    <div className="area-option" onClick={() => {
                      setSelectedIncidentArea('flood-risk');
                      if (newIncidentMarker) {
                        setNewIncidentMarker(prev => ({
                          ...prev,
                          type: 'flood-risk',
                          emoji: '🌊',
                          color: '#3b82f6' // Blue for flood risk
                        }));
                      }
                    }}>
                      <div className="area-icon">🌊</div>
                      <div className="area-info">
                        <h4>Flood Risk Area</h4>
                        <p>Areas susceptible to flooding during heavy rains</p>
                      </div>
                    </div>

                    <div className="area-option" onClick={() => {
                      setSelectedIncidentArea('landslide-risk');
                      if (newIncidentMarker) {
                        setNewIncidentMarker(prev => ({
                          ...prev,
                          type: 'landslide-risk',
                          emoji: '⛰️',
                          color: '#f59e0b' // Yellow/Orange for landslide risk
                        }));
                      }
                    }}>
                      <div className="area-icon">⛰️</div>
                      <div className="area-info">
                        <h4>Landslide Risk Area</h4>
                        <p>Areas prone to landslides during rainy season</p>
                      </div>
                    </div>

                    <div className="area-option" onClick={() => {
                      setSelectedIncidentArea('other');
                      if (newIncidentMarker) {
                        setNewIncidentMarker(prev => ({
                          ...prev,
                          type: 'other',
                          emoji: '📍',
                          color: '#a855f7' // Purple for other
                        }));
                      }
                    }}>
                      <div className="area-icon">📍</div>
                      <div className="area-info">
                        <h4>Other Hazard Area</h4>
                        <p>Specify custom hazard type</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* New Incident Marker (if tagging) */}
          {taggingMode && newIncidentMarker && (
            <Marker
              position={newIncidentMarker.position}
              icon={createEmojiIcon(newIncidentMarker.emoji, newIncidentMarker.color)}
            >
              <Popup>
                <div className="map-popup">
                  <h3>{newIncidentMarker.title}</h3>
                  <p><strong>Location:</strong> Barangay {newIncidentMarker.barangay}</p>
                  <p><strong>Hazard Type:</strong> {newIncidentMarker.type}</p>
                  <p><strong>Reported:</strong> Just now</p>
                  <button
                    className="btn-confirm-tag"
                    onClick={() => {
                      /* Handle confirming the new incident */
                      setTaggingMode(false);
                      setNewIncidentMarker(null);
                    }}
                  >
                    Confirm Incident
                  </button>
                  <button
                    className="btn-cancel-tag"
                    onClick={() => {
                      setTaggingMode(false);
                      setNewIncidentMarker(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </Popup>
            </Marker>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="staff2-dashboard">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>Staff Dashboard</h1>
        </div>
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeSection === 'incidents' ? 'active' : ''}`}
            onClick={() => { setActiveSection('incidents'); setSimulateOpol(false); }}
          >
            📋 Manage Incident Reports
          </button>
          <button
            className={`nav-item ${activeSection === 'pcr' ? 'active' : ''}`}
            onClick={() => { setActiveSection('pcr'); setSimulateOpol(false); }}
          >
            🏥 Manage Patient Care Records
          </button>
          <button
            className={`nav-item ${activeSection === 'hazard_map' ? 'active' : ''}`}
            onClick={() => setActiveSection('hazard_map')}
          >
            🗺️ Hazard Map
          </button>
        </nav>
      </div>
      <div className="main-content">
        <div className="main-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <h2>
            {activeSection === 'incidents'
              ? 'Incident Reports'
              : activeSection === 'pcr'
                ? 'Patient Care Records'
                : 'Opol Hazard Map'}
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
                <div style={{position: 'absolute', top: '50px', right: '0', width: '320px', background: '#111116', border: '1px solid #202028', borderRadius: '12px', zIndex: 1000, boxShadow: '0 10px 40px rgba(0,0,0,0.5)'}}>
                    <div style={{padding: '12px', borderBottom: '1px solid #202028', background: '#0d0d12', color: '#fff', fontSize: '14px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between'}}>
                        <span>Notifications</span>
                        <span style={{fontSize: '12px', background: '#202028', padding: '2px 8px', borderRadius: '10px', color: '#9ca3af'}}>{notifications.length} Total</span>
                    </div>
                    <div style={{maxHeight: '300px', overflowY: 'auto'}}>
                        {notifications.length === 0 ? (
                            <div style={{padding: '24px', textAlign: 'center', color: '#6b7280', fontSize: '12px'}}>No notifications yet</div>
                        ) : (
                            notifications.map(n => {
                                const isUnread = !(JSON.parse(localStorage.getItem('readNotifications') || '[]').includes(n.id));
                                return (
                                    <div key={n.id} style={{padding: '16px', borderBottom: '1px solid #202028', background: isUnread ? 'rgba(10,132,255,0.05)' : 'transparent'}}>
                                        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '4px'}}>
                                            <span style={{fontWeight: 'bold', color: '#fff', fontSize: '14px'}}>{n.title}</span>
                                            {isUnread && <span style={{width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%', marginTop: '4px'}}></span>}
                                        </div>
                                        <p style={{margin: '0', fontSize: '12px', color: '#9ca3af'}}>{n.message}</p>
                                        <div style={{fontSize: '10px', color: '#6b7280', marginTop: '8px'}}>{new Date(n.created_at).toLocaleString()}</div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <>
            {activeSection === 'incidents' && renderIncidents()}
            {activeSection === 'pcr' && renderPcrReports()}
            {activeSection === 'hazard_map' && renderHazardMap()}
          </>
        )}
      </div>

      {selectedPcr && (
        <div className="modal-overlay" onClick={() => setSelectedPcr(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Patient Care Report Details</h2>
              <button className="modal-close" onClick={() => setSelectedPcr(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-section">
                <h3>Patient Care Information</h3>
                <p><strong>PCR ID:</strong> {selectedPcr.incident_id || selectedPcr.id || 'Not specified'}</p>
                <p><strong>Patient Name:</strong> {selectedPcr.full_name || selectedPcr.patient_name || 'Unknown'}</p>
                <p><strong>Age/Sex:</strong> {selectedPcr.pcr_data?.personal?.age || 'N/A'} / {selectedPcr.pcr_data?.personal?.gender || 'N/A'}</p>
                <p><strong>Vital Signs:</strong> BP: {selectedPcr.pcr_data?.medical?.blood_pressure || 'N/A'}, Pulse: {selectedPcr.pcr_data?.medical?.pulse_rate || 'N/A'} BPM, SpO2: {selectedPcr.pcr_data?.medical?.oxygen || 'N/A'}%</p>
                <p><strong>Chief Complaint:</strong> {selectedPcr.emergency_type || selectedPcr.pcr_data?.personal?.emergency_type || 'Not specified'}</p>
                <p><strong>Treatment Given:</strong> {selectedPcr.pcr_data?.treatment?.notes || 'None'}</p>
                <p><strong>Medicines Administered:</strong> {selectedPcr.pcr_data?.treatment?.medicines || 'None'}</p>
                <p><strong>Transported To:</strong> {selectedPcr.pcr_data?.transport?.to || 'Not specified'}</p>
                <p><strong>Responder Name:</strong> {selectedPcr.pcr_data?.signatures?.responder || 'Not specified'}</p>
                <p><strong>Time Arrived:</strong> {selectedPcr.pcr_data?.transport?.arrival_time || 'Not specified'}</p>
                <p><strong>Time Transported:</strong> {selectedPcr.pcr_data?.signatures?.datetime || 'Not specified'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .staff2-dashboard {
          display: flex;
          min-height: 100vh;
          background: linear-gradient(135deg, #08080a 0%, #1a1a2e 100%);
        }

        .sidebar {
          width: 300px;
          background: rgba(17, 17, 21, 0.95);
          border-right: 1px solid #1f1f26;
          padding: 24px;
          box-shadow: 4px 0 24px rgba(0, 0, 0, 0.3);
        }

        .sidebar-header {
          margin-bottom: 32px;
          padding-bottom: 20px;
          border-bottom: 1px solid #1f1f26;
        }

        .sidebar-header h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          background: linear-gradient(135deg, #0a84ff 0%, #34c759 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .sidebar-nav {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .nav-item {
          padding: 16px 20px;
          background: rgba(28, 28, 35, 0.5);
          border: 1px solid #1f1f26;
          border-radius: 12px;
          color: #8e8e93;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          text-align: left;
        }

        .nav-item:hover {
          background: rgba(10, 132, 255, 0.1);
          border-color: #0a84ff;
          color: #0a84ff;
        }

        .nav-item.active {
          background: linear-gradient(135deg, rgba(10, 132, 255, 0.15) 0%, rgba(52, 199, 89, 0.15) 100%);
          border-color: #0a84ff;
          color: #0a84ff;
        }

        .main-content {
          flex: 1;
          padding: 32px;
          overflow-y: auto;
        }

        .main-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 32px;
        }

        .main-header h2 {
          margin: 0;
          font-size: 28px;
          font-weight: 700;
          color: #ffffff;
        }

        .btn-refresh {
          padding: 12px 24px;
          background: linear-gradient(135deg, #0a84ff 0%, #0066cc 100%);
          border: none;
          border-radius: 10px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .btn-refresh:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(10, 132, 255, 0.3);
        }

        .content-section {
          background: rgba(17, 17, 21, 0.8);
          border: 1px solid #1f1f26;
          border-radius: 16px;
          padding: 24px;
        }

        .content-section h2 {
          margin: 0 0 24px 0;
          font-size: 20px;
          font-weight: 700;
          color: #ffffff;
        }

        .data-table {
          width: 100%;
          border-collapse: collapse;
        }

        .data-table thead {
          background: rgba(28, 28, 35, 0.8);
        }

        .data-table th {
          padding: 16px;
          text-align: left;
          font-size: 12px;
          font-weight: 700;
          color: #8e8e93;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .data-table td {
          padding: 16px;
          border-bottom: 1px solid #1f1f26;
          color: #f3f4f6;
          font-size: 14px;
        }

        .data-table tbody tr:hover {
          background: rgba(10, 132, 255, 0.05);
        }

        .status {
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .status.completed {
          background: rgba(52, 199, 89, 0.15);
          color: #34c759;
          border: 1px solid rgba(52, 199, 89, 0.3);
        }

        .status.pending {
          background: rgba(255, 159, 10, 0.15);
          color: #ff9f0a;
          border: 1px solid rgba(255, 159, 10, 0.3);
        }

        .status.active {
          background: rgba(10, 132, 255, 0.15);
          color: #0a84ff;
          border: 1px solid rgba(10, 132, 255, 0.3);
        }

        .btn-view {
          padding: 8px 16px;
          background: rgba(10, 132, 255, 0.1);
          border: 1px solid #0a84ff;
          border-radius: 8px;
          color: #0a84ff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .btn-view:hover {
          background: #0a84ff;
          color: #ffffff;
        }

        .loading, .error, .no-data {
          text-align: center;
          padding: 48px;
          color: #8e8e93;
          font-size: 16px;
        }

        .error {
          color: #ef4544;
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .modal-content {
          background: rgba(17, 17, 21, 0.98);
          border: 1px solid #1f1f26;
          border-radius: 20px;
          max-width: 800px;
          width: 95%;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px;
          border-bottom: 1px solid #1f1f26;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 700;
          color: #ffffff;
        }

        .modal-close {
          background: rgba(239, 69, 68, 0.1);
          border: 1px solid #ef4544;
          color: #ef4544;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          font-size: 18px;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .modal-close:hover {
          background: #ef4544;
          color: #ffffff;
        }

        .modal-body {
          padding: 24px;
        }

        .detail-section {
          margin-bottom: 24px;
          padding-bottom: 24px;
          border-bottom: 1px solid #1f1f26;
        }

        .detail-section:last-child {
          border-bottom: none;
          margin-bottom: 0;
          padding-bottom: 0;
        }

        .detail-section h3 {
          margin: 0 0 16px 0;
          font-size: 16px;
          font-weight: 700;
          color: #0a84ff;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .detail-section p {
          margin: 8px 0;
          color: #f3f4f6;
          font-size: 14px;
          line-height: 1.6;
        }

        .detail-section strong {
          color: #8e8e93;
          font-weight: 600;
        }

        .subsection {
          margin-top: 16px;
          padding: 16px;
          background: rgba(28, 28, 35, 0.5);
          border-radius: 12px;
          border: 1px solid #1f1f26;
        }

        .subsection h4 {
          margin: 0 0 12px 0;
          font-size: 13px;
          font-weight: 700;
          color: #34c759;
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }

        /* Hazard Map Styles */
        .hazard-map-container {
          display: flex;
          flex-direction: column;
          gap: 20px;
          height: 100%;
        }

        .hazard-map-wrapper {
          position: relative;
          width: 100%;
          height: calc(100vh - 200px);
          min-height: 500px;
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid #1f1f26;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        }

        .leaflet-container {
          width: 100%;
          height: 100%;
          background: #08080a;
        }

        /* Floating Controls Panel */
        .map-floating-controls {
          position: absolute;
          top: 20px;
          right: 20px;
          z-index: 1000;
          background: rgba(17, 17, 21, 0.9);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          padding: 20px;
          width: 250px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        }

        .map-floating-controls h3 {
          margin: 0 0 16px 0;
          font-size: 15px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          padding-bottom: 8px;
        }

        .control-group {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 16px;
        }

        .toggle-label {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #e5e7eb;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          user-select: none;
        }

        .toggle-label input {
          display: none;
        }

        .checkbox-custom {
          width: 16px;
          height: 16px;
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          position: relative;
          transition: all 0.2s ease;
        }

        .toggle-label input:checked + .checkbox-custom {
          border-color: transparent;
        }

        .toggle-label input:checked + .checkbox-custom::after {
          content: '✓';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          color: #ffffff;
          font-size: 10px;
          font-weight: bold;
        }

        .checkbox-custom.flood-color { background-color: rgba(239, 68, 68, 0.2); border-color: #ef4444; }
        .toggle-label input:checked + .checkbox-custom.flood-color { background-color: #ef4444; }

        .checkbox-custom.landslide-color { background-color: rgba(245, 158, 11, 0.2); border-color: #f59e0b; }
        .toggle-label input:checked + .checkbox-custom.landslide-color { background-color: #f59e0b; }

        .checkbox-custom.surge-color { background-color: rgba(59, 130, 246, 0.2); border-color: #3b82f6; }
        .toggle-label input:checked + .checkbox-custom.surge-color { background-color: #3b82f6; }

        .checkbox-custom.incident-color { background-color: rgba(168, 85, 247, 0.2); border-color: #a855f7; }
        .toggle-label input:checked + .checkbox-custom.incident-color { background-color: #a855f7; }

        .border-top {
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding-top: 12px;
          margin-top: 4px;
        }

        .map-legend {
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding-top: 12px;
          margin-top: 12px;
        }

        .map-legend h4 {
          margin: 0 0 8px 0;
          font-size: 11px;
          font-weight: 700;
          color: #8e8e93;
          text-transform: uppercase;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #9ca3af;
          margin-bottom: 6px;
        }

        .legend-color {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          display: inline-block;
        }

        .legend-color.high { background-color: #ef4444; }
        .legend-color.medium { background-color: #f59e0b; }

        .btn-reset-location {
          width: 100%;
          margin-top: 14px;
          padding: 8px 12px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #e5e7eb;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-reset-location:hover {
          background: rgba(239, 68, 68, 0.1);
          border-color: #ef4444;
          color: #ef4444;
        }

        /* Access Denied Card Styles */
        .access-denied-container {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          min-height: 450px;
        }

        .access-denied-card {
          max-width: 500px;
          background: rgba(28, 28, 35, 0.6);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: 20px;
          padding: 40px;
          text-align: center;
          box-shadow: 0 12px 40px rgba(239, 68, 68, 0.1);
        }

        .access-denied-icon {
          font-size: 48px;
          margin-bottom: 20px;
          animation: lock-wobble 1s ease-in-out;
        }

        .access-denied-card h1 {
          font-size: 24px;
          font-weight: 700;
          margin: 0 0 16px 0;
          color: #ef4444;
        }

        .denied-message-primary {
          font-size: 16px;
          font-weight: 600;
          color: #ffffff;
          line-height: 1.5;
          margin-bottom: 20px;
        }

        .denied-details {
          background: rgba(0, 0, 0, 0.25);
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 24px;
          text-align: left;
          border-left: 3px solid #ef4444;
        }

        .denied-details p {
          margin: 8px 0;
          font-size: 13px;
          color: #9ca3af;
          line-height: 1.5;
        }

        .denied-details .location-warning {
          color: #fca5a5;
          font-weight: 500;
        }

        .detected-coords {
          font-size: 12px;
          color: #8e8e93;
          background: rgba(255, 255, 255, 0.03);
          border-radius: 8px;
          padding: 10px;
          margin-bottom: 24px;
          display: inline-block;
        }

        .detected-coords.error-coords {
          border: 1px dashed rgba(239, 68, 68, 0.3);
          color: #fca5a5;
        }

        .simulation-panel {
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding-top: 20px;
        }

        .simulation-note {
          font-size: 12px;
          color: #8e8e93;
          margin: 0 0 12px 0;
        }

        .btn-simulate {
          padding: 12px 24px;
          background: linear-gradient(135deg, #0a84ff 0%, #0066cc 100%);
          border: none;
          border-radius: 10px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          box-shadow: 0 4px 12px rgba(10, 132, 255, 0.2);
        }

        .btn-simulate:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(10, 132, 255, 0.4);
        }

        /* Map Loading State */
        .map-loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          color: #8e8e93;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid rgba(10, 132, 255, 0.1);
          border-top-color: #0a84ff;
          border-radius: 50%;
          animation: spin 1s infinite linear;
          margin-bottom: 16px;
        }

        .map-popup {
          width: 220px;
        }

        .map-popup h3 {
          margin: 0 0 6px 0;
          font-size: 14px;
          font-weight: 700;
          color: #111827;
        }

        .map-popup p {
          margin: 4px 0;
          font-size: 12px;
          color: #4b5563;
          line-height: 1.4;
        }

        /* Popup Image & History Styles */
        .popup-image-container {
          margin-top: 8px;
          margin-bottom: 8px;
        }

        .popup-image-container strong {
          display: block;
          font-size: 11px;
          color: #374151;
          margin-bottom: 4px;
        }

        .popup-snapshot {
          width: 100%;
          height: 100px;
          object-fit: cover;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15);
        }

        .popup-history {
          margin-top: 8px;
          border-top: 1px dashed #d1d5db;
          padding-top: 8px;
        }

        .popup-history strong {
          display: block;
          font-size: 11px;
          color: #374151;
          margin-bottom: 4px;
        }

        .popup-history ul {
          margin: 0;
          padding-left: 14px;
          font-size: 11px;
          color: #4b5563;
        }

        .popup-history li {
          margin-bottom: 3px;
          line-height: 1.3;
        }

        .map-popup .badge {
          display: inline-block;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .map-popup .badge.high { background: #fee2e2; color: #ef4444; }
        .map-popup .badge.medium { background: #fef3c7; color: #d97706; }
        .map-popup .badge.critical { background: #fca5a5; color: #b91c1c; }
        .map-popup .badge.active { background: #fee2e2; color: #ef4444; }
        .map-popup .badge.warning { background: #fef3c7; color: #d97706; }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes lock-wobble {
          0%, 100% { transform: rotate(0); }
          25% { transform: rotate(-8deg); }
          75% { transform: rotate(8deg); }
        }

        @keyframes pulse-marker {
          0% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.5);
          }
          70% {
            transform: scale(1.08);
            box-shadow: 0 0 0 8px rgba(255, 255, 255, 0);
          }
          100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(255, 255, 255, 0);
          }
        }

        /* Tagging Mode Styles */
        .tagging-controls {
          position: absolute;
          bottom: 20px;
          left: 20px;
          z-index: 1000;
          background: rgba(17, 17, 21, 0.9);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          padding: 16px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
        }

        .btn-tag {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, #0a84ff 0%, #0066cc 100%);
          border: none;
          border-radius: 10px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .btn-tag:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(10, 132, 255, 0.3);
        }

        .btn-tag.active {
          background: linear-gradient(135deg, #34c759 0%, #28a745 100%);
        }

        .btn-tag.active:hover {
          box-shadow: 0 4px 12px rgba(52, 199, 89, 0.3);
        }

        .tagging-instructions {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }

        .tagging-instructions p {
          margin: 6px 0;
          color: #e5e7eb;
          font-size: 13px;
          text-align: center;
        }

        .btn-select-area {
          width: 100%;
          margin-top: 12px;
          padding: 10px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #e5e7eb;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }

        .btn-select-area:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.2);
        }

        /* Incident Area Selection Modal Styles */
        .area-options {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 16px;
          margin-top: 20px;
        }

        .area-option {
          background: rgba(28, 28, 35, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 16px;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .area-option:hover {
          background: rgba(28, 28, 35, 0.8);
          border-color: rgba(255, 255, 255, 0.15);
          transform: translateY(-2px);
        }

        .area-icon {
          font-size: 24px;
          margin-bottom: 8px;
        }

        .area-info h4 {
          margin: 0 0 6px 0;
          font-size: 14px;
          font-weight: 600;
          color: #ffffff;
        }

        .area-info p {
          margin: 0;
          font-size: 12px;
          color: #9ca3af;
          line-height: 1.4;
        }

        /* Incident Details Module Below Map */
        .incident-details-module {
          margin-top: 20px;
          background: rgba(17, 17, 21, 0.95);
          border: 1px solid #1f1f26;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
          animation: slideUp 0.3s ease-out;
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .incident-details-module .module-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          background: rgba(255, 255, 255, 0.02);
          border-bottom: 1px solid #1f1f26;
        }

        .incident-details-module .module-header h3 {
          margin: 0;
          font-size: 16px;
          color: #ffffff;
        }

        .incident-details-module .close-btn {
          background: none;
          border: none;
          color: #8e8e93;
          font-size: 18px;
          cursor: pointer;
          transition: color 0.2s;
        }

        .incident-details-module .close-btn:hover {
          color: #ffffff;
        }

        .incident-details-module .module-content {
          padding: 20px;
        }

        .incident-details-module .module-stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 24px;
        }

        .incident-details-module .stat-box {
          background: rgba(28, 28, 35, 0.6);
          padding: 16px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.05);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .incident-details-module .stat-val {
          font-size: 28px;
          font-weight: 800;
          color: #ffffff;
          margin-bottom: 4px;
        }

        .incident-details-module .stat-label {
          font-size: 12px;
          color: #8e8e93;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .incident-details-module h4 {
          margin: 0 0 16px 0;
          font-size: 14px;
          color: #e5e7eb;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .incident-details-module .report-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .incident-details-module .report-card {
          background: rgba(28, 28, 35, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-left: 3px solid #0a84ff;
          border-radius: 8px;
          padding: 16px;
        }

        .incident-details-module .report-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .incident-details-module .report-header strong {
          font-size: 15px;
          color: #ffffff;
        }

        .incident-details-module .report-time {
          font-size: 12px;
          color: #8e8e93;
        }

        .incident-details-module .report-card p {
          margin: 4px 0;
          font-size: 13px;
          color: #d1d5db;
        }

        .incident-details-module .report-card strong {
          color: #9ca3af;
        }

        .incident-details-module .report-desc {
          margin-top: 12px !important;
          padding: 10px;
          background: rgba(0, 0, 0, 0.2);
          border-radius: 6px;
          font-style: italic;
          color: #a1a1aa !important;
        }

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

export default Staff2App;
