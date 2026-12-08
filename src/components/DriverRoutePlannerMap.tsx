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

  const [waypoints, setWaypoints] = useState<Array<{ lat: number; lng: number; label: string; locationType?: string }>>(() => {
    if (trip.routeWaypoints && trip.routeWaypoints.length > 0) {
      return trip.routeWaypoints;
    }
    return [
      { lat: -9.3245, lng: -37.7680, label: 'Saída SMS Inhapi', locationType: 'Secretaria' },
      { lat: -9.5715, lng: -36.7820, label: 'Ponto de Apoio (Base TFD)', locationType: 'Ponto de Apoio' },
      { lat: trip.destinationLat || -9.6658, lng: trip.destinationLng || -35.7350, label: trip.destination, locationType: 'Hospital' },
      { lat: -9.5715, lng: -36.7820, label: 'Retorno Ponto de Apoio', locationType: 'Ponto de Apoio' },
      { lat: -9.3245, lng: -37.7680, label: 'Retorno SMS Inhapi', locationType: 'Secretaria' }
    ];
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [currentGpsPos, setCurrentGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [routeStats, setRouteStats] = useState<{ distanceKm: string; durationMinutes: number } | null>(null);
  const [autoCenter, setAutoCenter] = useState(true);

  // Modal form state for saving a location
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingLat, setPendingLat] = useState<number | null>(null);
  const [pendingLng, setPendingLng] = useState<number | null>(null);
  const [locationName, setLocationName] = useState('');
  const [locationType, setLocationType] = useState('Hospital');

  // Fetch OSRM multi-leg road route geometry with distinct segment colors
  useEffect(() => {
    let isMounted = true;
    async function fetchMultiLegRoutes() {
      if (waypoints.length < 2) return;
      try {
        const map = mapInstanceRef.current;
        if (!map) return;

        // Clear existing polylines
        map.eachLayer(layer => {
          if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) {
            map.removeLayer(layer);
          }
        });

        let totalDistance = 0;
        let totalDuration = 0;
        const segmentColors = ['#2563eb', '#059669', '#d97706', '#9333ea', '#dc2626', '#0284c7', '#16a34a', '#ca8a04'];

        for (let i = 0; i < waypoints.length - 1; i++) {
          const p1 = waypoints[i];
          const p2 = waypoints[i + 1];
          const color = segmentColors[i % segmentColors.length];

          try {
            const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${p1.lng},${p1.lat};${p2.lng},${p2.lat}?overview=full&geometries=geojson`);
            if (res.ok) {
              const data = await res.json();
              if (data.routes && data.routes.length > 0) {
                const route = data.routes[0];
                totalDistance += route.distance;
                totalDuration += route.duration;
                const latLngs = route.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]] as [number, number]);
                L.polyline(latLngs, { color, weight: 6, opacity: 0.9 }).addTo(map)
                  .bindTooltip(`Trecho ${i + 1} ➔ ${i + 2} (${(route.distance / 1000).toFixed(1)} km)`, { sticky: true });
                continue;
              }
            }
          } catch {
            // fallback
          }

          // Fallback straight line leg
          const latLngs: Array<[number, number]> = [[p1.lat, p1.lng], [p2.lat, p2.lng]];
          L.polyline(latLngs, { color, weight: 6, opacity: 0.85, dashArray: '4, 4' }).addTo(map);
          const dist = Math.hypot(p2.lat - p1.lat, p2.lng - p1.lng) * 111;
          totalDistance += dist * 1000;
          totalDuration += dist * 60;
        }

        if (isMounted) {
          setRouteStats({
            distanceKm: (totalDistance / 1000).toFixed(1),
            durationMinutes: Math.round(totalDuration / 60)
          });
        }
      } catch (e) {
        console.warn('Multi-leg routing error:', e);
      }
    }
    fetchMultiLegRoutes();
    return () => { isMounted = false; };
  }, [waypoints]);

  const handleOptimizeRoute = () => {
    if (waypoints.length < 2) {
      alert('Adicione pelo menos a saída e o destino para otimizar.');
      return;
    }
    const start = waypoints[0]; // Ponto de origem (Saída)
    const finalReturn = waypoints[waypoints.length - 1] || start; // Volta para o ponto de origem
    
    // Ponto de Apoio
    const existingApoio = waypoints.find(w => w.label.toLowerCase().includes('apoio') || w.locationType === 'Ponto de Apoio');
    const apoio = existingApoio || { lat: -9.5715, lng: -36.7820, label: 'Ponto de Apoio (Base TFD)', locationType: 'Ponto de Apoio' };

    // Intermediate patient destinations (excluding origin start, final return, and apoio stops)
    const destinations = waypoints.filter((w, idx) => idx !== 0 && idx !== waypoints.length - 1 && !w.label.toLowerCase().includes('apoio'));

    // Nearest neighbor distribution starting from Ponto de Apoio
    const optimizedMiddle = [];
    let current = apoio;
    let remaining = [...destinations];

    while (remaining.length > 0) {
      let nearestIdx = 0;
      let minDist = Infinity;
      remaining.forEach((wp, idx) => {
        const dist = Math.hypot(wp.lat - current.lat, wp.lng - current.lng);
        if (dist < minDist) {
          minDist = dist;
          nearestIdx = idx;
        }
      });
      current = remaining[nearestIdx];
      optimizedMiddle.push(current);
      remaining.splice(nearestIdx, 1);
    }

    const returnApoio = { ...apoio, label: 'Retorno ao Ponto de Apoio' };

    // Sequence: 1. Origem -> 2. Ponto de Apoio -> 3. Distribuição de Pacientes -> 4. Volta ao Ponto de Apoio -> 5. Volta ao Ponto de Origem
    const optimized = [start, apoio, ...optimizedMiddle, returnApoio, finalReturn];

    setWaypoints(optimized);
    const dest = optimized[optimized.length - 1];
    onSaveRoute(trip.id, optimized, dest?.lat, dest?.lng);
    alert('✨ Rota otimizada: Saída ➔ Ponto de Apoio (1ª parada) ➔ Distribuição de Pacientes ➔ Retorno ao Ponto de Apoio ➔ Volta ao Ponto de Origem!');
  };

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

          if (mapInstanceRef.current && autoCenter) {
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
        html: `<div style="background-color: #059669; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" title="Você (${driver.name})">🚐</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      L.marker([currentGpsPos.lat, currentGpsPos.lng], { icon: gpsIcon }).addTo(map)
        .bindPopup(`<b>Sua Posição GPS Atual</b><br>Motorista: ${driver.name}<br>Veículo: ${driver.vehicle}`);
    }

    waypoints.forEach((wp, idx) => {
      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #2563eb; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: bold; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" title="${idx + 1}. ${wp.label}">${idx + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      L.marker([wp.lat, wp.lng], { icon }).addTo(map)
        .bindPopup(`<b>Parada #${idx + 1}</b><br><b>Tipo:</b> ${wp.locationType || 'Local'}<br>${wp.label}<br>Lat: ${wp.lat.toFixed(4)}, Lng: ${wp.lng.toFixed(4)}`);
    });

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

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 relative font-['Inter',sans-serif]">
      <div className="w-full h-full absolute inset-0">
        <div ref={mapRef} className="w-full h-full absolute inset-0" />
      </div>

      {/* Floating Fullscreen Header with Back Button & External GPS buttons */}
      <div className="absolute top-3 left-3 right-3 z-50 bg-slate-900/90 backdrop-blur-md text-white px-3 py-2.5 flex flex-wrap items-center justify-between border border-slate-700/60 rounded-2xl shadow-2xl gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <span>⬅️ Voltar</span>
          </button>
          <div>
            <h3 className="font-bold text-xs sm:text-sm text-amber-400">🧭 GPS & Rota • {trip.destination}</h3>
            <p className="text-[10px] text-slate-400">Motorista: {driver.name} ({driver.vehicle})</p>
          </div>
          {routeStats && (
            <div className="bg-blue-950 px-3 py-1.5 rounded-xl border border-blue-700/60 text-xs font-bold text-emerald-300 hidden sm:flex items-center gap-2">
              <span>🛣️ {routeStats.distanceKm} km</span>
              <span>•</span>
              <span>⏱️ {Math.floor(routeStats.durationMinutes / 60)}h {routeStats.durationMinutes % 60}m</span>
            </div>
          )}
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
            onClick={() => setAutoCenter(!autoCenter)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow transition-all ${
              autoCenter ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
            }`}
            title="Ativar ou desativar centralização automática no seu GPS"
          >
            <span>🎯 Auto-Center: {autoCenter ? 'LIGADO' : 'DESLIGADO'}</span>
          </button>
        </div>
      </div>



      {savedSuccess && (
        <div className="absolute top-20 left-3 right-3 z-50 bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold text-center shadow-lg">
          ✅ Rota e localidade sincronizadas em tempo real com a Secretaria!
        </div>
      )}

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
                  <option value="Ponto de Apoio">Ponto de Apoio</option>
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
