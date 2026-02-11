
import React, { useState, useEffect } from 'react';
import { User, UserReference } from '../types';
import { incidentService } from '../services/incidentService';

interface Props {
  user: User;
  onCancel: () => void;
  onCreated: () => void;
}

const CreateIncident: React.FC<Props> = ({ user, onCancel, onCreated }) => {
  const [loading, setLoading] = useState(false);
  const [agents, setAgents] = useState<UserReference[]>([]);
  const [formData, setFormData] = useState({
    numero_pedido: '',
    numero_seguimiento: '',
    ces_digits: '',
    descripcion: '',
    asignado_email: user.role === 'RESPONSABLE' ? '' : user.email,
    asignado_nombre: user.role === 'RESPONSABLE' ? '' : user.displayName
  });

  useEffect(() => {
    if (user.role === 'RESPONSABLE') {
      incidentService.getUsers().then(setAgents).catch(console.error);
    }
  }, [user.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validación estricta de 4 dígitos para CES
    if (formData.ces_digits.length !== 4) {
      return alert("El código CES debe tener exactamente 4 dígitos numéricos.");
    }
    
    if (!formData.asignado_email) {
      return alert("Asigna un responsable de transporte");
    }

    setLoading(true);
    try {
      await incidentService.create(formData, user);
      onCreated();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white p-10 rounded-3xl shadow-xl border border-slate-100">
      <div className="mb-8 border-b border-slate-50 pb-6">
        <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Reportar Incidencia</h2>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-2">Logística y Transporte Unifarco</p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Referencia Pedido</label>
            <input 
              required className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-medium"
              placeholder="F-998877"
              value={formData.numero_pedido}
              onChange={e => setFormData({...formData, numero_pedido: e.target.value.toUpperCase()})}
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nº Seguimiento / Bulto</label>
            <input 
              required className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-medium"
              placeholder="123-ABC-99"
              value={formData.numero_seguimiento}
              onChange={e => setFormData({...formData, numero_seguimiento: e.target.value})}
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Código CES (Lote)</label>
          <div className="relative">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm select-none tracking-widest">CES-</span>
            <input 
              required 
              maxLength={4} 
              pattern="[0-9]{4}"
              placeholder="0000"
              className={`w-full pl-16 pr-5 py-3 rounded-2xl bg-slate-50 border-2 focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-black tracking-[0.3em] transition-all ${
                formData.ces_digits.length === 4 
                  ? 'border-emerald-100 text-[#00A4A6]' 
                  : 'border-transparent focus:border-[#00A4A6]/30 text-slate-700'
              }`}
              value={formData.ces_digits}
              onChange={e => setFormData({...formData, ces_digits: e.target.value.replace(/\D/g,'')})}
            />
            {formData.ces_digits.length === 4 && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>
          <p className="mt-2 text-[9px] text-slate-400 font-bold uppercase tracking-wider">Introduce solo los 4 dígitos finales del lote</p>
        </div>

        {user.role === 'RESPONSABLE' && (
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Asignar a Flota / Agente</label>
            <select 
              required className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-bold text-slate-700"
              value={formData.asignado_email}
              onChange={e => {
                const agent = agents.find(a => a.email === e.target.value);
                if(agent) setFormData({...formData, asignado_email: agent.email, asignado_nombre: agent.nombre_completo});
              }}
            >
              <option value="">Seleccionar responsable...</option>
              {agents.map(a => <option key={a.email} value={a.email}>{a.nombre_completo}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Informe Detallado</label>
          <textarea 
            required rows={4} className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-medium"
            placeholder="Describe la incidencia en el transporte o estado del bulto..."
            value={formData.descripcion}
            onChange={e => setFormData({...formData, descripcion: e.target.value})}
          />
        </div>

        <div className="flex gap-4 pt-6">
          <button type="button" onClick={onCancel} className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600 transition-colors">
            Descartar
          </button>
          <button 
            type="submit" 
            disabled={loading} 
            className="flex-1 py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xl shadow-slate-200"
          >
            {loading ? 'Procesando...' : 'Registrar'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateIncident;
