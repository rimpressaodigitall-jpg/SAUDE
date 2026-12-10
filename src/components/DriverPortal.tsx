import React, { useState, useEffect, useRef } from 'react';
import { Truck, Users, MapPin, Calendar, Clock, Bell, CheckCircle2, Phone, Navigation, Globe, Plus, Edit3, Trash2 } from 'lucide-react';
import { Driver, Trip, Patient, ReturnAlert, TripStatus, LocationItem } from '../types';
import { DriverRoutePlannerMap } from './DriverRoutePlannerMap';
import { PatientLinkShare } from './PatientLinkShare';
import { LocationModal } from './Modals';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import L from 'leaflet';

interface DriverPortalProps {
  drivers: Driver[];
  trips: Trip[];
  patients: Patient[];
  returnAlerts: ReturnAlert[];
  locations: LocationItem[];
  onUpdateTripStatus: (tripId: string, status: TripStatus) => void;
  onSaveRoute: (tripId: string, waypoints: Array<{ lat: number; lng: number; label: string }>, destLat?: number, destLng?: number) => void;
  onSaveLocation: (loc: LocationItem) => void;
  onDeleteLocation: (id: string) => void;
}

export function DriverPortal({
  drivers,
  trips,
  patients,
  returnAlerts,
  locations,
  onUpdateTripStatus,
  onSaveRoute,
  onSaveLocation,
  onDeleteLocation
}: DriverPortalProps) {
  const [selectedDriverId, setSelectedDriverId] = useState<string>(drivers[0]?.id || '');
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);
  const [planningTripId, setPlanningTripId] = useState<string | null>(null);
  const [updatingGps, setUpdatingGps] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'trips' | 'map' | 'locations'>('trips');

  // Standalone location modal state
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [locationToEdit, setLocationToEdit] = useState<LocationItem | null>(null);

  const activeDriver = drivers.find(d => d.id === selectedDriverId) || drivers[0];
  const driverTrips = trips.filter(t => t.driverId === selectedDriverId && t.date === dateFilter);
  const driverAlerts = returnAlerts.filter(a => a.driverId === selectedDriverId && a.status === 'pending');

  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [autoCenter, setAutoCenter] = useState(true);
  const [currentGpsPos, setCurrentGpsPos] = useState<{ lat: number; lng: number } | null>(null);

  const handleUpdateGpsNow = () => {
    if (!navigator.geolocation || !activeDriver) {
      alert('Geolocalização não suportada ou motorista não selecionado.');
      return;
    }
    setUpdatingGps(activeDriver.id);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentGpsPos({ lat, lng });
        try {
          await setDoc(doc(db, 'drivers', activeDriver.id), { currentLat: lat, currentLng: lng }, { merge: true });
          alert(`Localização GPS atualizada com sucesso!\nLat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
        } catch (e) {
          console.error(e);
          alert('Erro ao atualizar localização no banco de dados.');
        } finally {
          setUpdatingGps(null);
        }
      },
      (err) => {
        console.error(err);
        alert('Erro ao obter GPS do celular. Verifique as permissões de localização.');
        setUpdatingGps(null);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Continuous background GPS telemetry push to Firestore for active driver
  useEffect(() => {
    if (!navigator.geolocation || !activeDriver) return;
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCurrentGpsPos({ lat, lng });
        try {
          await setDoc(doc(db, 'drivers', activeDriver.id), { currentLat: lat, currentLng: lng }, { merge: true });
          if (mapInstanceRef.current && autoCenter) {
            mapInstanceRef.current.setView([lat, lng], 14);
          }
        } catch (e) {
          console.warn('DriverPortal GPS telemetry update warning:', e);
        }
      },
      (err) => console.warn('DriverPortal GPS watch error:', err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [activeDriver?.id, autoCenter]);

  const [mapTheme, setMapTheme] = useState<'light' | 'dark'>('light');
  const [searchQuery, setSearchQuery] = useState('');
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const gpsMarkerRef = useRef<L.Marker | null>(null);

  // Cleanup map when leaving map tab to prevent DOM artifacts
  useEffect(() => {
    if (activeTab !== 'map') {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
      }
    }
  }, [activeTab]);

  // Standalone map effect (runs once on open or locations change)
  useEffect(() => {
    if (activeTab !== 'map' || !mapRef.current) return;

    if (!mapInstanceRef.current) {
      const center = currentGpsPos ? [currentGpsPos.lat, currentGpsPos.lng] : [-9.3245, -37.7680];
      const map = L.map(mapRef.current, { zoomControl: false }).setView(center as [number, number], 13);
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      const layer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      tileLayerRef.current = layer;
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    map.eachLayer(layer => {
      if (layer instanceof L.Marker || layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    if (currentGpsPos) {
      const gpsIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #059669; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">🚐</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
      const marker = L.marker([currentGpsPos.lat, currentGpsPos.lng], { icon: gpsIcon }).addTo(map)
        .bindPopup(`<b>Sua Posição GPS Atual</b><br>${activeDriver?.name}<br><div style="margin-top:6px; display:flex; gap:4px;"><a href="https://www.google.com/maps/dir/?api=1&destination=${currentGpsPos.lat},${currentGpsPos.lng}&travelmode=driving" target="_blank" style="background:#2563eb; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🧭 Google Maps</a><a href="https://www.waze.com/ul?ll=${currentGpsPos.lat},${currentGpsPos.lng}&navigate=yes" target="_blank" style="background:#0284c7; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🚗 Waze</a></div>`);
      gpsMarkerRef.current = marker;
    }

    const getIconForLocation = (type: string, name: string) => {
      let emoji = '📍';
      let bgColor = '#059669';
      const lower = (type + ' ' + name).toLowerCase();
      if (lower.includes('hospital')) { emoji = '🏥'; bgColor = '#dc2626'; }
      else if (lower.includes('clinica') || lower.includes('clínica') || lower.includes('médico')) { emoji = '🩺'; bgColor = '#2563eb'; }
      else if (lower.includes('posto') || lower.includes('ubs')) { emoji = '🏥'; bgColor = '#0284c7'; }
      else if (lower.includes('apoio') || lower.includes('base')) { emoji = '🛡️'; bgColor = '#d97706'; }
      else if (lower.includes('casa') || lower.includes('residência') || lower.includes('residencia') || lower.includes('sítio') || lower.includes('sitio')) { emoji = '🏠'; bgColor = '#9333ea'; }
      else if (lower.includes('lab') || lower.includes('exame')) { emoji = '🔬'; bgColor = '#0d9488'; }
      else if (lower.includes('partida') || lower.includes('saída')) { emoji = '🏁'; bgColor = '#2563eb'; }
      else if (lower.includes('destino')) { emoji = '🎯'; bgColor = '#dc2626'; }

      return L.divIcon({
        className: 'custom-div-icon',
        html: `
          <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); pointer-events: none;">
            <div style="background: rgba(15, 23, 42, 0.9); color: white; padding: 2px 6px; border-radius: 6px; font-size: 10px; font-weight: bold; white-space: nowrap; margin-bottom: 2px; box-shadow: 0 2px 4px rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.3);">
              ${name}
            </div>
            <div style="background-color: ${bgColor}; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4); pointer-events: auto;">
              ${emoji}
            </div>
          </div>
        `,
        iconSize: [32, 50],
        iconAnchor: [16, 50]
      });
    };

    locations.forEach(loc => {
      if (loc.lat !== undefined && loc.lng !== undefined) {
        const icon = getIconForLocation(loc.type, loc.name);
        L.marker([loc.lat, loc.lng], { icon }).addTo(map)
          .bindPopup(`<b>${loc.name}</b><br><b>Tipo:</b> ${loc.type}<br>${loc.address}<br><div style="margin-top:6px; display:flex; gap:4px;"><a href="https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}&travelmode=driving" target="_blank" style="background:#2563eb; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🧭 Google Maps</a><a href="https://www.waze.com/ul?ll=${loc.lat},${loc.lng}&navigate=yes" target="_blank" style="background:#0284c7; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🚗 Waze</a></div>`);
      }
    });

    setTimeout(() => { map.invalidateSize(); }, 250);

  }, [activeTab, locations]);

  // Smooth live GPS position updates without map blinking
  useEffect(() => {
    if (!mapInstanceRef.current || !currentGpsPos) return;
    if (gpsMarkerRef.current) {
      gpsMarkerRef.current.setLatLng([currentGpsPos.lat, currentGpsPos.lng]);
    }
    if (autoCenter && mapInstanceRef.current) {
      mapInstanceRef.current.setView([currentGpsPos.lat, currentGpsPos.lng], mapInstanceRef.current.getZoom());
    }
  }, [currentGpsPos, autoCenter]);

  const isMapActive = activeTab === 'map';

  if (isMapActive) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900 font-['Inter',sans-serif]">
        <div ref={mapRef} className={`w-full h-full absolute inset-0 z-0 ${mapTheme === 'dark' ? 'dark-map' : ''}`} />

        {/* Floating Top Toolbar over Map (narrow & compact for small mobile screens) */}
        <div className="absolute top-2 left-2 right-2 z-50 bg-slate-900/90 backdrop-blur-md text-white px-2 py-1.5 flex items-center justify-between gap-1 border border-slate-700/60 rounded-xl shadow-2xl overflow-x-auto scrollbar-none">
          {/* Search location input */}
          <div className="flex items-center gap-1 bg-slate-800 px-1.5 py-0.5 rounded-lg border border-slate-700 shrink-0">
            <input
              type="text"
              placeholder="Buscar local..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
                    const data = await res.json();
                    if (data && data.length > 0) {
                      const { lat, lon, display_name } = data[0];
                      const nLat = parseFloat(lat);
                      const nLng = parseFloat(lon);
                      if (mapInstanceRef.current) {
                        mapInstanceRef.current.setView([nLat, nLng], 15);
                        L.marker([nLat, nLng]).addTo(mapInstanceRef.current)
                          .bindPopup(`<b>${display_name}</b><br><div style="margin-top:6px; display:flex; gap:4px;"><a href="https://www.google.com/maps/dir/?api=1&destination=${nLat},${nLng}&travelmode=driving" target="_blank" style="background:#2563eb; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🧭 Google Maps</a><a href="https://www.waze.com/ul?ll=${nLat},${nLng}&navigate=yes" target="_blank" style="background:#0284c7; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🚗 Waze</a></div>`).openPopup();
                      }
                    } else {
                      alert('Local não encontrado.');
                    }
                  } catch (err) {
                    console.error(err);
                  }
                }
              }}
              className="bg-transparent text-white text-[10px] placeholder-slate-400 focus:outline-none w-20 sm:w-28"
            />
            <button
              onClick={async () => {
                if (!searchQuery.trim()) return;
                try {
                  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
                  const data = await res.json();
                  if (data && data.length > 0) {
                    const { lat, lon, display_name } = data[0];
                    const nLat = parseFloat(lat);
                    const nLng = parseFloat(lon);
                    if (mapInstanceRef.current) {
                      mapInstanceRef.current.setView([nLat, nLng], 15);
                      L.marker([nLat, nLng]).addTo(mapInstanceRef.current)
                        .bindPopup(`<b>${display_name}</b><br><div style="margin-top:6px; display:flex; gap:4px;"><a href="https://www.google.com/maps/dir/?api=1&destination=${nLat},${nLng}&travelmode=driving" target="_blank" style="background:#2563eb; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🧭 Google Maps</a><a href="https://www.waze.com/ul?ll=${nLat},${nLng}&navigate=yes" target="_blank" style="background:#0284c7; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold;">🚗 Waze</a></div>`).openPopup();
                    }
                  } else {
                    alert('Local não encontrado.');
                  }
                } catch (err) {
                  console.error(err);
                }
              }}
              className="text-amber-400 text-xs font-bold"
            >
              🔍
            </button>
          </div>
          
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setMapTheme(mapTheme === 'light' ? 'dark' : 'light')}
              className="bg-slate-700 hover:bg-slate-600 text-white px-1.5 py-1 rounded-lg text-[10px] font-bold shadow transition-all"
              title="Tema Claro / Escuro"
            >
              {mapTheme === 'light' ? '🌙' : '☀️'}
            </button>

            <button
              onClick={() => setAutoCenter(!autoCenter)}
              className={`px-1.5 py-1 rounded-lg text-[10px] font-bold shadow transition-all ${
                autoCenter ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
              }`}
              title="Auto-Center GPS"
            >
              🎯{autoCenter ? 'ON' : 'OFF'}
            </button>

            <button
              onClick={() => { setLocationToEdit(null); setIsLocationModalOpen(true); }}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-1.5 py-1 rounded-lg text-[10px] font-bold shadow transition-all"
              title="Salvar Localidade"
            >
              +Salvar
            </button>

            <button
              onClick={() => setActiveTab('trips')}
              className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded-lg text-[10px] font-bold shadow transition-all"
              title="Sair"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Location Modal */}
        <LocationModal
          isOpen={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
          onSave={onSaveLocation}
          locationToEdit={locationToEdit}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-3 sm:py-5 space-y-4 font-['Inter',sans-serif]">
      
      {/* Driver Select & Shift Bar (Optimized for small mobile) */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-slate-900 rounded-2xl p-3.5 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-xl bg-white/20 text-slate-900 flex items-center justify-center font-bold shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="bg-slate-900 text-amber-400 text-[10px] px-2 py-0.5 rounded-full font-bold">Portal do Motorista</span>
            <h2 className="font-bold text-sm sm:text-base truncate mt-0.5 text-slate-900">
              {activeDriver ? `${activeDriver.name} (${activeDriver.vehicle})` : 'Selecione'}
            </h2>
            <p className="text-[11px] text-slate-800 truncate">Placa: {activeDriver?.licensePlate} • Tel: {activeDriver?.phone}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex-1 sm:flex-initial">
            <label className="block text-[10px] font-bold text-slate-900 uppercase mb-0.5">Motorista:</label>
            <select
              value={selectedDriverId}
              onChange={e => setSelectedDriverId(e.target.value)}
              className="w-full bg-white border rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-slate-900 focus:outline-none"
            >
              {drivers.map(drv => (
                <option key={drv.id} value={drv.id}>
                  {drv.name} - {drv.vehicle}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-900 uppercase mb-0.5">Data:</label>
            <input
              type="date"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="border rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-slate-900 focus:outline-none bg-white"
            />
          </div>
        </div>
      </div>



      {/* Driver Alerts Banner */}
      {driverAlerts.length > 0 && (
        <div className="bg-amber-500 text-slate-900 rounded-2xl p-3.5 shadow-lg border border-amber-600 flex items-center justify-between gap-3 animate-bounce">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h4 className="font-bold text-xs sm:text-sm truncate">
                {driverAlerts.length} {driverAlerts.length === 1 ? 'paciente avisou' : 'pacientes avisaram'} que a consulta terminou!
              </h4>
              <p className="text-[11px] truncate">Inicie o embarque de retorno.</p>
            </div>
          </div>
        </div>
      )}

      {/* Universal Back Button when in sub-tab */}
      {activeTab !== 'trips' && (
        <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
          <button
            onClick={() => setActiveTab('trips')}
            className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <span>⬅️ Voltar para Fila de Viagens</span>
          </button>
        </div>
      )}

      {/* Driver Navigation Tabs */}
      <div className="grid grid-cols-3 gap-1.5 w-full">
        <button
          onClick={() => setActiveTab('trips')}
          className={`px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 ${
            activeTab === 'trips' ? 'bg-amber-600 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Fila ({driverTrips.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('map')}
          className={`px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 ${
            (activeTab as string) === 'map' ? 'bg-amber-600 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">Mapa GPS</span>
        </button>

        <button
          onClick={() => setActiveTab('locations')}
          className={`px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 ${
            activeTab === 'locations' ? 'bg-amber-600 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="truncate">Locais ({locations.length})</span>
        </button>
      </div>



      {/* TAB: LOCATIONS MANAGEMENT */}
      {activeTab === 'locations' && (
        <div className="space-y-3">
          <div className="bg-slate-900 text-white p-3 rounded-xl flex items-center justify-between shadow">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('trips')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow"
              >
                <span>⬅️ Voltar</span>
              </button>
              <span className="font-bold text-xs sm:text-sm">📍 Gestão de Localidades Avulsas</span>
            </div>
            <button
              onClick={() => { setLocationToEdit(null); setIsLocationModalOpen(true); }}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Localidade</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {locations.map(loc => (
              <div key={loc.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                      loc.type === 'Partida' ? 'bg-blue-100 text-blue-800' :
                      loc.type === 'Ponto de Apoio' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {loc.type}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => { setLocationToEdit(loc); setIsLocationModalOpen(true); }}
                        className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg flex items-center gap-1 font-bold text-[11px] shadow-sm transition-all"
                        title="Editar Localidade"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { if (confirm(`Excluir ${loc.name}?`)) onDeleteLocation(loc.id); }}
                        className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg flex items-center gap-1 font-bold text-[11px] shadow-sm transition-all"
                        title="Excluir Localidade"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir</span>
                      </button>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{loc.name}</h4>
                  <p className="text-[11px] text-slate-600 mt-1">📍 {loc.address}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: TRIPS */}
      {activeTab === 'trips' && (
        <div className="space-y-3">
          <PatientLinkShare patients={patients} />

          <div className="space-y-3">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span>Fila de Viagens Escaladas ({driverTrips.length})</span>
            </h3>

            {driverTrips.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-200 text-xs">
                <p className="font-bold text-sm text-slate-800 mb-1">Nenhuma viagem escalada para este motorista nesta data.</p>
                <p>Verifique com a Secretaria a escala de viagens ou acesse a aba de Mapa GPS.</p>
              </div>
            ) : (
              driverTrips.map(trip => {
                const tripPatients = patients.filter(p => trip.patientIds.includes(p.id));
                const isPlanning = planningTripId === trip.id;

                return (
                  <div key={trip.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                      <div className="flex items-center gap-3">
                        <div className="bg-amber-500 text-slate-900 p-2.5 rounded-xl font-bold text-center shrink-0 min-w-[70px]">
                          <span className="text-[10px] block font-semibold">{trip.date.split('-').reverse().join('/')}</span>
                          <span className="text-sm">{trip.time}</span>
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base truncate">{trip.destination}</h4>
                          <p className="text-[11px] text-slate-600 truncate">Motivo: <b>{trip.specialtyOrReason}</b></p>
                          <p className="text-[11px] text-slate-600 font-medium truncate mt-0.5">
                            📍 <b>Saída:</b> {trip.departureLocation}
                          </p>
                        </div>
                      </div>

                      {/* Status update buttons */}
                      <div className="flex flex-col sm:items-end gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Atualizar Status:</span>
                        <div className="flex flex-wrap gap-1">
                          {(['boarding', 'departed', 'arrived', 'waiting_return', 'return_started', 'completed'] as TripStatus[]).map(st => (
                            <button
                              key={st}
                              onClick={() => onUpdateTripStatus(trip.id, st)}
                              className={`text-[10px] px-2.5 py-1 rounded-lg font-bold transition-all ${
                                trip.status === st
                                  ? 'bg-amber-500 text-slate-900 shadow-sm'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              {st === 'boarding' ? 'Embarque' :
                               st === 'departed' ? 'Partiu' :
                               st === 'arrived' ? 'Chegamos' :
                               st === 'waiting_return' ? 'Aguardando' :
                               st === 'return_started' ? 'Retornando' : 'Concluída'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Route Planner toggle button */}
                    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div className="text-xs text-slate-700 font-semibold flex items-center gap-1.5">
                        <Navigation className="w-4 h-4 text-emerald-600" />
                        <span>Planejador de Rota Otimizada & Combustível</span>
                      </div>
                      <button
                        onClick={() => setPlanningTripId(trip.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow transition-all flex items-center gap-1.5"
                      >
                        <span>🧭 Abrir GPS Tela Cheia</span>
                      </button>
                    </div>

                    {/* Fullscreen Route Planner Modal / Overlay */}
                    {isPlanning && (
                      <DriverRoutePlannerMap
                        trip={trip}
                        driver={activeDriver}
                        patients={patients}
                        locations={locations}
                        onSaveRoute={onSaveRoute}
                        onClose={() => setPlanningTripId(null)}
                      />
                    )}

                    {/* Passengers Queue */}
                    <div>
                      <h5 className="font-bold text-[11px] text-slate-700 uppercase mb-2">
                        Passageiros Escalados ({tripPatients.length}):
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {tripPatients.map(pat => {
                          const hasAlert = returnAlerts.some(a => a.tripId === trip.id && a.patientId === pat.id && a.status === 'pending');
                          const alertRecord = returnAlerts.find(a => a.tripId === trip.id && a.patientId === pat.id);

                          return (
                            <div key={pat.id} className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 text-xs ${hasAlert ? 'bg-amber-50 border-amber-300 shadow-sm' : 'bg-slate-50 border-slate-200'}`}>
                              <div className="min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900 truncate">{pat.fullName}</span>
                                  <a href={`tel:${pat.phone}`} className="text-blue-600 bg-blue-100 hover:bg-blue-200 px-2.5 py-1 rounded-lg flex items-center gap-1 text-[11px] font-bold shrink-0">
                                    <Phone className="w-3 h-3" /> Ligar
                                  </a>
                                </div>
                                <p className="text-[11px] text-slate-600 mt-1 truncate">
                                  📍 {pat.address.neighborhood} ({pat.address.villageOrSítio})
                                </p>
                                {pat.accessibilityNotes && (
                                  <p className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded mt-1 w-fit">
                                    ⚠️ {pat.accessibilityNotes}
                                  </p>
                                )}
                              </div>

                              {hasAlert && (
                                <div className="bg-amber-200 text-amber-900 p-2 rounded-lg text-[11px] font-bold flex items-center gap-1.5">
                                  <Bell className="w-3.5 h-3.5 animate-bounce shrink-0" />
                                  <div className="min-w-0 truncate">
                                    <span>Consulta terminada às {alertRecord?.timestamp}!</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Location Modal */}
      <LocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSave={onSaveLocation}
        locationToEdit={locationToEdit}
      />

    </div>
  );
}
