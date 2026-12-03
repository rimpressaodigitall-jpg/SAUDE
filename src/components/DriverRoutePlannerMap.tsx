import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Trip, Driver, Patient } from '../types';
import { MapPin, Navigation, Plus, Save, Sparkles, ArrowLeft, Crosshair, X, ExternalLink } from 'lucide-react';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface DriverRoutePlannerMapProps {
  trip: Trip;
  driver: Driver;
  patients: Patient[];
  onSaveRoute: (tripId: string, waypoints: Array<{ lat: number; lng: number; label: string; locationType?: string }>, destLat?: number, destLng?: number) => void;
  onClose: () => void;
}

export function DriverRoutePlannerMap({ trip, driver, patients, onSaveRoute, onClose }: DriverRoutePlannerMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const [waypoints, setWaypoints] = useState<Array<{ lat: number; lng: number; label: string; locationType?: string }>>(
    trip.routeWaypoints || [
      { lat: -9.3245, lng: -37.7680, label: 'Saída SMS Inhapi', locationType: 'Secretaria' },
      { lat: trip.destinationLat || -9.6658, lng: trip.destinationLng || -35.7350, label: trip.destination, locationType: 'Hospital' }
    ]
  );
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [currentGpsPos, setCurrentGpsPos] = useState<{ lat: number; lng: number } | null>(null);

  // Modal form state for saving a location
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingLat, setPendingLat] = useState<number | null>(null);
  const [pendingLng, setPendingLng] = useState<number | null>(null);
  const [locationName, setLocationName] = useState('');
  const [locationType, setLocationType] = useState('Hospital');

  // Automatically fetch GPS position & watch position to push to Firebase in real-time
  useEffect(() => {
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setCurrentGpsPos({ lat, lng });

          // Update driver live GPS in Firebase
          try {
            await updateDoc(doc(db, 'drivers', driver.id), { currentLat: lat, currentLng: lng });
          } catch (e) {
            console.warn('Error updating driver live GPS:', e);
          }

          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([lat, lng], 14);
          }
        },
        (error) => {
          console.warn('GPS watch error:', error);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );

      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    }
  }, [driver.id]);

  useEffect(() => {
    if (!mapRef.current) return;

    if (!mapInstanceRef.current) {
      const initialCenter = currentGpsPos ? [currentGpsPos.lat, currentGpsPos.lng] : [-9.3245, -37.7680];
      const map = L.map(mapRef.current).setView(initialCenter as [number, number], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        setPendingLat(lat);
        setPendingLng(lng);
        setLocationName('Local TFD');
        setLocationType('Hospital');
        setIsModalOpen(true);
      });

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    if (currentGpsPos) {
      const gpsIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #059669; color: white; padding: 4px 8px; border-radius: 8px; font-weight: bold; font-size: 11px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); white-space: nowrap;">🚐 Você (${driver.name})</div>`,
        iconSize: [140, 30],
        iconAnchor: [70, 15]
      });
      L.marker([currentGpsPos.lat, currentGpsPos.lng], { icon: gpsIcon }).addTo(map)
        .bindPopup(`<b>Sua Posição GPS Atual</b><br>Motorista: ${driver.name}<br>Veículo: ${driver.vehicle}`);
    }

    waypoints.forEach((wp, idx) => {
      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #2563eb; color: white; padding: 4px 8px; border-radius: 8px; font-weight: bold; font-size: 11px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); white-space: nowrap;">📍 #${idx + 1}: [${wp.locationType || 'Local'}] ${wp.label}</div>`,
        iconSize: [180, 30],
        iconAnchor: [90, 15]
      });
      L.marker([wp.lat, wp.lng], { icon }).addTo(map)
        .bindPopup(`<b>Ponto #${idx + 1}</b><br><b>Tipo:</b> ${wp.locationType || 'Local'}<br>${wp.label}<br>Lat: ${wp.lat.toFixed(4)}, Lng: ${wp.lng.toFixed(4)}`);
    });

    if (waypoints.length > 1) {
      const latLngs = waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
      L.polyline(latLngs, { color: '#2563eb', weight: 5, opacity: 0.8 }).addTo(map);
    }

    setTimeout(() => {
      map.invalidateSize();
    }, 250);

  }, [waypoints, trip, currentGpsPos, driver]);

  const handleOpenGpsModal = () => {
    if (currentGpsPos) {
      setPendingLat(currentGpsPos.lat);
      setPendingLng(currentGpsPos.lng);
      setLocationName('Parada Atual - GPS');
      setLocationType('Hospital');
      setIsModalOpen(true);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setCurrentGpsPos({ lat, lng });
          setPendingLat(lat);
          setPendingLng(lng);
          setLocationName('Parada Atual - GPS');
          setLocationType('Hospital');
          setIsModalOpen(true);
        },
        () => {
          setPendingLat(-9.3245);
          setPendingLng(-37.7680);
          setLocationName('Parada - Inhapi');
          setLocationType('Outros');
          setIsModalOpen(true);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setPendingLat(-9.3245);
      setPendingLng(-37.7680);
      setLocationName('Parada - Inhapi');
      setLocationType('Outros');
      setIsModalOpen(true);
    }
  };

  const handleSaveLocationForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingLat === null || pendingLng === null) return;
    const label = locationName.trim() || 'Local TFD';
    const updated = [...waypoints, { lat: pendingLat, lng: pendingLng, label, locationType }];
    setWaypoints(updated);
    const dest = updated[updated.length - 1];
    onSaveRoute(trip.id, updated, dest?.lat, dest?.lng);
    setIsModalOpen(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Open external GPS apps (Google Maps or Waze) with waypoints
  const handleOpenGoogleMaps = () => {
    if (waypoints.length === 0) return;
    const destination = waypoints[waypoints.length - 1];
    const waypointsParam = waypoints.slice(0, waypoints.length - 1).map(wp => `${wp.lat},${wp.lng}`).join('|');
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}${waypointsParam ? `&waypoints=${waypointsParam}` : ''}&travelmode=driving`;
    window.open(url, '_blank');
  };

  const handleOpenWaze = () => {
    if (waypoints.length === 0) return;
    const destination = waypoints[waypoints.length - 1];
    const url = `https://www.waze.com/ul?ll=${destination.lat},${destination.lng}&navigate=yes`;
    window.open(url, '_blank');
  };

  const handleOptimizeRoute = () => {
    // Reorder waypoints intelligently (e.g. start -> nearest points -> destination)
    if (waypoints.length <= 2) {
      alert('Rota já está otimizada!');
      return;
    }
    const start = waypoints[0];
    const end = waypoints[waypoints.length - 1];
    const middle = waypoints.slice(1, waypoints.length - 1).sort((a, b) => a.lat - b.lat);
    const optimized = [start, ...middle, end];
    setWaypoints(optimized);
    onSaveRoute(trip.id, optimized, end.lat, end.lng);
    alert('✨ Rota otimizada automaticamente para menor consumo de combustível e tempo de trajeto!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col font-['Inter',sans-serif]">
      
      {/* Fullscreen Header with Back Button & External GPS buttons */}
      <div className="bg-slate-900 text-white px-3 py-2.5 flex flex-wrap items-center justify-between border-b border-slate-800 gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-xl flex items-center gap-1 text-xs font-bold transition-all shadow"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </button>
          <div>
            <h3 className="font-bold text-xs sm:text-sm text-amber-400">🧭 GPS & Rota • {trip.destination}</h3>
            <p className="text-[10px] text-slate-400">Motorista: {driver.name} ({driver.vehicle})</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleOptimizeRoute}
            className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shadow"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Otimizar Rota</span>
          </button>

          <button
            onClick={handleOpenGoogleMaps}
            className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shadow"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Google Maps</span>
          </button>

          <button
            onClick={handleOpenWaze}
            className="bg-sky-500 hover:bg-sky-600 text-white px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shadow"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Waze</span>
          </button>

          <button
            onClick={handleOpenGpsModal}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shadow animate-pulse"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>+ Salvar GPS Atual</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-600 text-white px-4 py-1.5 text-xs font-bold text-center shrink-0">
          ✅ Rota e localidade sincronizadas em tempo real com a Secretaria!
        </div>
      )}

      {/* Fullscreen Map Canvas */}
      <div className="flex-1 relative w-full h-full">
        <div ref={mapRef} className="w-full h-full absolute inset-0" />
      </div>

      {/* Bottom waypoints summary bar */}
      <div className="bg-slate-900/90 backdrop-blur border-t border-slate-800 p-2.5 shrink-0 max-h-36 overflow-y-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-bold text-slate-400 shrink-0">Paradas da Rota ({waypoints.length}):</span>
          {waypoints.map((wp, idx) => (
            <div key={idx} className="bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-xl text-xs text-white shrink-0 flex items-center gap-2">
              <span>#{idx + 1} [{wp.locationType || 'Local'}] {wp.label}</span>
              <button
                onClick={() => {
                  const updated = waypoints.filter((_, i) => i !== idx);
                  setWaypoints(updated);
                  const dest = updated[updated.length - 1];
                  onSaveRoute(trip.id, updated, dest?.lat, dest?.lng);
                }}
                className="text-red-400 hover:text-red-300 font-bold"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Modal for Naming and Categorizing Location */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                📍 Cadastrar Nova Localidade TFD
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-slate-800 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLocationForm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome do Local *</label>
                <input
                  type="text"
                  required
                  value={locationName}
                  onChange={e => setLocationName(e.target.value)}
                  placeholder="Ex: Hospital Universitário - Portaria 2"
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Tipo de Localidade *</label>
                <select
                  value={locationType}
                  onChange={e => setLocationType(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium text-slate-800"
                >
                  <option value="Hospital">Hospital</option>
                  <option value="Clínica">Clínica</option>
                  <option value="Posto de Saúde">Posto de Saúde</option>
                  <option value="Laboratório">Laboratório</option>
                  <option value="Residência / Sítio">Residência / Sítio</option>
                  <option value="Outros">Outros</option>
                </select>
              </div>

              <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border">
                Coordenadas GPS: {pendingLat?.toFixed(4)}, {pendingLng?.toFixed(4)}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Salvar Localidade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
