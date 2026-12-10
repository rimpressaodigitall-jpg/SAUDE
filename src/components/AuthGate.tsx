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
    <div className="w-full py-2 px-3 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 flex items-center justify-center">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-white/20 p-4 space-y-3">
        
        {/* Header Branding */}
        <div className="text-center space-y-1">
          <div className="inline-flex p-2.5 bg-blue-900 text-emerald-400 rounded-2xl shadow-lg border border-blue-800">
            <HeartPulse className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse" />
          </div>
          <div>
            <span className="bg-emerald-600 text-emerald-50 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Inhapi - AL • Gestão 2025/2028
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">TFD Inhapi • Acesso por CPF</h2>
            <p className="text-[11px] text-slate-500">Transporte Fora de Domicílio em Tempo Real</p>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-700 p-2.5 rounded-xl text-xs font-bold border border-red-200 text-center">
            {errorMsg}
          </div>
        )}

        {/* SECRETARY FIRST LOGIN PASSWORD CHANGE */}
        {isChangingPass && currentSecUser ? (
          <form onSubmit={handleSecretaryProvisionalLogin} className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-xs text-amber-900">
              ⚠️ <b>Primeiro Acesso ({currentSecUser.name}):</b> Digite a senha provisória (1234) e defina sua nova senha pessoal.
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Senha Provisória</label>
              <input
                type="password"
                required
                value={provisionalPassInput}
                onChange={e => setProvisionalPassInput(e.target.value)}
                placeholder="1234"
                className="w-full px-3 py-2 border rounded-xl text-sm font-bold tracking-widest text-center"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Nova Senha Pessoal</label>
              <input
                type="password"
                required
                value={newPasswordInput}
                onChange={e => setNewPasswordInput(e.target.value)}
                placeholder="Mínimo 4 caracteres"
                className="w-full px-3 py-2 border rounded-xl text-sm font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Salvar Senha e Entrar na Secretaria</span>
            </button>
          </form>
        ) : isMaintenanceChangingPass ? (
          <form onSubmit={handleSaveNewMaintenancePass} className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-xs text-amber-900">
              ⚠️ <b>Primeiro Acesso (Manutenção):</b> Defina sua nova senha permanente para ter acesso total.
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Nova Senha Permanente</label>
              <input
                type="password"
                required
                value={newMaintenancePass}
                onChange={e => setNewMaintenancePass(e.target.value)}
                placeholder="Digite a nova senha"
                className="w-full px-3 py-2 border rounded-xl text-sm font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Salvar Senha e Entrar em Manutenção</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleUnifiedLogin} className="space-y-3">
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-[11px] text-slate-600 space-y-1 shadow-inner">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-600" /> Identificação Única por CPF
              </p>
              <p>Digite seu <b>CPF</b> (Secretário, Motorista, Paciente) ou senha de <b>Manutenção (1234)</b> para acessar sua página exclusiva instantaneamente.</p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Seu CPF ou Senha Master</label>
              <div className="relative">
                <Key className="w-4 h-4 text-blue-600 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  autoComplete="off"
                  name="cpf_or_password"
                  required
                  value={loginInput}
                  onChange={e => setLoginInput(e.target.value)}
                  placeholder=""
                  className="w-full pl-10 pr-3 py-3 border-2 border-slate-200 rounded-2xl text-sm font-bold tracking-wider text-slate-900 focus:border-blue-600 focus:outline-none shadow-sm bg-slate-50/50"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 text-white py-3.5 rounded-2xl font-bold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-[0.99]"
            >
              <span>Acessar Minha Página Exclusiva</span>
              <ArrowRight className="w-4 h-4 text-emerald-400" />
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
