import React, { useState } from 'react';
import { Wrench, Shield, Key, Plus, Trash2, CheckCircle2, User, Users, Lock, RefreshCw } from 'lucide-react';
import { SecretariatUser, Driver, Patient } from '../types';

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
    setSuccessMsg('Secretário(a) cadastrado(a) com sucesso! CPF vinculado e senha provisória: 1234');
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

  const handleSaveMasterPass = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMasterPass.length < 4) {
      setSuccessMsg('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }
    localStorage.setItem('inhapi_maintenance_pass', newMasterPass);
    localStorage.setItem('inhapi_maintenance_must_change', 'false');
    setNewMasterPass('');
    setSuccessMsg('Senha de manutenção alterada com sucesso!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      
      {/* Maintenance Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/10 rounded-2xl">
            <Wrench className="w-8 h-8 text-amber-400" />
          </div>
          <div>
            <span className="bg-amber-500 text-slate-900 text-[10px] px-2.5 py-0.5 rounded-full font-bold">Perfil Master</span>
            <h2 className="text-xl font-bold tracking-tight mt-1">Portal de Manutenção & Suporte TFD</h2>
            <p className="text-xs text-slate-300">Controle total: vincule CPFs de secretários, redefina senhas ou exclua contas.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-800 border border-slate-700 px-4 py-2 rounded-xl text-xs font-bold text-amber-300">
            🔐 Acesso Master Ativo
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl text-xs font-bold border border-emerald-200 flex items-center gap-2 shadow">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <button
          onClick={() => setActiveTab('secretaries')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'secretaries' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Shield className="w-4 h-4 text-emerald-400" />
          <span>Secretários ({secretaries.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('newSec')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'newSec' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Plus className="w-4 h-4 text-amber-400" />
          <span>Cadastrar Secretário(a)</span>
        </button>

        <button
          onClick={() => setActiveTab('drivers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'drivers' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <User className="w-4 h-4 text-sky-400" />
          <span>Motoristas ({drivers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('patients')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'patients' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4 text-purple-400" />
          <span>Pacientes ({patients.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'security' ? 'bg-blue-900 text-white shadow' : 'bg-white text-slate-600 border hover:bg-slate-50'
          }`}
        >
          <Key className="w-4 h-4 text-amber-400" />
          <span>Segurança / Senha Master</span>
        </button>
      </div>

      {/* TAB 1: SECRETARIES LIST */}
      {activeTab === 'secretaries' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Contas de Secretários Cadastradas (Login por CPF)</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {secretaries.map(sec => (
                <div key={sec.id} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{sec.name}</h4>
                      <p className="text-xs text-slate-600 font-semibold">CPF de Acesso: {sec.cpf || 'Não informado'}</p>
                      <p className="text-xs text-slate-500">{sec.email}</p>
                      <p className="text-xs text-blue-800 font-semibold mt-0.5">{sec.roleTitle}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${sec.mustChangePassword ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {sec.mustChangePassword ? 'Senha Provisória (1234)' : 'Senha Alterada'}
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
                      onClick={() => {
                        if (confirm(`Deseja excluir a conta de ${sec.name}?`)) {
                          onDeleteSecretary(sec.id);
                        }
                      }}
                      className="text-red-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir Conta
                    </button>
                  </div>

                  {resettingId === sec.id && (
                    <div className="bg-white p-3 rounded-xl border border-blue-200 space-y-2 mt-2">
                      <p className="text-xs font-semibold text-slate-700">Redefinir senha para:</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={customPass}
                          onChange={e => setCustomPass(e.target.value)}
                          placeholder="Ex: 1234"
                          className="px-3 py-1.5 border rounded-lg text-xs flex-1"
                        />
                        <button
                          onClick={() => handleExecuteReset(sec.id, 'secretary')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold"
                        >
                          Confirmar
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

      {/* TAB 2: CREATE SECRETARY WITH CPF */}
      {activeTab === 'newSec' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 max-w-xl mx-auto space-y-4">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Cadastrar Novo(a) Secretário(a)</h3>
          <p className="text-xs text-slate-500">O secretário fará login utilizando seu <b>CPF</b> e senha provisória <b>1234</b>.</p>

          <form onSubmit={handleCreateSecretary} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome Completo *</label>
              <input
                type="text"
                required
                value={newSecName}
                onChange={e => setNewSecName(e.target.value)}
                placeholder="Ex: Maria das Graças"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">CPF (Chave de Login) *</label>
              <input
                type="text"
                required
                value={newSecCpf}
                onChange={e => setNewSecCpf(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">E-mail Institucional *</label>
              <input
                type="email"
                required
                value={newSecEmail}
                onChange={e => setNewSecEmail(e.target.value)}
                placeholder="exemplo@inhapi.al.gov.br"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Título do Cargo / Perfil *</label>
              <input
                type="text"
                required
                value={newSecRoleTitle}
                onChange={e => setNewSecRoleTitle(e.target.value)}
                placeholder="Ex: Coordenador(a) de Viagens TFD"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-900 hover:bg-blue-800 text-white py-3 rounded-xl font-bold text-sm shadow flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Vincular CPF e Criar Secretário(a)</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: DRIVERS */}
      {activeTab === 'drivers' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Gerenciamento de Motoristas ({drivers.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {drivers.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum motorista cadastrado ainda.</p>
            ) : (
              drivers.map(drv => (
                <div key={drv.id} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-xs space-y-2 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{drv.name}</h4>
                    <p className="text-slate-500">Veículo: {drv.vehicle} • Placa: {drv.licensePlate}</p>
                    <p className="text-slate-700 font-semibold mt-1">CPF de Acesso: {drv.cpf || 'Não informado'}</p>
                  </div>
                  <div className="pt-2 border-t flex justify-end">
                    <button
                      onClick={() => {
                        if (confirm(`Deseja excluir o motorista ${drv.name}?`)) {
                          onDeleteDriver(drv.id);
                        }
                      }}
                      className="text-red-600 font-bold hover:underline flex items-center gap-1"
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
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Gerenciamento de Pacientes ({patients.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {patients.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum paciente cadastrado ainda.</p>
            ) : (
              patients.map(pat => (
                <div key={pat.id} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-xs space-y-2 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{pat.fullName}</h4>
                    <p className="text-slate-500">CPF: {pat.cpf} • Tel: {pat.phone}</p>
                    <p className="text-slate-700 mt-1">Local: {pat.address.neighborhood} ({pat.address.villageOrSítio})</p>
                  </div>
                  <div className="pt-2 border-t flex justify-end">
                    <button
                      onClick={() => {
                        if (confirm(`Deseja excluir o paciente ${pat.fullName}?`)) {
                          onDeletePatient(pat.id);
                        }
                      }}
                      className="text-red-600 font-bold hover:underline flex items-center gap-1"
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

      {/* TAB 5: MAINTENANCE SECURITY */}
      {activeTab === 'security' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 max-w-xl mx-auto space-y-4">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Alterar Minha Senha de Manutenção</h3>
          <p className="text-xs text-slate-500">Defina uma nova senha permanente para acessar o perfil de manutenção.</p>

          <form onSubmit={handleSaveMasterPass} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nova Senha Permanente *</label>
              <input
                type="password"
                required
                value={newMasterPass}
                onChange={e => setNewMasterPass(e.target.value)}
                placeholder="Digite a nova senha"
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-bold text-sm shadow flex items-center justify-center gap-2"
            >
              <Key className="w-4 h-4" />
              <span>Salvar Nova Senha de Manutenção</span>
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
