import React, { useState } from 'react';
import { X, User, MapPin, Phone, FileText, Calendar, Clock, Truck } from 'lucide-react';
import { Patient, Trip, Driver, LocationItem } from '../types';

interface PatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (patient: Patient) => void;
  patientToEdit?: Patient | null;
}

export function PatientModal({ isOpen, onClose, onSave, patientToEdit }: PatientModalProps) {
  const [formData, setFormData] = useState<Patient>(
    patientToEdit || {
      id: `pat-${Date.now()}`,
      fullName: '',
      cpf: '',
      cns: '',
      birthDate: '',
      phone: '',
      companion: '',
      accessibilityNotes: '',
      address: {
        street: '',
        number: '',
        neighborhood: 'Centro',
        villageOrSítio: 'Sede Urbana',
        reference: '',
        city: 'Inhapi - AL'
      }
    }
  );

  React.useEffect(() => {
    if (patientToEdit) {
      setFormData(patientToEdit);
    } else {
      setFormData({
        id: `pat-${Date.now()}`,
        fullName: '',
        cpf: '',
        cns: '',
        birthDate: '',
        phone: '',
        companion: '',
        accessibilityNotes: '',
        address: {
          street: '',
          number: '',
          neighborhood: 'Centro',
          villageOrSítio: 'Sede Urbana',
          reference: '',
          city: 'Inhapi - AL'
        }
      });
    }
  }, [patientToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 my-8">
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-lg">{patientToEdit ? 'Editar Paciente (TFD)' : 'Cadastrar Novo Paciente (TFD)'}</h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome Completo *</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="Ex: Maria da Conceição"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">CPF * (Senha de Acesso do Paciente)</label>
              <input
                type="text"
                required
                value={formData.cpf}
                onChange={e => setFormData({ ...formData, cpf: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="000.000.000-00"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">CNS (Cartão do SUS)</label>
              <input
                type="text"
                value={formData.cns}
                onChange={e => setFormData({ ...formData, cns: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="000 0000 0000 0000"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Data de Nascimento</label>
              <input
                type="date"
                value={formData.birthDate}
                onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Telefone / WhatsApp *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="(82) 99999-9999"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Acompanhante (Se houver)</label>
              <input
                type="text"
                value={formData.companion}
                onChange={e => setFormData({ ...formData, companion: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="Nome do acompanhante"
              />
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-600" /> Endereço em Inhapi - AL (Urbana ou Rural)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Logradouro / Rua</label>
                <input
                  type="text"
                  value={formData.address.street}
                  onChange={e => setFormData({ ...formData, address: { ...formData.address, street: e.target.value } })}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  placeholder="Ex: Rua da Matriz ou Sítio Caiçara"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Número</label>
                <input
                  type="text"
                  value={formData.address.number}
                  onChange={e => setFormData({ ...formData, address: { ...formData.address, number: e.target.value } })}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  placeholder="S/N ou 142"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Bairro / Zona</label>
                <input
                  type="text"
                  value={formData.address.neighborhood}
                  onChange={e => setFormData({ ...formData, address: { ...formData.address, neighborhood: e.target.value } })}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  placeholder="Ex: Centro, Zona Rural"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Sítio / Povoado</label>
                <input
                  type="text"
                  value={formData.address.villageOrSítio}
                  onChange={e => setFormData({ ...formData, address: { ...formData.address, villageOrSítio: e.target.value } })}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  placeholder="Ex: Sítio Caiçara, Povoado Leite"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Município</label>
                <input
                  type="text"
                  disabled
                  value={formData.address.city}
                  className="w-full px-3 py-2 border bg-slate-100 rounded-xl text-sm text-slate-600"
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Ponto de Referência</label>
              <input
                type="text"
                value={formData.address.reference}
                onChange={e => setFormData({ ...formData, address: { ...formData.address, reference: e.target.value } })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="Ex: Próximo à caixa d'água comunitária"
              />
            </div>
          </div>

          <div className="border-t pt-4 mt-4 space-y-3">
            <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-amber-600" /> Logística de Rota TFD (Partida, Apoio e Destino)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">1. Local de Partida</label>
                <select
                  value={formData.departureLocation || 'Inhapi - Sede (SMS)'}
                  onChange={e => setFormData({ ...formData, departureLocation: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="Inhapi - Sede (SMS)">Inhapi - Sede (SMS)</option>
                  <option value="Povoado Leite">Povoado Leite</option>
                  <option value="Povoado Promissão">Povoado Promissão</option>
                  <option value="Sítio Caiçara">Sítio Caiçara</option>
                  <option value="Sítio Morcego">Sítio Morcego</option>
                  <option value="Outro Local">Outro Local</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">2. Ponto de Parada Intermediária</label>
                <select
                  value={formData.intermediateStop || 'Ponto de Apoio (Base TFD)'}
                  onChange={e => setFormData({ ...formData, intermediateStop: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="Ponto de Apoio (Base TFD)">Ponto de Apoio (Base TFD)</option>
                  <option value="Posto de Apoio Intermediário Arapiraca">Posto de Apoio Intermediário Arapiraca</option>
                  <option value="Casa de Apoio TFD">Casa de Apoio TFD</option>
                  <option value="Nenhum (Direto)">Nenhum (Direto)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">3. Destino Médico</label>
                <select
                  value={formData.destination || 'Hospital Universitário - Maceió'}
                  onChange={e => setFormData({ ...formData, destination: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="Hospital Universitário - Maceió">Hospital Universitário - Maceió</option>
                  <option value="Santa Casa de Misericórdia - Maceió">Santa Casa de Misericórdia - Maceió</option>
                  <option value="Hospital do Açúcar - Maceió">Hospital do Açúcar - Maceió</option>
                  <option value="Hospital Regional - Arapiraca">Hospital Regional - Arapiraca</option>
                  <option value="Clínica Especializada - Aracaju">Clínica Especializada - Aracaju</option>
                  <option value="Outro Destino Médico">Outro Destino Médico</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Observações de Acessibilidade / Saúde</label>
            <textarea
              rows={2}
              value={formData.accessibilityNotes}
              onChange={e => setFormData({ ...formData, accessibilityNotes: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="Ex: Cadeirante, idoso com bengala, em jejum, prioridade..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow"
            >
              Salvar Paciente
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TripModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (trip: Trip) => void;
  drivers: Driver[];
  patients: Patient[];
  locations: LocationItem[];
  onSaveLocation: (loc: LocationItem) => void;
  tripToEdit?: Trip | null;
}

export function TripModal({ isOpen, onClose, onSave, drivers, patients, locations, onSaveLocation, tripToEdit }: TripModalProps) {
  const [formData, setFormData] = useState<Trip>(
    tripToEdit || {
      id: `trip-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      time: '04:00',
      departureLocation: locations.find(l => l.type === 'Partida')?.name || 'Inhapi - Sede (SMS)',
      stopPoints: locations.find(l => l.type === 'Ponto de Apoio')?.name || 'Ponto de Apoio (Base TFD)',
      destination: locations.find(l => l.type === 'Destino')?.name || 'Hospital Universitário - Maceió',
      specialtyOrReason: 'Consulta / Exames Especializados',
      driverId: drivers[0]?.id || '',
      status: 'scheduled',
      patientIds: []
    }
  );

  const [addingLocationType, setAddingLocationType] = useState<'Partida' | 'Ponto de Apoio' | 'Destino' | null>(null);
  const [newLocNameInput, setNewLocNameInput] = useState('');
  const [newLocAddrInput, setNewLocAddrInput] = useState('');

  React.useEffect(() => {
    if (tripToEdit) {
      setFormData(tripToEdit);
    } else if (isOpen) {
      setFormData({
        id: `trip-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        time: '04:00',
        departureLocation: locations.find(l => l.type === 'Partida')?.name || 'Inhapi - Sede (SMS)',
        stopPoints: locations.find(l => l.type === 'Ponto de Apoio')?.name || 'Ponto de Apoio (Base TFD)',
        destination: locations.find(l => l.type === 'Destino')?.name || 'Hospital Universitário - Maceió',
        specialtyOrReason: 'Consulta / Exames Especializados',
        driverId: drivers[0]?.id || '',
        status: 'scheduled',
        patientIds: []
      });
    }
  }, [tripToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const togglePatientSelection = (patientId: string) => {
    const exists = formData.patientIds.includes(patientId);
    if (exists) {
      setFormData({ ...formData, patientIds: formData.patientIds.filter(id => id !== patientId) });
    } else {
      setFormData({ ...formData, patientIds: [...formData.patientIds, patientId] });
    }
  };

  const handleLocationChange = (field: 'departureLocation' | 'stopPoints' | 'destination', value: string, defaultType: 'Partida' | 'Ponto de Apoio' | 'Destino') => {
    if (value === '__add_new__') {
      setAddingLocationType(defaultType);
      setNewLocNameInput('');
      setNewLocAddrInput('');
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const handleSaveNewLocationInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocNameInput.trim() || !addingLocationType) return;
    const newLoc: LocationItem = {
      id: `loc-${Date.now()}`,
      name: newLocNameInput.trim(),
      type: addingLocationType,
      address: newLocAddrInput.trim() || 'Inhapi - AL'
    };
    onSaveLocation(newLoc);
    if (addingLocationType === 'Partida') {
      setFormData({ ...formData, departureLocation: newLoc.name });
    } else if (addingLocationType === 'Ponto de Apoio') {
      setFormData({ ...formData, stopPoints: newLoc.name });
    } else if (addingLocationType === 'Destino') {
      setFormData({ ...formData, destination: newLoc.name });
    }
    setAddingLocationType(null);
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 my-8">
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-lg">{tripToEdit ? 'Editar Viagem / Escala TFD' : 'Agendar Nova Viagem TFD'}</h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Data da Viagem *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Horário de Saída *</label>
              <input
                type="time"
                required
                value={formData.time}
                onChange={e => setFormData({ ...formData, time: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Local de Partida *</label>
              <select
                required
                value={formData.departureLocation}
                onChange={e => handleLocationChange('departureLocation', e.target.value, 'Partida')}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
              >
                <option value="">Selecione o local de partida</option>
                {formData.departureLocation && !locations.some(l => l.type === 'Partida' && l.name === formData.departureLocation) && (
                  <option value={formData.departureLocation}>{formData.departureLocation}</option>
                )}
                {locations.filter(l => l.type === 'Partida').map(l => (
                  <option key={l.id} value={l.name}>{l.name} ({l.address})</option>
                ))}
                <option value="__add_new__">➕ Adicionar Nova Localidade de Partida...</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Ponto de Parada Intermediário</label>
              <select
                value={formData.stopPoints}
                onChange={e => handleLocationChange('stopPoints', e.target.value, 'Ponto de Apoio')}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
              >
                <option value="">Nenhum / Direto</option>
                {formData.stopPoints && !locations.some(l => l.type === 'Ponto de Apoio' && l.name === formData.stopPoints) && (
                  <option value={formData.stopPoints}>{formData.stopPoints}</option>
                )}
                {locations.filter(l => l.type === 'Ponto de Apoio').map(l => (
                  <option key={l.id} value={l.name}>{l.name} ({l.address})</option>
                ))}
                <option value="__add_new__">➕ Adicionar Novo Ponto de Apoio...</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Destino / Hospital / Clínica *</label>
              <select
                required
                value={formData.destination}
                onChange={e => handleLocationChange('destination', e.target.value, 'Destino')}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
              >
                <option value="">Selecione o destino</option>
                {formData.destination && !locations.some(l => l.type === 'Destino' && l.name === formData.destination) && (
                  <option value={formData.destination}>{formData.destination}</option>
                )}
                {locations.filter(l => l.type === 'Destino').map(l => (
                  <option key={l.id} value={l.name}>{l.name} ({l.address})</option>
                ))}
                <option value="__add_new__">➕ Adicionar Novo Destino...</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Especialidade / Motivo *</label>
              <input
                type="text"
                required
                value={formData.specialtyOrReason}
                onChange={e => setFormData({ ...formData, specialtyOrReason: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="Ex: Oncologia, Cardiologia, Oftalmologia"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Motorista Escalado *</label>
              <select
                required
                value={formData.driverId}
                onChange={e => setFormData({ ...formData, driverId: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
              >
                <option value="">Selecione o motorista</option>
                {drivers.map(drv => (
                  <option key={drv.id} value={drv.id}>
                    {drv.name} ({drv.vehicle} - {drv.licensePlate})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Status da Viagem</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as Trip['status'] })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
              >
                <option value="scheduled">Agendada</option>
                <option value="boarding">Embarque em Andamento</option>
                <option value="departed">Em Trânsito (Partiu)</option>
                <option value="arrived">Chegou ao Destino</option>
                <option value="waiting_return">Aguardando Retorno</option>
                <option value="return_started">Retorno Iniciado</option>
                <option value="completed">Viagem Concluída</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Pacientes Escalados para esta Viagem ({formData.patientIds.length} selecionados)
            </label>
            <div className="max-h-48 overflow-y-auto border rounded-xl p-2 space-y-1 bg-slate-50">
              {patients.length === 0 ? (
                <p className="text-xs text-slate-500 p-2">Nenhum paciente cadastrado. Cadastre pacientes primeiro.</p>
              ) : (
                patients.map(pat => {
                  const selected = formData.patientIds.includes(pat.id);
                  return (
                    <div
                      key={pat.id}
                      onClick={() => togglePatientSelection(pat.id)}
                      className={`flex items-center justify-between p-2 rounded-lg cursor-pointer text-xs transition-all ${
                        selected ? 'bg-blue-100 border border-blue-300 font-semibold text-blue-900' : 'bg-white hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <div>
                        <span className="font-bold">{pat.fullName}</span> • <span className="text-slate-600">{pat.address.neighborhood} ({pat.address.villageOrSítio})</span>
                        {pat.accessibilityNotes && <span className="ml-2 text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded text-[10px]">{pat.accessibilityNotes}</span>}
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] ${selected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                        {selected ? 'Selecionado' : 'Incluir'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Secretary waypoints / localities editing */}
          {formData.routeWaypoints && formData.routeWaypoints.length > 0 && (
            <div className="border-t pt-4 mt-4">
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                Localidades e Paradas Salvas (Gestão / Secretaria)
              </label>
              <div className="space-y-2 max-h-40 overflow-y-auto bg-slate-50 p-3 rounded-xl border">
                {formData.routeWaypoints.map((wp, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs">
                    <select
                      value={wp.locationType || 'Hospital'}
                      onChange={e => {
                        const updated = [...(formData.routeWaypoints || [])];
                        updated[idx].locationType = e.target.value;
                        setFormData({ ...formData, routeWaypoints: updated });
                      }}
                      className="border rounded px-2 py-1 text-xs font-semibold bg-slate-100"
                    >
                      <option value="Hospital">Hospital</option>
                      <option value="Clínica">Clínica</option>
                      <option value="Posto de Saúde">Posto de Saúde</option>
                      <option value="Ponto de Apoio">Ponto de Apoio</option>
                      <option value="Laboratório">Laboratório</option>
                      <option value="Residência / Sítio">Residência / Sítio</option>
                      <option value="Outros">Outros</option>
                    </select>
                    <input
                      type="text"
                      value={wp.label}
                      onChange={e => {
                        const updated = [...(formData.routeWaypoints || [])];
                        updated[idx].label = e.target.value;
                        setFormData({ ...formData, routeWaypoints: updated });
                      }}
                      className="flex-1 border rounded px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = (formData.routeWaypoints || []).filter((_, i) => i !== idx);
                        setFormData({ ...formData, routeWaypoints: updated });
                      }}
                      className="text-red-600 hover:bg-red-50 p-1 rounded font-bold text-xs"
                    >
                      Remover
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow"
            >
              Salvar Viagem
            </button>
          </div>
        </form>
      </div>

      {addingLocationType && (
        <div className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border">
            <h3 className="font-bold text-base text-slate-900">
              Cadastrar Nova Localidade ({addingLocationType})
            </h3>
            <form onSubmit={handleSaveNewLocationInline} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome da Localidade *</label>
                <input
                  type="text"
                  required
                  value={newLocNameInput}
                  onChange={e => setNewLocNameInput(e.target.value)}
                  placeholder="Ex: Novo Posto / Hospital"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Endereço / Referência *</label>
                <input
                  type="text"
                  required
                  value={newLocAddrInput}
                  onChange={e => setNewLocAddrInput(e.target.value)}
                  placeholder="Ex: Rua Principal, Inhapi - AL"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setAddingLocationType(null)}
                  className="px-3 py-1.5 border rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Salvar e Selecionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface DriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (driver: Driver) => void;
  driverToEdit?: Driver | null;
}

export function DriverModal({ isOpen, onClose, onSave, driverToEdit }: DriverModalProps) {
  const [formData, setFormData] = useState<Driver>(
    driverToEdit || {
      id: `drv-${Date.now()}`,
      name: '',
      cpf: '',
      phone: '',
      vehicle: 'Van Mercedes Sprinter',
      licensePlate: '',
      active: true
    }
  );

  React.useEffect(() => {
    if (driverToEdit) {
      setFormData(driverToEdit);
    } else {
      setFormData({
        id: `drv-${Date.now()}`,
        name: '',
        cpf: '',
        phone: '',
        vehicle: 'Van Mercedes Sprinter',
        licensePlate: '',
        active: true
      });
    }
  }, [driverToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 my-8">
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-lg">{driverToEdit ? 'Editar Motorista' : 'Cadastrar Novo Motorista'}</h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome Completo *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="Ex: Manoel Messias"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">CPF * (Senha de Acesso do Motorista)</label>
            <input
              type="text"
              required
              value={formData.cpf}
              onChange={e => setFormData({ ...formData, cpf: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="000.000.000-00"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Telefone / WhatsApp *</label>
            <input
              type="text"
              required
              value={formData.phone}
              onChange={e => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="(82) 99999-9999"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Tipo de Veículo *</label>
            <select
              required
              value={formData.vehicle}
              onChange={e => setFormData({ ...formData, vehicle: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
            >
              <option value="Van Mercedes Sprinter">🚐 Van / Sprinter</option>
              <option value="Micro-ônibus Volare">🚌 Ônibus / Micro-ônibus</option>
              <option value="Carro TFD / Doblò">🚗 Carro / Doblò</option>
              <option value="Ambulância UTI">🚑 Ambulância</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Placa do Veículo *</label>
            <input
              type="text"
              required
              value={formData.licensePlate}
              onChange={e => setFormData({ ...formData, licensePlate: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="Ex: QMB-4820"
            />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="activeDriver"
              checked={formData.active}
              onChange={e => setFormData({ ...formData, active: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <label htmlFor="activeDriver" className="text-sm font-medium text-slate-700">Motorista Ativo na Escala</label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow"
            >
              Salvar Motorista
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (loc: LocationItem) => void;
  locationToEdit?: LocationItem | null;
}

export function LocationModal({ isOpen, onClose, onSave, locationToEdit }: LocationModalProps) {
  const [formData, setFormData] = useState<LocationItem>(
    locationToEdit || {
      id: `loc-${Date.now()}`,
      name: '',
      type: 'Destino',
      address: '',
      lat: -9.3245,
      lng: -37.7680
    }
  );

  React.useEffect(() => {
    if (locationToEdit) {
      setFormData(locationToEdit);
    } else if (isOpen) {
      setFormData({
        id: `loc-${Date.now()}`,
        name: '',
        type: 'Destino',
        address: '',
        lat: -9.3245,
        lng: -37.7680
      });
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setFormData(prev => ({
              ...prev,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude
            }));
          },
          (err) => console.warn('Geolocation error in LocationModal:', err),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      }
    }
  }, [locationToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 my-8">
        <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-lg">{locationToEdit ? 'Editar Localidade' : 'Cadastrar Nova Localidade'}</h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome da Localidade *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="Ex: Ponto de Apoio Central / Hospital Universitário"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Tipo de Localidade *</label>
            <select
              required
              value={formData.type}
              onChange={e => {
                const val = e.target.value;
                if (val === '__add_new_type__') {
                  const custom = prompt('Digite o nome do novo tipo de localidade (ex: Clínica, Posto de Saúde, Sítio, Residência):');
                  if (custom && custom.trim()) {
                    setFormData({ ...formData, type: custom.trim() as any });
                  }
                } else {
                  setFormData({ ...formData, type: val as any });
                }
              }}
              className="w-full px-3 py-2 border rounded-xl text-sm font-semibold bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            >
              <option value="Partida">1 - Local de Partida</option>
              <option value="Ponto de Apoio">2 - Ponto de Parada Intermediária / Ponto de Apoio</option>
              <option value="Destino">3 - Destinos</option>
              <option value="Clínica">Clínica</option>
              <option value="Posto de Saúde">Posto de Saúde</option>
              <option value="Residência / Sítio">Residência / Sítio</option>
              <option value="Laboratório">Laboratório</option>
              <option value="__add_new_type__">➕ Adicionar Novo Tipo de Localidade...</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Endereço / Referência *</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={e => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              placeholder="Ex: Rodovia AL-145, Inhapi - AL"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={formData.lat || ''}
                onChange={e => setFormData({ ...formData, lat: parseFloat(e.target.value) || undefined })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="-9.3245"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={formData.lng || ''}
                onChange={e => setFormData({ ...formData, lng: parseFloat(e.target.value) || undefined })}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                placeholder="-37.7680"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow"
            >
              Salvar Localidade
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
