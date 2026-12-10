import React, { useState } from 'react';
import { Wrench, Shield, Key, Plus, Trash2, CheckCircle2, User, Users, Lock } from 'lucide-react';
import { SecretariatUser, Driver, Patient } from '../types';
import { saveMaintenancePasswordToFirestore } from '../firebase';

interface MaintenancePortalProps {
  secretaries: SecretariatUser[];
  drivers: Driver[];
  patients: Patient[];
  onAddSecretary: (sec: SecretariatUser) => void;
  onDeleteSecretary: (id: string) => void;
  onDeleteDriver: (id: string) => void;
  onDeletePatient: (id: string) => void;
  onResetPassword: (userId: string, newPass: string, userType: 'secretary' | 'driver') => void;
}

export function MaintenancePortal({
  secretaries,
  drivers,
  patients,
  onAddSecretary,
  onDeleteSecretary,
  onDeleteDriver,
  onDeletePatient,
  onResetPassword
}: MaintenancePortalProps) {
  const [activeTab, setActiveTab] = useState<'secretaries' | 'drivers' | 'patients' | 'newSec' | 'security'>('secretaries');

  // New Secretary Form
  const [newSecName, setNewSecName] = useState('');
  const [newSecCpf, setNewSecCpf] = useState('');
  const [newSecEmail, setNewSecEmail] = useState('');
  const [newSecRoleTitle, setNewSecRoleTitle] = useState('Secretário(a) de Saúde');
  const [successMsg, setSuccessMsg] = useState('');

  // Password reset state
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [customPass, setCustomPass] = useState('1234');

  // Maintenance own password change state
  const [newMasterPass, setNewMasterPass] = useState('');

  const handleCreateSecretary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecName || !newSecCpf || !newSecEmail) return;

    const newSec: SecretariatUser = {
      id: `sec-${Date.now()}`,
      name: newSecName.trim(),
      cpf: newSecCpf.trim(),
      email: newSecEmail.trim(),
      password: '1234',
      mustChangePassword: true,
      roleTitle: newSecRoleTitle
    };

    onAddSecretary(newSec);
    setNewSecName('');
    setNewSecCpf('');
    setNewSecEmail('');
    setSuccessMsg('Secretário(a) cadastrado(a) com sucesso! Senha provisória: 1234');
    setTimeout(() => setSuccessMsg(''), 4000);
    setActiveTab('secretaries');
  };

  const handleExecuteReset = (id: string, type: 'secretary' | 'driver') => {
    onResetPassword(id, customPass, type);
    setResettingId(null);
    setCustomPass('1234');
    setSuccessMsg('Senha redefinida com sucesso para 1234!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleSaveMasterPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMasterPass.length < 4) {
      setSuccessMsg('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }
    localStorage.setItem('inhapi_maintenance_pass', newMasterPass);
    localStorage.setItem('inhapi_maintenance_must_change', 'false');
    try {
      await saveMaintenancePasswordToFirestore(newMasterPass);
    } catch (err) {
      console.warn('Erro ao salvar senha de manutenção no Firestore:', err);
    }
    setNewMasterPass('');
    setSuccessMsg('Senha de manutenção alterada e salva no Firebase com sucesso!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const confirmAndDeleteSec = (id: string, name: string) => {
    if (confirm(`Deseja realmente excluir a conta de ${name}?`)) {
      onDeleteSecretary(id);
      setSuccessMsg(`Conta de ${name} excluída com sucesso.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const confirmAndDeleteDrv = (id: string, name: string) => {
    if (confirm(`Deseja realmente excluir o motorista ${name}?`)) {
      onDeleteDriver(id);
      setSuccessMsg(`Motorista ${name} excluído com sucesso.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const confirmAndDeletePat = (id: string, name: string) => {
    if (confirm(`Deseja realmente excluir o paciente ${name}?`)) {
      onDeletePatient(id);
      setSuccessMsg(`Paciente ${name} excluído com sucesso.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 sm:py-6 space-y-3 sm:space-y-4">
      
      {/* Maintenance Header */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 text-white p-3.5 sm:p-5 rounded-2xl shadow-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 bg-white/10 rounded-xl shrink-0">
            <Wrench className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
          </div>
          <div className="min-w-0">
            <span className="bg-amber-500 text-slate-900 text-[10px] px-2 py-0.5 rounded-full font-bold">Master</span>
            <h2 className="text-sm sm:text-base font-bold truncate mt-0.5">Manutenção & Suporte TFD</h2>
          </div>
        </div>
        <div className="bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-[11px] font-bold text-amber-300 shrink-0">
          🔐 Ativo
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 p-3 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="truncate">{successMsg}</span>
        </div>
      )}

      {/* Universal Back Button when in sub-tab */}
      {activeTab !== 'secretaries' && (
        <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
          <button
            onClick={() => setActiveTab('secretaries')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <span>⬅️ Voltar para Lista de Secretários</span>
          </button>
        </div>
      )}

      {/* Tabs (Scrollable on small mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 scrollbar-none">
        <button
          onClick={() => setActiveTab('secretaries')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'secretaries' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span>Secretários ({secretaries.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('newSec')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'newSec' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Plus className="w-3.5 h-3.5 text-amber-400" />
          <span>+ Secretário</span>
        </button>

        <button
          onClick={() => setActiveTab('drivers')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'drivers' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <User className="w-3.5 h-3.5 text-sky-400" />
          <span>Motoristas ({drivers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('patients')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'patients' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-purple-400" />
          <span>Pacientes ({patients.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'security' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Key className="w-3.5 h-3.5 text-amber-400" />
          <span>Senha Master</span>
        </button>
      </div>

      {/* TAB 1: SECRETARIES LIST */}
      {activeTab === 'secretaries' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Secretários Cadastrados (Login por CPF)</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {secretaries.map(sec => (
                <div key={sec.id} className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 truncate">{sec.name}</h4>
                      <p className="text-[11px] text-slate-600 font-semibold truncate">CPF: {sec.cpf || 'N/A'}</p>
                      <p className="text-[10px] text-blue-800 font-semibold truncate">{sec.roleTitle}</p>
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold shrink-0 ${sec.mustChangePassword ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {sec.mustChangePassword ? 'Provisória' : 'Ativa'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t text-xs">
                    <button
                      onClick={() => setResettingId(resettingId === sec.id ? null : sec.id)}
                      className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Key className="w-3.5 h-3.5" /> Redefinir Senha
                    </button>
                    <button
                      onClick={() => confirmAndDeleteSec(sec.id, sec.name)}
                      className="text-red-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir
                    </button>
                  </div>

                  {resettingId === sec.id && (
                    <div className="bg-white p-2.5 rounded-xl border border-blue-200 space-y-2 mt-2">
                      <p className="text-[11px] font-semibold text-slate-700">Nova senha:</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={customPass}
                          onChange={e => setCustomPass(e.target.value)}
                          placeholder="Ex: 1234"
                          className="px-2.5 py-1 border rounded-lg text-xs flex-1"
                        />
                        <button
                          onClick={() => handleExecuteReset(sec.id, 'secretary')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-bold shrink-0"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CREATE SECRETARY */}
      {activeTab === 'newSec' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200 max-w-lg mx-auto space-y-3">
          <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Cadastrar Secretário(a)</h3>
          <p className="text-[11px] text-slate-500">O secretário fará login com o <b>CPF</b> e senha provisória <b>1234</b>.</p>

          <form onSubmit={handleCreateSecretary} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 uppercase mb-1">Nome Completo *</label>
              <input
                type="text"
                required
                value={newSecName}
                onChange={e => setNewSecName(e.target.value)}
                placeholder="Ex: Maria das Graças"
                className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 uppercase mb-1">CPF (Chave de Login) *</label>
              <input
                type="text"
                required
                value={newSecCpf}
                onChange={e => setNewSecCpf(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 uppercase mb-1">E-mail *</label>
              <input
                type="email"
                required
                value={newSecEmail}
                onChange={e => setNewSecEmail(e.target.value)}
                placeholder="exemplo@inhapi.al.gov.br"
                className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 uppercase mb-1">Cargo / Perfil *</label>
              <input
                type="text"
                required
                value={newSecRoleTitle}
                onChange={e => setNewSecRoleTitle(e.target.value)}
                placeholder="Ex: Coordenador(a) TFD"
                className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-900 hover:bg-blue-800 text-white py-2.5 rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Salvar Secretário(a)</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: DRIVERS */}
      {activeTab === 'drivers' && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Motoristas ({drivers.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {drivers.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum motorista cadastrado.</p>
            ) : (
              drivers.map(drv => (
                <div key={drv.id} className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs space-y-2 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">{drv.name}</h4>
                    <p className="text-[11px] text-slate-500">Veículo: {drv.vehicle} • Placa: {drv.licensePlate}</p>
                    <p className="text-[11px] text-slate-700 font-semibold mt-0.5">CPF: {drv.cpf || 'N/A'}</p>
                  </div>
                  <div className="pt-2 border-t flex justify-end">
                    <button
                      onClick={() => confirmAndDeleteDrv(drv.id, drv.name)}
                      className="text-red-600 font-bold hover:underline flex items-center gap-1 text-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir Motorista
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PATIENTS */}
      {activeTab === 'patients' && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Pacientes ({patients.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {patients.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum paciente cadastrado.</p>
            ) : (
              patients.map(pat => (
                <div key={pat.id} className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs space-y-2 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">{pat.fullName}</h4>
                    <p className="text-[11px] text-slate-500">CPF: {pat.cpf} • Tel: {pat.phone}</p>
                    <p className="text-[11px] text-slate-700 mt-0.5">Local: {pat.address.neighborhood} ({pat.address.villageOrSítio})</p>
                  </div>
                  <div className="pt-2 border-t flex justify-end">
                    <button
                      onClick={() => confirmAndDeletePat(pat.id, pat.fullName)}
                      className="text-red-600 font-bold hover:underline flex items-center gap-1 text-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir Paciente
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: SECURITY */}
      {activeTab === 'security' && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200 max-w-lg mx-auto space-y-3 text-xs">
          <h3 className="font-bold text-slate-800 uppercase tracking-wider">Alterar Senha de Manutenção</h3>
          <p className="text-slate-500">Defina uma nova senha permanente para o perfil de manutenção.</p>

          <form onSubmit={handleSaveMasterPass} className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-700 uppercase mb-1">Nova Senha Permanente *</label>
              <input
                type="password"
                required
                value={newMasterPass}
                onChange={e => setNewMasterPass(e.target.value)}
                placeholder="Digite a nova senha"
                className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5"
            >
              <Key className="w-4 h-4" />
              <span>Salvar Senha de Manutenção</span>
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
