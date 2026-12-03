import React, { useState } from 'react';
import { Users, Search, Calendar, Clock, MapPin, Truck, Phone, CheckCircle2, Bell, HeartPulse, Send, MessageCircle } from 'lucide-react';
import { Patient, Trip, Driver, ReturnAlert } from '../types';

interface PatientPortalProps {
  patients: Patient[];
  drivers: Driver[];
  trips: Trip[];
  returnAlerts: ReturnAlert[];
  onSubmitReturnAlert: (alert: Omit<ReturnAlert, 'id'>) => void;
}

export function PatientPortal({
  patients,
  drivers,
  trips,
  returnAlerts,
  onSubmitReturnAlert
}: PatientPortalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(patients[0] || null);
  const [observation, setObservation] = useState('');
  const [alertSubmitted, setAlertSubmitted] = useState(false);

  // Find trips for this patient
  const patientTrips = selectedPatient 
    ? trips.filter(t => t.patientIds.includes(selectedPatient.id))
    : [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim().toLowerCase();
    const found = patients.find(p => p.cpf.toLowerCase().includes(query) || p.phone.toLowerCase().includes(query) || p.fullName.toLowerCase().includes(query));
    if (found) {
      setSelectedPatient(found);
      setAlertSubmitted(false);
    } else {
      alert('Paciente não encontrado com este CPF ou Telefone.');
    }
  };

  const handleFinishConsultation = (tripId: string, driverId: string) => {
    if (!selectedPatient) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    onSubmitReturnAlert({
      tripId,
      patientId: selectedPatient.id,
      patientName: selectedPatient.fullName,
      timestamp: timeStr,
      observation: observation.trim() || 'Estou aguardando no local combinado.',
      status: 'pending',
      driverId
    });

    setAlertSubmitted(true);
    setObservation('');
  };

  const handleWhatsAppShare = (trip: Trip, driver?: Driver) => {
    if (!selectedPatient) return;
    const text = `*TFD Inhapi - Secretaria Municipal de Saúde* 🏥\n\nOlá *${selectedPatient.fullName}*!\nSua viagem médica está confirmada:\n\n📅 Data: *${trip.date.split('-').reverse().join('/')}*\n⏰ Horário: *${trip.time}*\n🎯 Destino: *${trip.destination}*\n🩺 Motivo: *${trip.specialtyOrReason}*\n🚐 Motorista: *${driver ? driver.name : 'A definir'}* (${driver?.vehicle || ''} - Placa: ${driver?.licensePlate || ''})\n📞 Contato: *${driver?.phone || '(82) 99999-9999'}*\n\nAcesse o Portal do Paciente utilizando seu CPF (${selectedPatient.cpf}) para avisar o término da consulta.`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      
      {/* Patient Portal Header */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-6 rounded-3xl shadow-xl text-center space-y-3">
        <div className="inline-flex items-center justify-center p-3 bg-white/10 rounded-2xl mb-1">
          <HeartPulse className="w-8 h-8 text-emerald-400" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">Portal do Paciente • TFD Inhapi</h2>
        <p className="text-sm text-blue-200 max-w-lg mx-auto">
          Digite seu CPF cadastrado para consultar sua viagem e avisar o término da consulta.
        </p>

        {/* Search form */}
        <form onSubmit={handleSearch} className="flex gap-2 max-w-md mx-auto pt-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Digite seu CPF..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-2xl text-slate-900 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 font-medium shadow"
            />
          </div>
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-semibold text-sm shadow transition-all"
          >
            Entrar
          </button>
        </form>

        {patients.length > 0 && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-blue-300">Pacientes cadastrados:</span>
            {patients.map(p => (
              <button
                key={p.id}
                onClick={() => { setSelectedPatient(p); setAlertSubmitted(false); }}
                className={`px-3 py-1 rounded-xl font-medium transition-all ${
                  selectedPatient?.id === p.id ? 'bg-emerald-500 text-slate-900 font-bold' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {p.fullName.split(' ')[0]} ({p.cpf})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Patient Details & Trips */}
      {selectedPatient ? (
        <div className="space-y-6">
          
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-4">
              <div>
                <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-bold">Paciente Autenticado</span>
                <h3 className="text-xl font-bold text-slate-800 mt-1">{selectedPatient.fullName}</h3>
                <p className="text-xs text-slate-500">CPF: {selectedPatient.cpf} • CNS: {selectedPatient.cns || 'Não informado'}</p>
              </div>
              <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="flex items-center gap-1 font-semibold text-slate-800">
                  <MapPin className="w-3.5 h-3.5 text-red-500" />
                  <span>{selectedPatient.address.neighborhood} ({selectedPatient.address.villageOrSítio})</span>
                </p>
                <p className="text-slate-500 mt-0.5">Inhapi - AL • Tel: {selectedPatient.phone}</p>
              </div>
            </div>

            {patientTrips.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <p>Nenhuma viagem médica agendada no momento para este CPF.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h4 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Viagem(ns) Ativa(s):</h4>
                {patientTrips.map(trip => {
                  const driver = drivers.find(d => d.id === trip.driverId);
                  const existingAlert = returnAlerts.find(a => a.tripId === trip.id && a.patientId === selectedPatient.id && a.status === 'pending');

                  return (
                    <div key={trip.id} className="bg-gradient-to-br from-slate-50 to-blue-50/40 rounded-2xl p-5 border border-blue-100 space-y-4 shadow-sm">
                      
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="bg-blue-900 text-white p-3 rounded-2xl text-center font-bold min-w-[75px]">
                            <span className="text-[10px] block text-blue-200">{trip.date.split('-').reverse().join('/')}</span>
                            <span className="text-lg">{trip.time}</span>
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 text-base">{trip.destination}</h4>
                            <p className="text-xs text-blue-800 font-semibold">{trip.specialtyOrReason}</p>
                            <p className="text-xs text-slate-600 mt-1">
                              Saída: <span className="font-semibold">{trip.departureLocation}</span>
                            </p>
                          </div>
                        </div>

                        {/* WhatsApp share button */}
                        <button
                          onClick={() => handleWhatsAppShare(trip, driver)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow self-start md:self-auto"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Compartilhar via WhatsApp</span>
                        </button>
                      </div>

                      {driver && (
                        <div className="bg-white p-3 rounded-2xl border border-slate-200 text-xs space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-slate-800">
                            <Truck className="w-4 h-4 text-amber-600" />
                            <span>Motorista: {driver.name}</span>
                          </div>
                          <p className="text-slate-600">{driver.vehicle} • Placa: <span className="font-bold text-blue-900">{driver.licensePlate}</span></p>
                          <a href={`tel:${driver.phone}`} className="inline-flex items-center gap-1 text-blue-600 hover:underline font-bold mt-1">
                            <Phone className="w-3 h-3" /> Ligar ({driver.phone})
                          </a>
                        </div>
                      )}

                      {/* Prominent Action Button: Avisei que minha consulta terminou */}
                      <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-3">
                        <div className="flex items-center gap-2">
                          <Bell className="w-5 h-5 text-emerald-600 animate-bounce" />
                          <h5 className="font-bold text-slate-800 text-sm">Aviso de Término de Consulta / Retorno</h5>
                        </div>

                        {existingAlert || alertSubmitted ? (
                          <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-3">
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                            <div>
                              <p className="text-sm">Aviso enviado com sucesso ao motorista!</p>
                              <p className="font-normal text-emerald-700 mt-0.5">O motorista já foi notificado em tempo real para iniciar o seu embarque de retorno.</p>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <p className="text-xs text-slate-600">
                              Terminou sua consulta ou procedimento? Clique no botão abaixo para alertar o motorista imediatamente.
                            </p>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                                Observação curta (Opcional):
                              </label>
                              <input
                                type="text"
                                value={observation}
                                onChange={e => setObservation(e.target.value)}
                                placeholder="Ex: Estou na saída principal do ambulatório..."
                                className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                              />
                            </div>
                            <button
                              onClick={() => handleFinishConsultation(trip.id, trip.driverId)}
                              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg flex items-center justify-center gap-2 text-sm transition-all transform active:scale-95"
                            >
                              <Send className="w-4 h-4" />
                              <span>Avisei que minha consulta terminou</span>
                            </button>
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>

        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 text-center text-slate-500 shadow-sm border">
          <p>Digite seu CPF acima para entrar no portal do paciente.</p>
        </div>
      )}

    </div>
  );
}
