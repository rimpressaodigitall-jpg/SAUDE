import { Users, Truck, Wrench, Volume2, VolumeX, Shield, HeartPulse } from 'lucide-react';
import { UserRole, SecretariatUser, Driver, Patient } from '../types';

interface HeaderProps {
  currentRole: UserRole;
  isAuthenticated: boolean;
  secretaries: SecretariatUser[];
  activeSecretaryId: string;
  drivers: Driver[];
  patients: Patient[];
  authenticatedEntityId?: string;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  pendingAlertsCount: number;
}

export function Header({
  currentRole,
  isAuthenticated,
  secretaries,
  activeSecretaryId,
  drivers,
  patients,
  authenticatedEntityId,
  soundEnabled,
  setSoundEnabled,
}: HeaderProps) {
  const currentSec = secretaries.find(s => s.id === activeSecretaryId) || secretaries[0];
  const currentDriver = drivers.find(d => d.id === authenticatedEntityId);
  const currentPatient = patients.find(p => p.id === authenticatedEntityId);

  const getAssignedFunctionDisplay = () => {
    if (!isAuthenticated) {
      return { name: 'Acesso Restrito • Identificação Única por CPF', icon: <Shield className="w-4 h-4 text-amber-300" /> };
    }
    switch (currentRole) {
      case 'secretary': 
        return { name: `Secretaria: ${currentSec?.name || 'Gestão'} (${currentSec?.roleTitle || 'Secretário(a)'})`, icon: <Shield className="w-4 h-4 text-emerald-300" /> };
      case 'driver': 
        return { name: `Motorista: ${currentDriver?.name || 'Escala Ativa'} (${currentDriver?.vehicle || 'Veículo'})`, icon: <Truck className="w-4 h-4 text-amber-300" /> };
      case 'patient': 
        return { name: `Paciente: ${currentPatient?.fullName || 'Portal do Paciente'}`, icon: <Users className="w-4 h-4 text-sky-300" /> };
      case 'maintenance': 
        return { name: 'Manutenção & Suporte Master (Acesso Total)', icon: <Wrench className="w-4 h-4 text-amber-400" /> };
    }
  };

  const roleInfo = getAssignedFunctionDisplay();

  return (
    <header className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Institutional Branding */}
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2.5 rounded-xl border border-white/20 flex items-center justify-center">
            <HeartPulse className="w-8 h-8 text-emerald-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-600/90 text-emerald-100 text-xs px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">
                Prefeitura de Inhapi - AL
              </span>
              <span className="text-xs text-blue-200">Gestão 2025/2028</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">TFD Inhapi • Transporte da Saúde</h1>
            <p className="text-xs text-blue-200">Secretaria Municipal de Saúde • Viagens Médicas em Tempo Real</p>
          </div>
        </div>

        {/* Assigned Function Name Badge & Audio Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Assigned Role Function Badge */}
          <div className="bg-blue-950/90 px-4 py-2.5 rounded-xl border border-blue-700/60 flex items-center gap-2 text-xs font-bold text-white shadow">
            {roleInfo.icon}
            <span className="truncate max-w-[280px] sm:max-w-md">{roleInfo.name}</span>
          </div>

          {/* Audio toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? 'Som de alertas ativado' : 'Som de alertas silenciado'}
            className={`p-2.5 rounded-xl border transition-all ${
              soundEnabled
                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

        </div>
      </div>
    </header>
  );
}

