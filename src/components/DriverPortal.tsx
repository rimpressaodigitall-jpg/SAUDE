import React, { useState, useEffect } from 'react';
import { Truck, Users, MapPin, Calendar, Clock, Bell, CheckCircle2, Phone, Navigation } from 'lucide-react';
import { Driver, Trip, Patient, ReturnAlert, TripStatus } from '../types';
import { DriverRoutePlannerMap } from './DriverRoutePlannerMap';
import { PatientLinkShare } from './PatientLinkShare';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface DriverPortalProps {
  drivers: Driver[];
  trips: Trip[];
  patients: Patient[];
  returnAlerts: ReturnAlert[];
  onUpdateTripStatus: (tripId: string, status: TripStatus) => void;
  onSaveRoute: (tripId: string, waypoints: Array<{ lat: number; lng: number; label: string }>, destLat?: number, destLng?: number) => void;
}

export function DriverPortal({
  drivers,
  trips,
  patients,
  returnAlerts,
  onUpdateTripStatus,
  onSaveRoute
}: DriverPortalProps) {
  const [selectedDriverId, setSelectedDriverId] = useState<string>(drivers[0]?.id || '');
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);
  const [planningTripId, setPlanningTripId] = useState<string | null>(null);
  const [updatingGps, setUpdatingGps] = useState<string | null>(null);

  const activeDriver = drivers.find(d => d.id === selectedDriverId) || drivers[0];
  const driverTrips = trips.filter(t => t.driverId === selectedDriverId && t.date === dateFilter);
  const driverAlerts = returnAlerts.filter(a => a.driverId === selectedDriverId && a.status === 'pending');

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
        try {
          await updateDoc(doc(db, 'drivers', activeDriver.id), { currentLat: lat, currentLng: lng });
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
        try {
          await updateDoc(doc(db, 'drivers', activeDriver.id), { currentLat: lat, currentLng: lng });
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
  }, [activeDriver?.id]);

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 space-y-4">
      
      {/* Driver Select & Shift Bar (Optimized for small mobile) */}
      <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold shrink-0">
            <Truck className="w-5 h-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <span className="bg-amber-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">Motorista</span>
            <h2 className="font-bold text-slate-800 text-sm truncate mt-0.5">
              {activeDriver ? `${activeDriver.name} (${activeDriver.vehicle})` : 'Selecione'}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">Placa: {activeDriver?.licensePlate} • Tel: {activeDriver?.phone}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex-1 sm:flex-initial">
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Motorista:</label>
            <select
              value={selectedDriverId}
              onChange={e => setSelectedDriverId(e.target.value)}
              className="w-full bg-white border rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
            >
              {drivers.map(drv => (
                <option key={drv.id} value={drv.id}>
                  {drv.name} - {drv.vehicle}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Data:</label>
            <input
              type="date"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="border rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
            />
          </div>
        </div>
      </div>

      {/* GPS Manual Update Button for Driver */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-slate-900 rounded-2xl p-3.5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Navigation className="w-5 h-5 text-slate-900 shrink-0" />
          <div className="min-w-0">
            <h4 className="font-bold text-xs sm:text-sm truncate">Rastreamento GPS em Tempo Real</h4>
            <p className="text-[11px] text-slate-800 truncate">Atualize sua localização exata no mapa via GPS do celular.</p>
          </div>
        </div>
        <button
          onClick={handleUpdateGpsNow}
          disabled={updatingGps === activeDriver?.id}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold shadow transition-all flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-center"
        >
          <Navigation className={`w-3.5 h-3.5 ${updatingGps === activeDriver?.id ? 'animate-spin' : ''}`} />
          <span>{updatingGps === activeDriver?.id ? 'Obtendo GPS...' : '📍 Atualizar Localização via GPS'}</span>
        </button>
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

      <PatientLinkShare patients={patients} />

      {/* Trips Queue for Driver */}
      <div className="space-y-3">
        <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-amber-600" />
          <span>Fila de Viagens ({driverTrips.length})</span>
        </h3>

        {driverTrips.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-slate-500 border border-slate-200 text-xs">
            <p>Nenhuma viagem escalada para este motorista nesta data.</p>
          </div>
        ) : (
          driverTrips.map(trip => {
            const tripPatients = patients.filter(p => trip.patientIds.includes(p.id));
            const isPlanning = planningTripId === trip.id;

            return (
              <div key={trip.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b pb-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-amber-500 text-slate-900 p-2.5 rounded-xl font-bold text-center shrink-0 min-w-[60px]">
                      <span className="text-[10px] block font-semibold">{trip.date.split('-').reverse().join('/')}</span>
                      <span className="text-sm">{trip.time}</span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-800 text-sm truncate">{trip.destination}</h4>
                      <p className="text-[11px] text-slate-500 truncate">Motivo: {trip.specialtyOrReason}</p>
                      <p className="text-[11px] text-slate-600 font-medium truncate mt-0.5">
                        Saída: {trip.departureLocation}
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
                          className={`text-[10px] px-2.5 py-1 rounded-lg font-semibold transition-all ${
                            trip.status === st
                              ? 'bg-amber-500 text-slate-900 shadow font-bold'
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
                <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="text-xs text-slate-700 font-medium flex items-center gap-1.5">
                    <Navigation className="w-4 h-4 text-emerald-600" />
                    <span>Planejador de Rota & Otimizador de Combustível</span>
                  </div>
                  <button
                    onClick={() => setPlanningTripId(trip.id)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow transition-all flex items-center gap-1.5"
                  >
                    <span>🧭 Abrir Mapa Tela Cheia</span>
                  </button>
                </div>

                {/* Fullscreen Route Planner Modal / Overlay */}
                {isPlanning && (
                  <DriverRoutePlannerMap
                    trip={trip}
                    driver={activeDriver}
                    patients={patients}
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
                              <a href={`tel:${pat.phone}`} className="text-blue-600 bg-blue-100 hover:bg-blue-200 px-2 py-1 rounded-lg flex items-center gap-1 text-[11px] font-bold shrink-0">
                                <Phone className="w-3 h-3" /> Ligar
                              </a>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                              📍 {pat.address.neighborhood} ({pat.address.villageOrSítio})
                            </p>
                            {pat.accessibilityNotes && (
                              <p className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded mt-1 w-fit">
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
  );
}
