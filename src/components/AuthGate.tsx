import React, { useState } from 'react';
import { Shield, Truck, Users, Wrench, Lock, Key, ArrowRight, HeartPulse, CheckCircle2 } from 'lucide-react';
import { UserRole, SecretariatUser, Driver, Patient } from '../types';
import { saveMaintenancePasswordToFirestore } from '../firebase';

interface AuthGateProps {
  currentRole: UserRole;
  setRole: (role: UserRole) => void;
  secretaries: SecretariatUser[];
  activeSecretaryId: string;
  setActiveSecretaryId: (id: string) => void;
  drivers: Driver[];
  patients: Patient[];
  maintenancePassword?: string;
  mustChangeMaintenancePassword?: boolean;
  onLoginSuccess: (role: UserRole, entityId?: string) => void;
  onUpdateSecretaryPassword: (secId: string, newPass: string) => void;
}

export function AuthGate({
  currentRole,
  setRole,
  secretaries,
  activeSecretaryId,
  setActiveSecretaryId,
  drivers,
  patients,
  maintenancePassword,
  mustChangeMaintenancePassword,
  onLoginSuccess,
  onUpdateSecretaryPassword
}: AuthGateProps) {
  const [loginInput, setLoginInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Secretary first-login password change state
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [currentSecUser, setCurrentSecUser] = useState<SecretariatUser | null>(null);
  const [provisionalPassInput, setProvisionalPassInput] = useState('');

  // Maintenance password change state
  const [isMaintenanceChangingPass, setIsMaintenanceChangingPass] = useState(false);
  const [newMaintenancePass, setNewMaintenancePass] = useState('');

  const handleUnifiedLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = loginInput.trim();
    setErrorMsg('');

    // 1. Check Maintenance Password
    const storedMasterPass = maintenancePassword || localStorage.getItem('inhapi_maintenance_pass') || '1234';
    const mustChangeMaster = mustChangeMaintenancePassword ?? (localStorage.getItem('inhapi_maintenance_must_change') !== 'false');

    if (cleanInput === storedMasterPass || (mustChangeMaster && cleanInput === '1234')) {
      if (mustChangeMaster && cleanInput === '1234') {
        setIsMaintenanceChangingPass(true);
        return;
      }
      setRole('maintenance');
      onLoginSuccess('maintenance');
      return;
    }

    // 2. Check Secretary CPF
    const foundSec = secretaries.find(s => s.cpf?.trim() === cleanInput || s.email?.trim() === cleanInput);
    if (foundSec) {
      if (foundSec.mustChangePassword) {
        setCurrentSecUser(foundSec);
        setIsChangingPass(true);
        return;
      }
      setActiveSecretaryId(foundSec.id);
      setRole('secretary');
      onLoginSuccess('secretary', foundSec.id);
      return;
    }

    // 3. Check Driver CPF
    const foundDrv = drivers.find(d => d.cpf?.trim() === cleanInput);
    if (foundDrv) {
      setRole('driver');
      onLoginSuccess('driver', foundDrv.id);
      return;
    }

    // 4. Check Patient CPF
    const foundPat = patients.find(p => p.cpf.trim() === cleanInput);
    if (foundPat) {
      setRole('patient');
      onLoginSuccess('patient', foundPat.id);
      return;
    }

    setErrorMsg('CPF ou credencial não encontrada no sistema. Verifique com a Secretaria ou Manutenção.');
  };

  const handleSecretaryProvisionalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSecUser) return;
    if (provisionalPassInput === '1234' || provisionalPassInput === currentSecUser.password) {
      // Prompt for new permanent password
      // For simplicity, let's proceed to save new password
      if (newPasswordInput.length < 4) {
        setErrorMsg('A nova senha deve ter pelo menos 4 caracteres.');
        return;
      }
      onUpdateSecretaryPassword(currentSecUser.id, newPasswordInput);
      setActiveSecretaryId(currentSecUser.id);
      setIsChangingPass(false);
      setRole('secretary');
      onLoginSuccess('secretary', currentSecUser.id);
    } else {
      setErrorMsg('Senha provisória incorreta. Use 1234');
    }
  };

  const handleSaveNewMaintenancePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMaintenancePass.length < 4) {
      setErrorMsg('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }
    localStorage.setItem('inhapi_maintenance_pass', newMaintenancePass);
    localStorage.setItem('inhapi_maintenance_must_change', 'false');
    try {
      await saveMaintenancePasswordToFirestore(newMaintenancePass);
    } catch (err) {
      console.warn('Erro ao salvar senha de manutenção no Firestore:', err);
    }
    setIsMaintenanceChangingPass(false);
    setRole('maintenance');
    onLoginSuccess('maintenance');
  };

  return (
    <div className="min-h-[72vh] sm:min-h-[80vh] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl sm:shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 p-4 sm:p-8 space-y-3 sm:space-y-6">
        
        {/* Header Branding */}
        <div className="text-center space-y-1 sm:space-y-2">
          <div className="inline-flex p-2 sm:p-3 bg-blue-900 text-emerald-400 rounded-xl sm:rounded-2xl shadow-md">
            <HeartPulse className="w-6 h-6 sm:w-8 sm:h-8 animate-pulse" />
          </div>
          <h2 className="text-base sm:text-xl font-bold text-slate-900">TFD Inhapi • Acesso Único por CPF</h2>
          <p className="text-[11px] sm:text-xs text-slate-500">Secretaria Municipal de Saúde • Prefeitura de Inhapi - AL</p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 p-2.5 sm:p-3 rounded-xl text-xs font-bold border border-red-200 text-center">
            {errorMsg}
          </div>
        )}

        {/* SECRETARY FIRST LOGIN PASSWORD CHANGE */}
        {isChangingPass && currentSecUser ? (
          <form onSubmit={handleSecretaryProvisionalLogin} className="space-y-3 sm:space-y-4">
            <div className="bg-amber-50 border border-amber-200 p-2.5 sm:p-3 rounded-xl text-xs text-amber-900">
              ⚠️ <b>Primeiro Acesso ({currentSecUser.name}):</b> Digite a senha provisória (1234) e defina sua nova senha pessoal.
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Senha Provisória</label>
              <input
                type="password"
                required
                value={provisionalPassInput}
                onChange={e => setProvisionalPassInput(e.target.value)}
                placeholder="1234"
                className="w-full px-3 py-2 sm:py-2.5 border rounded-xl text-sm font-bold tracking-widest text-center"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nova Senha Pessoal</label>
              <input
                type="password"
                required
                value={newPasswordInput}
                onChange={e => setNewPasswordInput(e.target.value)}
                placeholder="Mínimo 4 caracteres"
                className="w-full px-3 py-2 sm:py-2.5 border rounded-xl text-sm font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Salvar Senha e Entrar na Secretaria</span>
            </button>
          </form>
        ) : isMaintenanceChangingPass ? (
          <form onSubmit={handleSaveNewMaintenancePass} className="space-y-3 sm:space-y-4">
            <div className="bg-amber-50 border border-amber-200 p-2.5 sm:p-3 rounded-xl text-xs text-amber-900">
              ⚠️ <b>Primeiro Acesso (Manutenção):</b> Defina sua nova senha permanente para ter acesso total.
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nova Senha Permanente</label>
              <input
                type="password"
                required
                value={newMaintenancePass}
                onChange={e => setNewMaintenancePass(e.target.value)}
                placeholder="Digite a nova senha"
                className="w-full px-3 py-2 sm:py-2.5 border rounded-xl text-sm font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Salvar Senha e Entrar em Manutenção</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleUnifiedLogin} className="space-y-3 sm:space-y-4">
            <div className="bg-slate-50 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border text-[11px] sm:text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-800">🔐 Identificação Única</p>
              <p>Digite o seu <b>CPF</b> (Secretário, Motorista ou Paciente) ou a senha de <b>Manutenção</b>. O sistema direcionará você automaticamente para sua página exclusiva.</p>
            </div>

            <div>
              <label className="block text-[11px] sm:text-xs font-semibold text-slate-700 uppercase mb-1">Seu CPF ou Senha Master</label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  autoComplete="off"
                  name="cpf_or_password"
                  required
                  value={loginInput}
                  onChange={e => setLoginInput(e.target.value)}
                  placeholder="Digite seu CPF ou Senha"
                  className="w-full pl-10 pr-3 py-2.5 sm:py-3 border rounded-xl sm:rounded-2xl text-sm font-semibold tracking-wider text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none shadow-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-900 hover:bg-blue-800 text-white py-3 sm:py-3.5 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 transition-all"
            >
              <span>Acessar Minha Página Exclusiva</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
