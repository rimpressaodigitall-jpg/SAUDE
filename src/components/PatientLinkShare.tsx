import React, { useState } from 'react';
import { Patient } from '../types';
import { Share2, Copy, Check, MessageSquare } from 'lucide-react';

interface PatientLinkShareProps {
  patients: Patient[];
}

export function PatientLinkShare({ patients }: PatientLinkShareProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?.id || '');
  const [copied, setCopied] = useState(false);

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || patients[0];
  const shareableLink = selectedPatient ? `${window.location.origin}/?role=patient&cpf=${encodeURIComponent(selectedPatient.cpf.trim())}` : '';

  const handleCopy = () => {
    if (!shareableLink) return;
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleWhatsApp = () => {
    if (!selectedPatient || !shareableLink) return;
    const text = encodeURIComponent(`Olá ${selectedPatient.fullName}, aqui está o link de acesso exclusivo ao seu Portal do Paciente TFD Inhapi (acesso com seu CPF ${selectedPatient.cpf}):\n${shareableLink}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  if (!patients.length) return null;

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
      <div className="flex items-center gap-2">
        <Share2 className="w-5 h-5 text-blue-600" />
        <h4 className="font-bold text-slate-800 text-sm">🔗 Gerar Link de Acesso do Paciente (CPF)</h4>
      </div>
      <p className="text-xs text-slate-500">Selecione um paciente para gerar o link de acesso exclusivo que autentica automaticamente com o CPF.</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Selecionar Paciente</label>
          <select
            value={selectedPatientId}
            onChange={e => setSelectedPatientId(e.target.value)}
            className="w-full bg-white border rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none"
          >
            {patients.map(p => (
              <option key={p.id} value={p.id}>
                {p.fullName} (CPF: {p.cpf})
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
              copied ? 'bg-emerald-600 text-white' : 'bg-blue-900 hover:bg-blue-800 text-white'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copiado!' : 'Copiar Link'}</span>
          </button>

          <button
            onClick={handleWhatsApp}
            title="Compartilhar no WhatsApp"
            className="bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all shadow-sm"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </button>
        </div>
      </div>

      {shareableLink && (
        <div className="bg-slate-50 p-2.5 rounded-xl border font-mono text-[11px] text-slate-600 break-all">
          {shareableLink}
        </div>
      )}
    </div>
  );
}
