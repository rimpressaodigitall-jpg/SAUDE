import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Trip, Driver, Patient, LocationItem } from '../types';
import { MapPin, Navigation, Plus, Save, Sparkles, ArrowLeft, Crosshair, X, ExternalLink, CheckCircle } from 'lucide-react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

interface DriverRoutePlannerMapProps {
  trip: Trip;
  driver: Driver;
  patients: Patient[];
  locations: LocationItem[];
  onSaveRoute: (tripId: string, waypoints: Array<{ lat: number; lng: number; label: string; locationType?: string }>, destLat?: number, destLng?: number) => void;
  onClose: () => void;
}

export function DriverRoutePlannerMap({ trip, driver, patients, locations, onSaveRoute, onClose }: DriverRoutePlannerMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const [waypoints, setWaypoints] = useState<Array<{ lat: number; lng: number; label: string; locationType?: string }>>(() => {
    if (trip.routeWaypoints && trip.routeWaypoints.length > 0) {
      return trip.routeWaypoints;
    }
    return [
      { lat: -9.3245, lng: -37.7680, label: 'Saída SMS Inhapi', locationType: 'Secretaria' },
      { lat: -9.5715, lng: -36.7820, label: 'Ponto de Apoio (Base TFD)', locationType: 'Ponto de Apoio' },
      { lat: trip.destinationLat || -9.6658, lng: trip.destinationLng || -35.7350, label: trip.destination, locationType: 'Hospital' }
    ];
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [currentGpsPos, setCurrentGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [routeStats, setRouteStats] = useState<{ distanceKm: string; durationMinutes: number } | null>(null);
  const [autoCenter, setAutoCenter] = useState(true);
  const [includeReturn, setIncludeReturn] = useState(true);
  const [highlightList, setHighlightList] = useState(false);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLocationsDrawerOpen, setIsLocationsDrawerOpen] = useState(false);
  const [pendingLat, setPendingLat] = useState<number | null>(null);
  const [pendingLng, setPendingLng] = useState<number | null>(null);
  const [locationName, setLocationName] = useState('');
  const [locationType, setLocationType] = useState('Hospital');

  const getOptimizedWaypoints = (currentWaypoints: Array<{ lat: number; lng: number; label: string; locationType?: string }>) => {
    if (currentWaypoints.length < 2) return currentWaypoints;
    const start = currentWaypoints[0];
    const finalReturn = includeReturn ? (currentWaypoints[currentWaypoints.length - 1] || start) : null;
    const existingApoio = currentWaypoints.find(w => w.label.toLowerCase().includes('apoio') || w.locationType === 'Ponto de Apoio');
    const apoio = existingApoio || { lat: -9.5715, lng: -36.7820, label: 'Ponto de Apoio (Base TFD)', locationType: 'Ponto de Apoio' };

    const destinations = currentWaypoints.filter((w, idx) => idx !== 0 && idx !== currentWaypoints.length - 1 && !w.label.toLowerCase().includes('apoio'));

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

    let optimized = [start, apoio, ...optimizedMiddle];
    if (includeReturn) {
      const returnApoio = { ...apoio, label: 'Retorno ao Ponto de Apoio' };
      optimized.push(returnApoio);
      optimized.push(finalReturn || start);
    }
    return optimized;
  };

  // Fetch OSRM multi-leg road route geometry with distinct segment colors
  useEffect(() => {
    let isMounted = true;
    async function fetchMultiLegRoutes() {
      if (waypoints.length < 2) return;
      try {
        const map = mapInstanceRef.current;
        if (!map) return;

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

  const handleFinalizeAndOptimizeRoute = () => {
    if (waypoints.length < 2) {
      alert('Adicione pelo menos a saída e o destino para finalizar.');
      return;
    }
    const optimized = getOptimizedWaypoints(waypoints);
    setWaypoints(optimized);
    const dest = optimized[optimized.length - 1];
    onSaveRoute(trip.id, optimized, dest?.lat, dest?.lng);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1500);
  };

  // Automatically fetch GPS position & watch position to push to Firebase in real-time
  useEffect(() => {
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setCurrentGpsPos({ lat, lng });

          try {
            await setDoc(doc(db, 'drivers', driver.id), { currentLat: lat, currentLng: lng }, { merge: true });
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
  }, [driver.id, autoCenter]);

  // Leaflet Map initialization and marker rendering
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
        setLocationName('Novo Local');
        setLocationType('Hospital');
        setIsModalOpen(true);
      });

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer) && !(layer instanceof L.Polyline)) {
        map.removeLayer(layer);
      }
    });

    if (currentGpsPos) {
      const gpsIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #059669; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);" title="Você (${driver.name})">🚐</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
      L.marker([currentGpsPos.lat, currentGpsPos.lng], { icon: gpsIcon }).addTo(map)
        .bindPopup(`<b>Sua Posição GPS Atual</b><br>Motorista: ${driver.name}<br>Veículo: ${driver.vehicle}`);
    }

    // Render all saved locations with category icons & name labels above
    locations.forEach(loc => {
      if (loc.lat !== undefined && loc.lng !== undefined) {
        let emoji = '📍';
        let bgColor = '#059669';
        const lower = (loc.type + ' ' + loc.name).toLowerCase();
        if (lower.includes('hospital')) { emoji = '🏥'; bgColor = '#dc2626'; }
        else if (lower.includes('clinica') || lower.includes('clínica') || lower.includes('médico')) { emoji = '🩺'; bgColor = '#2563eb'; }
        else if (lower.includes('posto') || lower.includes('ubs')) { emoji = '🏥'; bgColor = '#0284c7'; }
        else if (lower.includes('apoio') || lower.includes('base')) { emoji = '🛡️'; bgColor = '#d97706'; }
        else if (lower.includes('casa') || lower.includes('residência') || lower.includes('residencia')) { emoji = '🏠'; bgColor = '#9333ea'; }
        else if (lower.includes('lab') || lower.includes('exame')) { emoji = '🔬'; bgColor = '#0d9488'; }

        const icon = L.divIcon({
          className: 'custom-div-icon',
          html: `
            <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); pointer-events: none;">
              <div style="background: rgba(15, 23, 42, 0.9); color: white; padding: 2px 6px; border-radius: 6px; font-size: 10px; font-weight: bold; white-space: nowrap; margin-bottom: 2px; box-shadow: 0 2px 4px rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.3);">
                ${loc.name}
              </div>
              <div style="background-color: ${bgColor}; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 17px; border: 2px solid white; box-shadow: 0 3px 8px rgba(0,0,0,0.5); pointer-events: auto; cursor: pointer;">
                ${emoji}
              </div>
            </div>
          `,
          iconSize: [34, 52],
          iconAnchor: [17, 52]
        });

        const marker = L.marker([loc.lat, loc.lng], { icon }).addTo(map)
          .bindPopup(`
            <div style="font-family: Inter, sans-serif; min-width: 180px;">
              <b>${loc.name}</b><br>
              <span style="font-size: 11px; color: #64748b;">Tipo: ${loc.type}</span><br>
              <p style="font-size: 11px; margin: 4px 0;">${loc.address}</p>
              <div style="margin-top:8px; display:flex; flex-direction:column; gap:4px;">
                <button class="select-trip-btn" style="background:#059669; color:white; padding:6px 10px; border-radius:6px; font-size:11px; font-weight:bold; border:none; cursor:pointer; text-align:center;">⭐ Adicionar à Rota Otimizada</button>
                <div style="display:flex; gap:4px;">
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}&travelmode=driving" target="_blank" style="background:#2563eb; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold; flex:1; text-align:center;">🧭 Google Maps</a>
                  <a href="https://www.waze.com/ul?ll=${loc.lat},${loc.lng}&navigate=yes" target="_blank" style="background:#0284c7; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold; flex:1; text-align:center;">🚗 Waze</a>
                </div>
              </div>
            </div>
          `);

        // Clicking marker directly or via popup button instantly adds and auto-optimizes route
        const addLocationToRoute = () => {
          setWaypoints(prev => {
            if (prev.some(w => Math.abs(w.lat - loc.lat!) < 0.0001 && Math.abs(w.lng - loc.lng!) < 0.0001)) {
              alert(`O local "${loc.name}" já está na rota.`);
              return prev;
            }
            const updated = [...prev, { lat: loc.lat!, lng: loc.lng!, label: loc.name, locationType: loc.type }];
            return getOptimizedWaypoints(updated);
          });
          setHighlightList(true);
          setTimeout(() => setHighlightList(false), 2500);
          alert(`⭐ "${loc.name}" adicionado e rota otimizada com sucesso!`);
          map.closePopup();
        };

        marker.on('click', () => {
          addLocationToRoute();
        });

        marker.on('popupopen', (e) => {
          const popupNode = e.popup.getElement();
          if (!popupNode) return;
          const btn = popupNode.querySelector('.select-trip-btn');
          if (btn) {
            (btn as HTMLElement).onclick = (ev) => {
              ev.stopPropagation();
              addLocationToRoute();
            };
          }
        });
      }
    });

    // Render active route waypoints
    waypoints.forEach((wp, idx) => {
      const icon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #2563eb; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: bold; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" title="${idx + 1}. ${wp.label}">${idx + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      L.marker([wp.lat, wp.lng], { icon }).addTo(map)
        .bindPopup(`<b>Parada #${idx + 1} na Rota</b><br><b>Tipo:</b> ${wp.locationType || 'Local'}<br>${wp.label}`);
    });

    setTimeout(() => {
      map.invalidateSize();
    }, 250);

  }, [waypoints, locations, currentGpsPos, driver]);

  const handleSaveLocationForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingLat === null || pendingLng === null) return;
    const label = locationName.trim() || 'Novo Local';
    const newWp = { lat: pendingLat, lng: pendingLng, label, locationType };
    setWaypoints(prev => {
      const updated = [...prev, newWp];
      return getOptimizedWaypoints(updated);
    });
    setHighlightList(true);
    setTimeout(() => setHighlightList(false), 2500);
    setIsModalOpen(false);
    alert(`📍 Local "${label}" adicionado e rota otimizada com sucesso!`);
  };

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
    <div className="fixed inset-0 z-50 bg-slate-900 font-['Inter',sans-serif] flex flex-col">
      {/* Solid Top Header (Zero Map Overlap) */}
      <div className="shrink-0 bg-slate-900 border-b border-slate-800 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <span>⬅️ Voltar</span>
          </button>
          <div>
            <h3 className="font-bold text-sm text-amber-400">🧭 GPS & Rota • {trip.destination}</h3>
            <p className="text-[11px] text-slate-400">Motorista: {driver.name} ({driver.vehicle})</p>
          </div>
          {routeStats && (
            <div className="bg-blue-950 px-3 py-1.5 rounded-xl border border-blue-700/60 text-xs font-bold text-emerald-300 hidden sm:flex items-center gap-2">
              <span>🛣️ {routeStats.distanceKm} km</span>
              <span>•</span>
              <span>⏱️ {Math.floor(routeStats.durationMinutes / 60)}h {routeStats.durationMinutes % 60}m</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsLocationsDrawerOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <MapPin className="w-4 h-4" />
            <span>Locais Salvos ({locations.length})</span>
          </button>

          <button
            onClick={handleOpenGoogleMaps}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shadow"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Google Maps</span>
          </button>

          <button
            onClick={handleOpenWaze}
            className="bg-sky-500 hover:bg-sky-600 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shadow"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Waze</span>
          </button>

          <button
            onClick={() => setAutoCenter(!autoCenter)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-all ${
              autoCenter ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
            }`}
          >
            <span>🎯 GPS: {autoCenter ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={handleFinalizeAndOptimizeRoute}
            className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow animate-pulse"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Finalizar Rota ⭐</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold text-center shrink-0">
          ✅ Rota otimizada e salva com sucesso no sistema e Firestore!
        </div>
      )}

      {/* Map Container (100% Unobstructed Middle Flex Area) */}
      <div className="flex-1 relative w-full h-full">
        <div ref={mapRef} className="w-full h-full absolute inset-0" />
      </div>

      {/* Solid Bottom Waypoints & Options Bar (Zero Map Overlap) */}
      <div className={`shrink-0 border-t p-3 shadow-2xl z-30 space-y-2 transition-all duration-300 ${
        highlightList ? 'bg-slate-900 border-amber-500 ring-4 ring-amber-500/60' : 'bg-slate-900 border-slate-800'
      }`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-1">
            <span className="text-xs font-bold text-amber-400 shrink-0">📍 Rota Otimizada ({waypoints.length} paradas):</span>
            <div className="flex items-center gap-2">
              {waypoints.map((wp, idx) => (
                <div key={idx} className="bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-xl text-xs text-white shrink-0 flex items-center gap-2 shadow">
                  <span>#{idx + 1} <b>{wp.label}</b></span>
                  <button
                    onClick={() => {
                      const updated = waypoints.filter((_, i) => i !== idx);
                      setWaypoints(updated);
                    }}
                    className="text-red-400 hover:text-red-300 font-bold px-1"
                    title="Remover ponto"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-end">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              <input
                type="checkbox"
                checked={includeReturn}
                onChange={e => setIncludeReturn(e.target.checked)}
                className="rounded border-slate-600 text-amber-500 focus:ring-amber-500 w-4 h-4"
              />
              <span>🔄 Incluir volta para o local de partida</span>
            </label>
          </div>
        </div>
      </div>

      {/* Quick Select Locations Modal / Drawer */}
      {isLocationsDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-hidden border border-slate-100 flex flex-col p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                📍 Selecionar Locais Salvos para a Rota
              </h3>
              <button onClick={() => setIsLocationsDrawerOpen(false)} className="text-slate-500 hover:text-slate-800 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {locations.map(loc => {
                const isSelected = waypoints.some(w => Math.abs(w.lat - (loc.lat || 0)) < 0.0001 && Math.abs(w.lng - (loc.lng || 0)) < 0.0001);

                return (
                  <div key={loc.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">{loc.type}</span>
                      <h4 className="font-bold text-slate-900 text-sm mt-1">{loc.name}</h4>
                      <p className="text-slate-600 text-[11px]">📍 {loc.address}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (loc.lat === undefined || loc.lng === undefined) return;
                        if (isSelected) {
                          alert(`O local "${loc.name}" já está na rota.`);
                          return;
                        }
                        setWaypoints(prev => {
                          const updated = [...prev, { lat: loc.lat!, lng: loc.lng!, label: loc.name, locationType: loc.type }];
                          return getOptimizedWaypoints(updated);
                        });
                        setHighlightList(true);
                        setTimeout(() => setHighlightList(false), 2500);
                        alert(`⭐ "${loc.name}" adicionado e rota otimizada com sucesso!`);
                      }}
                      disabled={isSelected}
                      className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 shadow transition-all ${
                        isSelected ? 'bg-emerald-100 text-emerald-800 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {isSelected ? '✓ Adicionado' : '+ Adicionar à Rota'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                onClick={() => setIsLocationsDrawerOpen(false)}
                className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold shadow"
              >
                Concluir Seleção
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for Naming and Categorizing Location */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                📍 Adicionar Ponto à Rota
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-slate-800 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLocationForm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome do Ponto / Local *</label>
                <input
                  type="text"
                  required
                  value={locationName}
                  onChange={e => setLocationName(e.target.value)}
                  placeholder="Ex: Parada Paciente João"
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
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 rounded-xl text-xs font-bold shadow"
                >
                  Adicionar à Rota ⭐
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
