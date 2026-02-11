
import React, { useState, useEffect } from 'react';
import { Incident, User, IncidentStatus, UserReference } from '../types';
import { incidentService } from '../services/incidentService';

const CACHE_KEY = 'unifarco_incidents_cache';

const STATUS_MAP: Record<IncidentStatus, string> = {
  'PENDIENTE': 'bg-amber-100 text-amber-700 border-amber-200',
  'GESTIONADO': 'bg-teal-100 text-teal-700 border-teal-200',
  'REVISAR_URGENTE': 'bg-red-100 text-red-700 border-red-200 animate-pulse',
  'FINALIZADO': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'FINALIZADO_PERDIDA': 'bg-slate-200 text-slate-600 border-slate-300'
};

const STATUS_ORDER_WEIGHT: Record<IncidentStatus, number> = {
  'REVISAR_URGENTE': 0,
  'GESTIONADO': 1,
  'PENDIENTE': 2,
  'FINALIZADO': 3,
  'FINALIZADO_PERDIDA': 4
};

interface Props {
  user: User;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

const Dashboard: React.FC<Props> = ({ user, onSelect, onCreate }) => {
  // Inicialización con Caché para carga instantánea
  const [incidents, setIncidents] = useState<Incident[]>(() => {
    const cached = localStorage.getItem(CACHE_KEY);
    return cached ? JSON.parse(cached) : [];
  });
  
  const [agents, setAgents] = useState<UserReference[]>([]);
  // Si hay caché, no mostramos el spinner inicial (percepción de velocidad)
  const [loading, setLoading] = useState(() => !localStorage.getItem(CACHE_KEY));
  
  const [filters, setFilters] = useState({
    id: '',
    pedido: '',
    ces: '',
    seguimiento: '',
    fechaDesde: '',
    fechaHasta: '',
    status: 'ALL',
    agente: ''
  });

  useEffect(() => { 
    // Carga de datos en segundo plano
    load(); 
    if (user.role === 'RESPONSABLE') {
      loadAgents();
    }
  }, []);

  const loadAgents = async () => {
    try {
      const data = await incidentService.getUsers();
      setAgents(data);
    } catch (err) {
      console.error("Error al cargar agentes:", err);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await incidentService.list(user);
      const incidentsArray = Array.isArray(data) ? data : [];
      setIncidents(incidentsArray);
      // Guardamos en caché para la próxima vez
      localStorage.setItem(CACHE_KEY, JSON.stringify(incidentsArray));
    } catch (err) { 
      console.error("Error cargando incidencias:", err);
    }
    setLoading(false);
  };

  const stats = {
    PENDIENTE: incidents.filter(i => i.estado === 'PENDIENTE').length,
    GESTIONADO: incidents.filter(i => i.estado === 'GESTIONADO').length,
    FINALIZADO: incidents.filter(i => i.estado === 'FINALIZADO' || i.estado === 'FINALIZADO_PERDIDA').length,
    REVISAR_URGENTE: incidents.filter(i => i.estado === 'REVISAR_URGENTE').length
  };

  const filteredAndSorted = incidents
    .filter(i => {
      // Filtro por Estado (Cards)
      if (filters.status !== 'ALL') {
        if (filters.status === 'FINALIZADO') {
          if (i.estado !== 'FINALIZADO' && i.estado !== 'FINALIZADO_PERDIDA') return false;
        } else if (i.estado !== filters.status) {
          return false;
        }
      }
      
      // Filtro por Agente
      if (filters.agente && i.asignado_a_email !== filters.agente) return false;

      // Filtros de texto
      if (filters.id && !String(i.incidencia_id || '').toLowerCase().includes(filters.id.toLowerCase())) return false;
      if (filters.pedido && !String(i.numero_pedido || '').toLowerCase().includes(filters.pedido.toLowerCase())) return false;
      if (filters.ces && !String(i.ces || '').toLowerCase().includes(filters.ces.toLowerCase())) return false;
      
      // Filtro de rango de fechas
      const fechaIncidencia = new Date(i.creado_en);
      if (filters.fechaDesde) {
        const desde = new Date(filters.fechaDesde);
        desde.setHours(0,0,0,0);
        if (fechaIncidencia < desde) return false;
      }
      if (filters.fechaHasta) {
        const hasta = new Date(filters.fechaHasta);
        hasta.setHours(23,59,59,999);
        if (fechaIncidencia > hasta) return false;
      }

      return true;
    })
    .sort((a, b) => {
      const weightA = STATUS_ORDER_WEIGHT[a.estado];
      const weightB = STATUS_ORDER_WEIGHT[b.estado];
      if (weightA !== weightB) return weightA - weightB;
      return new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime();
    });

  const updateFilter = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const clearFilters = () => {
    setFilters({ id: '', pedido: '', ces: '', seguimiento: '', fechaDesde: '', fechaHasta: '', status: 'ALL', agente: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tighter">Operativa Logística</h2>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Gestión Central Unifarco</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={load}
            disabled={loading}
            className="p-3 bg-white border border-slate-200 text-slate-400 rounded-2xl hover:text-[#00A4A6] hover:border-[#00A4A6] transition-all transform active:scale-95 disabled:opacity-50"
            title="Sincronizar datos"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${loading ? 'animate-spin text-[#00A4A6]' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button onClick={onCreate} className="bg-[#00A4A6] text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-teal-100 hover:brightness-95 transition-all transform active:scale-95">
            Nueva Incidencia
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { id: 'REVISAR_URGENTE', label: 'Urgente', count: stats.REVISAR_URGENTE, color: 'red', icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
          { id: 'GESTIONADO', label: 'Gestionado', count: stats.GESTIONADO, color: 'teal', icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
          { id: 'PENDIENTE', label: 'Pendiente', count: stats.PENDIENTE, color: 'amber', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
          { id: 'FINALIZADO', label: 'Finalizado', count: stats.FINALIZADO, color: 'emerald', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
        ].map(card => (
          <button 
            key={card.id}
            onClick={() => updateFilter('status', filters.status === card.id ? 'ALL' : card.id)}
            className={`text-left p-6 rounded-3xl border transition-all ${
              filters.status === card.id 
              ? `bg-${card.color}-50 border-${card.color}-400 ring-2 ring-${card.color}-400 ring-opacity-10 shadow-lg scale-[1.02]` 
              : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-md'
            }`}
          >
            <div className={`w-10 h-10 flex items-center justify-center bg-${card.color}-100/50 rounded-xl text-${card.color}-600 mb-4`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.icon} />
              </svg>
            </div>
            <p className="text-3xl font-black text-slate-800 leading-none mb-1">{card.count}</p>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{card.label}</p>
          </button>
        ))}
      </div>

      <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-8">
        <div className="flex justify-between items-center border-b border-slate-50 pb-4">
          <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Panel de Filtrado Avanzado</h3>
          <button onClick={clearFilters} className="text-[10px] font-bold text-[#00A4A6] hover:underline">Limpiar Filtros</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-wider">ID Incidencia</label>
            <input 
              placeholder="INC-XXXXX"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-none text-xs font-bold outline-none focus:ring-2 focus:ring-[#00A4A6]"
              value={filters.id} onChange={e => updateFilter('id', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-wider">Nº Pedido</label>
            <input 
              placeholder="F-000000"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-none text-xs font-bold outline-none focus:ring-2 focus:ring-[#00A4A6]"
              value={filters.pedido} onChange={e => updateFilter('pedido', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-wider">CES</label>
            <input 
              placeholder="0000"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-none text-xs font-bold outline-none focus:ring-2 focus:ring-[#00A4A6]"
              value={filters.ces} onChange={e => updateFilter('ces', e.target.value)}
            />
          </div>
          {user.role === 'RESPONSABLE' && (
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-wider">Agente Asignado</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-none text-xs font-bold outline-none focus:ring-2 focus:ring-[#00A4A6] cursor-pointer"
                value={filters.agente} onChange={e => updateFilter('agente', e.target.value)}
              >
                <option value="">Cualquier Agente</option>
                {agents.map(agent => (
                  <option key={agent.email} value={agent.email}>{agent.nombre_completo}</option>
                ))}
              </select>
            </div>
          )}

          <div className="lg:col-span-2 grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-wider">Desde Fecha</label>
              <input 
                type="date"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-none text-xs font-bold outline-none focus:ring-2 focus:ring-[#00A4A6]"
                value={filters.fechaDesde} onChange={e => updateFilter('fechaDesde', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-1 tracking-wider">Hasta Fecha</label>
              <input 
                type="date"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-none text-xs font-bold outline-none focus:ring-2 focus:ring-[#00A4A6]"
                value={filters.fechaHasta} onChange={e => updateFilter('fechaHasta', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
            <tr>
              <th className="px-8 py-5">Identificación Pedido</th>
              <th className="px-8 py-5">Responsable y Fecha</th>
              <th className="px-8 py-5">Estado Actual</th>
              <th className="px-8 py-5 text-right">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {(loading && incidents.length === 0) ? (
              <tr>
                <td colSpan={4} className="px-8 py-20 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A4A6]"></div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Accediendo a la red logística...</p>
                  </div>
                </td>
              </tr>
            ) : filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-20 text-center text-slate-300 font-bold text-sm italic">No se han encontrado registros con estos criterios</td>
              </tr>
            ) : (
              filteredAndSorted.map(item => (
                <tr key={item.incidencia_id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <p className="font-black text-slate-900 text-lg mb-0.5">{item.numero_pedido}</p>
                    <p className="text-[11px] font-bold text-[#00A4A6]">CES: {item.ces}</p>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-xs font-bold text-slate-700">{item.asignado_a_nombre}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{new Date(item.creado_en).toLocaleDateString()}</p>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black border uppercase ${STATUS_MAP[item.estado]}`}>
                      {item.estado.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button onClick={() => onSelect(item.incidencia_id)} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-wider hover:bg-[#00A4A6] transition-all">Abrir Expediente</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Indicador de actualización en segundo plano */}
      {loading && incidents.length > 0 && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-2xl animate-fade-in">
          <div className="w-2 h-2 bg-[#00A4A6] rounded-full animate-ping"></div>
          Sincronizando datos...
        </div>
      )}
    </div>
  );
};

export default Dashboard;
