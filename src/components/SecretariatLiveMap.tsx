import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Trip, Driver, Patient } from '../types';
import { Maximize2, Minimize2 } from 'lucide-react';

interface SecretariatLiveMapProps {
  trips: Trip[];
  drivers: Driver[];
  patients: Patient[];
  selectedDate: string;
}

export function SecretariatLiveMap({ trips, drivers, patients, selectedDate }: SecretariatLiveMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const todayTrips = trips.filter(t => t.date === selectedDate);

  const getVehicleEmoji = (vehicleName?: string) => {
    if (!vehicleName) return '🚐';
    const v = vehicleName.toLowerCase();
    if (v.includes('ônibus') || v.includes('micro')) return '🚌';
    if (v.includes('ambulância') || v.includes('uti')) return '🚑';
    if (v.includes('carro') || v.includes('doblò')) return '🚗';
    return '🚐';
  };

  const getLocationEmoji = (type?: string) => {
    switch (type) {
      case 'Hospital': return '🏥';
      case 'Clínica': return '🏨';
      case 'Posto de Saúde': return '🩺';
      case 'Ponto de Apoio': return '🏠';
      case 'Laboratório': return '🔬';
      case 'Residência / Sítio': return '🏠';
      default: return '📍';
    }
  };

  const [mapStyle, setMapStyle] = useState<'osm' | 'satellite' | 'light' | 'dark'>('osm');
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapRef.current, { zoomControl: false }).setView([-9.3245, -37.7680], 9);
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      const url = mapStyle === 'satellite' 
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : mapStyle === 'light'
        ? 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
        : mapStyle === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

      const layer = L.tileLayer(url, {
        attribution: '&copy; OpenStreetMap & Esri Contributors'
      }).addTo(map);
      tileLayerRef.current = layer;
      mapInstanceRef.current = map;
    } else {
      const map = mapInstanceRef.current;
      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
      }
      const url = mapStyle === 'satellite' 
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : mapStyle === 'light'
        ? 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
        : mapStyle === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

      const layer = L.tileLayer(url, {
        attribution: '&copy; OpenStreetMap & Esri Contributors'
      }).addTo(map);
      tileLayerRef.current = layer;
    }


    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    // Add Inhapi Secretariat Marker
    const inhapiIcon = L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: #1e3a8a; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" title="SMS Inhapi (Sede)">🏥</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    L.marker([-9.3245, -37.7680], { icon: inhapiIcon }).addTo(map)
      .bindPopup('<b>Secretaria Municipal de Saúde de Inhapi - AL</b>');

    // Add active drivers with live telemetry tracking & vehicle-specific icons
    drivers.forEach(driver => {
      if (driver.currentLat && driver.currentLng) {
        const activeTrip = todayTrips.find(t => t.driverId === driver.id && t.status !== 'completed');
        const emoji = getVehicleEmoji(driver.vehicle);
        const driverIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div style="background-color: #d97706; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" title="${driver.name} (${activeTrip ? activeTrip.status : 'Ativo'})">${emoji}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        L.marker([driver.currentLat, driver.currentLng], { icon: driverIcon }).addTo(map)
          .bindPopup(`<b>Motorista:</b> ${driver.name}<br><b>Veículo:</b> ${driver.vehicle}<br><b>Placa:</b> ${driver.licensePlate}<br><b>Destino:</b> ${activeTrip ? activeTrip.destination : 'Sem viagem ativa'}`);
      }
    });

    // Add trip routes & destination waypoints with specific emojis
    todayTrips.forEach(trip => {
      if (trip.destinationLat && trip.destinationLng) {
        const destIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div style="background-color: #4f46e5; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);" title="${trip.destination}">🏥</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        L.marker([trip.destinationLat, trip.destinationLng], { icon: destIcon }).addTo(map)
          .bindPopup(`<b>Destino TFD:</b> ${trip.destination}<br><b>Especialidade:</b> ${trip.specialtyOrReason}`);
      }

      if (trip.routeWaypoints && trip.routeWaypoints.length > 0) {
        const latLngs = trip.routeWaypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
        L.polyline(latLngs, { color: '#2563eb', weight: 4, opacity: 0.8, dashArray: '6, 6' }).addTo(map);

        trip.routeWaypoints.forEach((wp, idx) => {
          const locEmoji = getLocationEmoji(wp.locationType);
          const wpIcon = L.divIcon({
            className: 'custom-div-icon',
            html: `<div style="background-color: #059669; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; border: 1.5px solid white; box-shadow: 0 1px 2px rgba(0,0,0,0.3);" title="#${idx + 1}: ${wp.label}">${locEmoji}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
          L.marker([wp.lat, wp.lng], { icon: wpIcon }).addTo(map)
            .bindPopup(`<b>Parada #${idx + 1} (${wp.locationType || 'Local'})</b><br>${wp.label}`);
        });
      }
    });

    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 200);

    return () => clearTimeout(timer);
  }, [todayTrips, drivers, patients, selectedDate, isFullscreen, mapStyle]);

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
            🗺️ Rastreamento de Veículos em Tempo Real (Secretaria de Saúde)
          </h3>
          <p className="text-xs text-slate-500">Visualização ao vivo com ícones específicos por tipo de veículo e locais.</p>
        </div>
        <button
          onClick={() => setIsFullscreen(true)}
          className="bg-blue-900 hover:bg-blue-800 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Mapa Tela Cheia</span>
        </button>
      </div>

      {/* Active Drivers Telemetry Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {drivers.map(drv => {
          const activeTrip = todayTrips.find(t => t.driverId === drv.id && t.status !== 'completed');
          const emoji = getVehicleEmoji(drv.vehicle);
          return (
            <div key={drv.id} className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs space-y-1">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="truncate flex items-center gap-1.5">
                  <span>{emoji}</span> {drv.name}
                </span>
                <span className={`w-2 h-2 rounded-full ${drv.currentLat ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">{drv.vehicle} ({drv.licensePlate})</p>
              <p className="text-[11px] font-semibold text-blue-900 truncate">
                Destino: {activeTrip ? activeTrip.destination : 'Aguardando escala'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Map Container (Inline or True Fullscreen with Top-Corner Floating Bar) */}
      <div className={isFullscreen ? 'fixed inset-0 z-[60] w-screen h-screen bg-slate-900' : 'w-full h-64 md:h-[360px] rounded-xl overflow-hidden border border-slate-200 relative'}>
        <div ref={mapRef} className="w-full h-full" />

        {/* Floating Top-Corner Toolbar */}
        <div className="absolute top-2.5 right-2.5 z-[70] bg-slate-900/90 backdrop-blur-md text-white p-2 rounded-2xl border border-slate-700/70 shadow-2xl flex items-center gap-2">
          <select
            value={mapStyle}
            onChange={(e) => setMapStyle(e.target.value as any)}
            className="bg-slate-800 text-white text-xs font-bold rounded-xl px-2.5 py-1.5 border border-slate-700 focus:outline-none"
          >
            <option value="osm">🗺️ OpenStreetMap</option>
            <option value="satellite">🛰️ Satélite (Esri)</option>
            <option value="light">🏙️ CartoDB Claro</option>
            <option value="dark">🌙 CartoDB Escuro</option>
          </select>

          {isFullscreen ? (
            <button
              onClick={() => setIsFullscreen(false)}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>🚪 Sair da Tela Cheia</span>
            </button>
          ) : (
            <button
              onClick={() => setIsFullscreen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Tela Cheia</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
