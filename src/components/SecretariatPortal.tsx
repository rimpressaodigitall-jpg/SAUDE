import React, { useState } from 'react';
import { 
  Users, Truck, Plus, Search, Calendar, Clock, MapPin, 
  CheckCircle2, AlertTriangle, Bell, Edit3, Trash2, Shield, Printer, Filter, Globe, Navigation, ArrowRight
} from 'lucide-react';
import { Patient, Driver, Trip, ReturnAlert, SecretariatUser, TripStatus, LocationItem } from '../types';
import { PatientModal, TripModal, DriverModal, LocationModal } from './Modals';
import { SecretariatLiveMap } from './SecretariatLiveMap';
import { PatientLinkShare } from './PatientLinkShare';

interface SecretariatPortalProps {
  patients: Patient[];
  drivers: Driver[];
  trips: Trip[];
  returnAlerts: ReturnAlert[];
  secretaries: SecretariatUser[];
  activeSecretaryId: string;
  locations: LocationItem[];
  onSavePatient: (patient: Patient) => void;
  onDeletePatient: (id: string) => void;
  onSaveTrip: (trip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onSaveDriver: (driver: Driver) => void;
  onDeleteDriver: (id: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onUpdateTripStatus: (tripId: string, status: TripStatus) => void;
  onSaveLocation: (loc: LocationItem) => void;
  onDeleteLocation: (id: string) => void;
}

export function SecretariatPortal({
  patients,
  drivers,
  trips,
  returnAlerts,
  secretaries,
  activeSecretaryId,
  locations,
  onSavePatient,
  onDeletePatient,
  onSaveTrip,
  onDeleteTrip,
  onSaveDriver,
  onDeleteDriver,
  onAcknowledgeAlert,
  onUpdateTripStatus,
  onSaveLocation,
  onDeleteLocation
}: SecretariatPortalProps) {
  const [activeTab, setActiveTab] = useState<'trips' | 'map' | 'patients' | 'drivers' | 'locations' | 'summary' | 'reports'>('trips');
  
  // Modals state
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [patientToEdit, setPatientToEdit] = useState<Patient | null>(null);

  const [isTripModalOpen, setIsTripModalOpen] = useState(false);
  const [tripToEdit, setTripToEdit] = useState<Trip | null>(null);

  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [driverToEdit, setDriverToEdit] = useState<Driver | null>(null);

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [locationToEdit, setLocationToEdit] = useState<LocationItem | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [driverFilter, setDriverFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);

  const activeSec = secretaries.find(s => s.id === activeSecretaryId) || secretaries[0];
  const pendingAlerts = returnAlerts.filter(a => a.status === 'pending');

  // Metrics
  const todayTrips = trips.filter(t => t.date === dateFilter);
  const totalPatientsToday = todayTrips.reduce((acc, t) => acc + t.patientIds.length, 0);
  const waitingReturnCount = trips.filter(t => t.status === 'waiting_return').length;

  // Filtered trips
  const filteredTrips = trips.filter(t => {
    const matchesDate = !dateFilter || t.date === dateFilter;
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesDriver = driverFilter === 'all' || t.driverId === driverFilter;
    const matchesSearch = !searchTerm || 
      t.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.specialtyOrReason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.departureLocation.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDate && matchesStatus && matchesDriver && matchesSearch;
  });

  // Filtered patients
  const filteredPatients = patients.filter(p => {
    const term = searchTerm.toLowerCase();
    return p.fullName.toLowerCase().includes(term) ||
      p.cpf.includes(term) ||
      p.cns.toLowerCase().includes(term) ||
      p.address.neighborhood.toLowerCase().includes(term) ||
      p.address.villageOrSítio.toLowerCase().includes(term);
  });

  const getStatusBadge = (status: TripStatus) => {
    switch (status) {
      case 'scheduled':
        return <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 w-fit"><Clock className="w-3 h-3" /> Agendada</span>;
      case 'boarding':
        return <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 w-fit"><Users className="w-3 h-3" /> Embarque</span>;
      case 'departed':
        return <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 w-fit"><Truck className="w-3 h-3" /> Em Trânsito</span>;
      case 'arrived':
        return <span className="bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 w-fit"><MapPin className="w-3 h-3" /> No Destino</span>;
      case 'waiting_return':
        return <span className="bg-purple-100 text-purple-800 px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 w-fit animate-pulse shadow-sm"><Bell className="w-3.5 h-3.5" /> Aguardando Retorno</span>;
      case 'return_started':
        return <span className="bg-teal-100 text-teal-800 px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 w-fit"><Truck className="w-3 h-3" /> Retornando</span>;
      case 'completed':
        return <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 w-fit"><CheckCircle2 className="w-3 h-3" /> Concluída</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-3 sm:py-5 space-y-4 font-['Inter',sans-serif]">
      
      {/* Top Secretary Active Bar */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-3.5 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center font-bold shrink-0 text-emerald-400">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-sm sm:text-base truncate">{activeSec?.name || 'Secretaria TFD'}</h2>
              <span className="bg-emerald-500 text-slate-900 text-[10px] px-2 py-0.5 rounded-full font-bold">Online</span>
            </div>
            <p className="text-[11px] text-blue-200 truncate">{activeSec?.roleTitle || 'Gestão TFD'} • SMS Inhapi - AL</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 w-full sm:w-auto justify-center text-blue-100">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0"></span>
          <span>Sincronização em Tempo Real (TFD)</span>
        </div>
      </div>

      {/* Interactive Quick Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div 
          onClick={() => { setActiveTab('trips'); setStatusFilter('all'); }}
          className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-3 cursor-pointer hover:border-blue-400 transition-all"
        >
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500 font-bold uppercase truncate">Viagens Hoje</p>
            <p className="text-xl font-bold text-slate-900">{todayTrips.length}</p>
          </div>
        </div>

        <div 
          onClick={() => setActiveTab('patients')}
          className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-3 cursor-pointer hover:border-emerald-400 transition-all"
        >
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500 font-bold uppercase truncate">Pacientes TFD</p>
            <p className="text-xl font-bold text-slate-900">{patients.length}</p>
          </div>
        </div>

        <div 
          onClick={() => { setActiveTab('trips'); setStatusFilter('waiting_return'); }}
          className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-3 cursor-pointer hover:border-purple-400 transition-all"
        >
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500 font-bold uppercase truncate">Aguard. Retorno</p>
            <p className="text-xl font-bold text-purple-700">{waitingReturnCount}</p>
          </div>
        </div>

        <div 
          onClick={() => setActiveTab('map')}
          className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-3 cursor-pointer hover:border-amber-400 transition-all"
        >
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500 font-bold uppercase truncate">Frota em Campo</p>
            <p className="text-xl font-bold text-slate-900">{drivers.filter(d => d.active).length}</p>
          </div>
        </div>
      </div>

      {/* Real-time Return Alerts Banner */}
      {pendingAlerts.length > 0 && (
        <div className="bg-gradient-to-r from-purple-900 to-indigo-900 text-white rounded-2xl p-4 shadow-lg border border-purple-700/50 flex flex-col sm:flex-row items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="bg-white/10 p-3 rounded-xl shrink-0">
              <Bell className="w-6 h-6 text-amber-300 animate-bounce" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-amber-200 truncate">
                {pendingAlerts.length} {pendingAlerts.length === 1 ? 'paciente avisou' : 'pacientes avisaram'} que a consulta terminou!
              </h4>
              <p className="text-xs text-purple-200 truncate">
                Último: <span className="font-bold text-white">{pendingAlerts[pendingAlerts.length - 1].patientName}</span> às {pendingAlerts[pendingAlerts.length - 1].timestamp}
              </p>
            </div>
          </div>
          <button
            onClick={() => { setActiveTab('trips'); setStatusFilter('waiting_return'); if (pendingAlerts[0]) onAcknowledgeAlert(pendingAlerts[0].id); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow w-full sm:w-auto shrink-0 flex items-center justify-center gap-1.5"
          >
            <span>Ver Viagens Aguardando Retorno</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Universal Back Button when in sub-tab */}
      {activeTab !== 'trips' && (
        <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
          <button
            onClick={() => setActiveTab('trips')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <span>⬅️ Voltar para Visão Geral (Viagens)</span>
          </button>
        </div>
      )}

      {/* Intuitive Navigation Tabs (Scrollable on small mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 scrollbar-none">
        <button
          onClick={() => setActiveTab('trips')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'trips' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Truck className="w-4 h-4 text-amber-400" />
          <span>Gerenciar Viagens ({filteredTrips.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('map')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'map' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Globe className="w-4 h-4 text-emerald-400" />
          <span>🗺️ Mapa GPS ao Vivo</span>
        </button>

        <button
          onClick={() => setActiveTab('patients')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'patients' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4 text-purple-400" />
          <span>Pacientes & Links ({patients.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('drivers')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'drivers' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4 text-sky-400" />
          <span>Motoristas & Escala</span>
        </button>

        <button
          onClick={() => setActiveTab('locations')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'locations' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <MapPin className="w-4 h-4 text-emerald-600" />
          <span>Localidades ({locations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('summary')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'summary' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Printer className="w-4 h-4 text-slate-500" />
          <span>Resumo Diário</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'reports' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Printer className="w-4 h-4 text-amber-500" />
          <span>📊 Relatórios & Exportação (PDF/Excel)</span>
        </button>
      </div>

      {/* TAB: REPORTS & EXPORT */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200 space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span>📊</span> Painel de Relatórios e Exportação TFD
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Secretaria Municipal de Saúde • Inhapi - AL</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  let csv = 'Data,Horario,Destino,Motivo,Motorista,Status,Pacientes\n';
                  filteredTrips.forEach(t => {
                    const drv = drivers.find(d => d.id === t.driverId)?.name || 'N/A';
                    const pats = patients.filter(p => t.patientIds.includes(p.id)).map(p => p.fullName).join('; ');
                    csv += `"${t.date}","${t.time}","${t.destination}","${t.specialtyOrReason}","${drv}","${t.status}","${pats}"\n`;
                  });
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `relatorio-viagens-tfd-${new Date().toISOString().split('T')[0]}.csv`;
                  a.click();
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <span>📥 Exportar Excel (CSV)</span>
              </button>
              <button
                onClick={() => window.print()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <span>🖨️ Imprimir / Salvar PDF</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics in Reports */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-50 p-3.5 rounded-xl border">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Total Viagens Filtradas</p>
              <p className="text-xl font-bold text-slate-900">{filteredTrips.length}</p>
            </div>
            <div className="bg-blue-50 p-3.5 rounded-xl border border-blue-200">
              <p className="text-[10px] font-bold text-blue-900 uppercase">Total Pacientes Transportados</p>
              <p className="text-xl font-bold text-blue-800">
                {filteredTrips.reduce((acc, t) => acc + t.patientIds.length, 0)}
              </p>
            </div>
            <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
              <p className="text-[10px] font-bold text-emerald-900 uppercase">Viagens Concluídas</p>
              <p className="text-xl font-bold text-emerald-800">
                {filteredTrips.filter(t => t.status === 'completed').length}
              </p>
            </div>
            <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200">
              <p className="text-[10px] font-bold text-amber-900 uppercase">Em Andamento</p>
              <p className="text-xl font-bold text-amber-800">
                {filteredTrips.filter(t => t.status !== 'completed' && t.status !== 'scheduled').length}
              </p>
            </div>
          </div>

          {/* Table of Trips */}
          <div className="overflow-x-auto border rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-[11px] uppercase font-bold border-b">
                  <th className="p-3">Data / Hora</th>
                  <th className="p-3">Destino / Motivo</th>
                  <th className="p-3">Motorista</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Pacientes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredTrips.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      Nenhuma viagem encontrada para exportação com os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  filteredTrips.map(trip => {
                    const drv = drivers.find(d => d.id === trip.driverId);
                    const tPats = patients.filter(p => trip.patientIds.includes(p.id));
                    return (
                      <tr key={trip.id} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold whitespace-nowrap">
                          {trip.date.split('-').reverse().join('/')} às {trip.time}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{trip.destination}</div>
                          <div className="text-[11px] text-slate-500">{trip.specialtyOrReason}</div>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {drv ? drv.name : 'N/A'}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {getStatusBadge(trip.status)}
                        </td>
                        <td className="p-3">
                          {tPats.map(p => p.fullName).join(', ') || 'Nenhum paciente'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MAP (Secretariat Live Map) */}
      {activeTab === 'map' && (
        <SecretariatLiveMap
          trips={trips}
          drivers={drivers}
          patients={patients}
          selectedDate={dateFilter}
        />
      )}

      {/* TAB: TRIPS & MONITORING */}
      {activeTab === 'trips' && (
        <div className="space-y-3">
          
          {/* Action bar & Filters */}
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 w-full">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Buscar destino ou saída..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={e => setDateFilter(e.target.value)}
                  className="px-3 py-2 border rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                />
              </div>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="px-3 py-2 border rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
              >
                <option value="all">Status: Todos</option>
                <option value="scheduled">Agendada</option>
                <option value="boarding">Embarque</option>
                <option value="departed">Em Trânsito</option>
                <option value="arrived">No Destino</option>
                <option value="waiting_return">Aguardando Retorno</option>
                <option value="completed">Concluída</option>
              </select>
            </div>

            <button
              onClick={() => { setTripToEdit(null); setIsTripModalOpen(true); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-all w-full sm:w-auto justify-center shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Agendar Nova Viagem</span>
            </button>
          </div>

          {/* Trips List */}
          <div className="grid grid-cols-1 gap-3">
            {filteredTrips.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-500 border border-slate-200 text-xs">
                <p className="font-bold text-sm text-slate-700 mb-1">Nenhuma viagem encontrada com os filtros atuais.</p>
                <p>Altere a data ou limpe a busca para visualizar as escalas TFD.</p>
              </div>
            ) : (
              filteredTrips.map(trip => {
                const driver = drivers.find(d => d.id === trip.driverId);
                const tripPatients = patients.filter(p => trip.patientIds.includes(p.id));

                return (
                  <div key={trip.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                      <div className="flex items-center gap-3">
                        <div className="bg-blue-900 text-white p-2.5 rounded-xl font-bold text-center shrink-0 min-w-[70px]">
                          <span className="text-[10px] block text-blue-200">{trip.date.split('-').reverse().join('/')}</span>
                          <span className="text-sm">{trip.time}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">{trip.destination}</h3>
                            <span className="bg-blue-100 text-blue-900 text-[10px] px-2.5 py-0.5 rounded-full font-bold">
                              {trip.specialtyOrReason}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 truncate mt-1">
                            📍 <b>Saída:</b> {trip.departureLocation} {trip.stopPoints ? `• <b>Parada Apoio:</b> ${trip.stopPoints}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2">
                        {getStatusBadge(trip.status)}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => { setTripToEdit(trip); setIsTripModalOpen(true); }}
                            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl"
                            title="Editar Viagem"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { if (confirm('Deseja excluir esta viagem?')) onDeleteTrip(trip.id); }}
                            className="p-2 text-slate-600 hover:text-red-600 hover:bg-slate-100 rounded-xl"
                            title="Excluir Viagem"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Driver & Status Quick Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase mb-0.5">Motorista Responsável:</p>
                        <div className="font-bold text-slate-900 truncate">
                          {driver ? `${driver.name} (${driver.vehicle} - ${driver.licensePlate})` : '⚠️ Nenhum motorista escalado'}
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Avançar Status da Viagem:</p>
                        <div className="flex flex-wrap gap-1">
                          {(['scheduled', 'boarding', 'departed', 'arrived', 'waiting_return', 'return_started', 'completed'] as TripStatus[]).map(st => (
                            <button
                              key={st}
                              onClick={() => onUpdateTripStatus(trip.id, st)}
                              className={`text-[10px] px-2.5 py-1 rounded-lg font-bold transition-all ${
                                trip.status === st
                                  ? 'bg-blue-600 text-white shadow-sm'
                                  : 'bg-white border text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {st === 'scheduled' ? 'Agendada' :
                               st === 'boarding' ? 'Embarque' :
                               st === 'departed' ? 'Trânsito' :
                               st === 'arrived' ? 'Destino' :
                               st === 'waiting_return' ? 'Aguardando' :
                               st === 'return_started' ? 'Retornando' : 'Concluída'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Patients Roster */}
                    <div>
                      <p className="text-[11px] font-bold text-slate-700 uppercase mb-2 flex items-center justify-between">
                        <span>Pacientes Escalados ({tripPatients.length}):</span>
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {tripPatients.map(pat => (
                          <div key={pat.id} className="bg-white border border-slate-200 p-3 rounded-xl text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{pat.fullName}</span>
                              <span className="text-[10px] font-mono text-slate-500">CPF: {pat.cpf}</span>
                            </div>
                            <p className="text-[11px] text-slate-600">
                              📍 {pat.address.neighborhood} ({pat.address.villageOrSítio}) • Tel: {pat.phone}
                            </p>
                            {pat.accessibilityNotes && (
                              <span className="inline-block mt-1 bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">
                                ⚠️ {pat.accessibilityNotes}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>

        </div>
      )}

      {/* TAB: PATIENTS */}
      {activeTab === 'patients' && (
        <div className="space-y-3">
          <PatientLinkShare patients={patients} />
          
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Buscar paciente por nome ou CPF..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <button
              onClick={() => { setPatientToEdit(null); setIsPatientModalOpen(true); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-all w-full sm:w-auto justify-center shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Novo Paciente</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredPatients.map(pat => (
              <div key={pat.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{pat.fullName}</h3>
                    <p className="text-[11px] text-slate-500">CPF: {pat.cpf} • CNS: {pat.cns || 'N/A'}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => { setPatientToEdit(pat); setIsPatientModalOpen(true); }}
                      className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { if (confirm(`Deseja excluir o paciente ${pat.fullName}?`)) onDeletePatient(pat.id); }}
                      className="p-2 text-slate-600 hover:text-red-600 hover:bg-slate-100 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-slate-700 space-y-1">
                  <p>📍 <b>Local:</b> {pat.address.neighborhood} ({pat.address.villageOrSítio})</p>
                  <p>📞 <b>Tel:</b> {pat.phone} {pat.companion ? `• <b>Acomp:</b> ${pat.companion}` : ''}</p>
                  <p className="text-blue-900 font-semibold">
                    🛣️ Partida: {pat.departureLocation || 'Inhapi - Sede'} | Parada: {pat.intermediateStop || 'Base TFD'} | Destino: {pat.destination || 'Maceió'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: DRIVERS */}
      {activeTab === 'drivers' && (
        <div className="space-y-3">
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Escala de Motoristas & Veículos TFD</h3>
              <p className="text-[11px] text-slate-500">Gerencie quantos motoristas e veículos forem necessários para a frota.</p>
            </div>
            <button
              onClick={() => { setDriverToEdit(null); setIsDriverModalOpen(true); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow shrink-0 w-full sm:w-auto justify-center"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Motorista</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {drivers.map(drv => (
              <div key={drv.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${drv.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {drv.active ? '🟢 Ativo na Escala' : '⚪ Inativo'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => { setDriverToEdit(drv); setIsDriverModalOpen(true); }} className="p-1.5 text-slate-600 hover:text-blue-600 rounded-lg">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { if (confirm(`Excluir motorista ${drv.name}?`)) onDeleteDriver(drv.id); }} className="p-1.5 text-slate-600 hover:text-red-600 rounded-lg">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{drv.name}</h4>
                  <p className="text-[11px] text-slate-600 mt-0.5">{drv.vehicle}</p>
                  <p className="text-[11px] font-bold text-blue-900">Placa: {drv.licensePlate}</p>
                  <p className="text-[11px] text-slate-600">Tel: {drv.phone}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: LOCATIONS */}
      {activeTab === 'locations' && (
        <div className="space-y-3">
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Gestão de Localidades TFD (Partida, Apoio e Destinos)</h3>
              <p className="text-[11px] text-slate-500">Cadastre pontos de partida, pontos de apoio e destinos para as rotas.</p>
            </div>
            <button
              onClick={() => { setLocationToEdit(null); setIsLocationModalOpen(true); }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow shrink-0 w-full sm:w-auto justify-center"
            >
              <Plus className="w-4 h-4" />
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
                        onClick={() => { if (confirm(`Excluir localidade ${loc.name}?`)) onDeleteLocation(loc.id); }}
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
                  {loc.lat !== undefined && loc.lng !== undefined && (
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">GPS: {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SUMMARY */}
      {activeTab === 'summary' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Resumo Diário de Operações TFD</h3>
              <p className="text-[11px] text-slate-500">Inhapi - AL • Data: {dateFilter.split('-').reverse().join('/')}</p>
            </div>
            <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow">
              <Printer className="w-4 h-4" />
              <span>Imprimir Relatório</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5">
              <p className="text-[10px] font-bold text-blue-900 uppercase">Viagens</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-800">{todayTrips.length}</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5">
              <p className="text-[10px] font-bold text-emerald-900 uppercase">Pacientes</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-800">{totalPatientsToday}</p>
            </div>
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5">
              <p className="text-[10px] font-bold text-purple-900 uppercase">Motoristas</p>
              <p className="text-xl sm:text-2xl font-bold text-purple-800">{drivers.filter(d => d.active).length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <PatientModal isOpen={isPatientModalOpen} onClose={() => setIsPatientModalOpen(false)} onSave={onSavePatient} patientToEdit={patientToEdit} />
      <TripModal isOpen={isTripModalOpen} onClose={() => setIsTripModalOpen(false)} onSave={onSaveTrip} drivers={drivers} patients={patients} locations={locations} onSaveLocation={onSaveLocation} tripToEdit={tripToEdit} />
      <DriverModal isOpen={isDriverModalOpen} onClose={() => setIsDriverModalOpen(false)} onSave={onSaveDriver} driverToEdit={driverToEdit} />
      <LocationModal isOpen={isLocationModalOpen} onClose={() => setIsLocationModalOpen(false)} onSave={onSaveLocation} locationToEdit={locationToEdit} />

    </div>
  );
}
