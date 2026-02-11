
import React, { useState, useEffect } from 'react';
import { Incident, User, AuditEntry } from '../types';
import { incidentService } from '../services/incidentService';

const STATUS_MAP: Record<string, string> = {
  'PENDIENTE': 'bg-amber-100 text-amber-700 border-amber-200',
  'GESTIONADO': 'bg-teal-100 text-teal-700 border-teal-200',
  'REVISAR_URGENTE': 'bg-red-100 text-red-700 border-red-200',
  'URGENTE': 'bg-red-100 text-red-700 border-red-200',
  'FINALIZADO': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'FINALIZADO_PERDIDA': 'bg-slate-100 text-slate-600 border-slate-200'
};

interface Props {
  id: string;
  user: User;
  onBack: () => void;
}

const IncidentDetail: React.FC<Props> = ({ id, user, onBack }) => {
  const [incident, setIncident] = useState<Incident | null>(null);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [motivo, setMotivo] = useState('OK_ENTREGADO');
  const [nota, setNota] = useState('');

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    try {
      const list = await incidentService.list(user);
      const found = list.find(i => i.incidencia_id === id);
      if (found) {
        setIncident(found);
        const history = await incidentService.getLogs(id);
        setLogs(history.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      } else {
        onBack();
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const handleMarkAsSent = async () => {
    if (!incident) return;
    const prevIncident = { ...incident };
    setIncident({ ...incident, estado: 'GESTIONADO' });
    setActionLoading(true);
    try {
      await incidentService.markAsSent(incident.incidencia_id, user);
      incidentService.getLogs(id).then(newLogs => setLogs(newLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())));
    } catch (err: any) {
      alert("Error al actualizar: " + err.message);
      setIncident(prevIncident);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalize = async () => {
    if (!incident) return;
    const newStatus = motivo === "BULTO_PERDIDO" ? "FINALIZADO_PERDIDA" : "FINALIZADO";
    const prevIncident = { ...incident };
    setIncident({ ...incident, estado: newStatus as any });
    setFinishing(false);
    setActionLoading(true);
    try {
      await incidentService.finalize(incident.incidencia_id, motivo, nota, user);
      await load();
    } catch (err: any) {
      alert("Error al finalizar: " + err.message);
      setIncident(prevIncident);
    } finally {
      setActionLoading(false);
    }
  };

  const getLogTag = (log: AuditEntry) => {
    let text = log.evento;
    let statusKey = 'PENDIENTE';
    if (log.evento === 'CAMBIO_ESTADO' || log.evento === 'FINALIZACION' || log.evento === 'AUTO_ESCALACION') {
      text = log.a_estado || log.evento;
      statusKey = log.a_estado || 'PENDIENTE';
    } else if (log.evento === 'CREACION') {
      text = 'PENDIENTE';
      statusKey = 'PENDIENTE';
    }
    const colorClass = STATUS_MAP[statusKey] || 'bg-slate-100 text-slate-500 border-slate-200';
    return (
      <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wider ${colorClass}`}>
        {text.replace('_', ' ')}
      </span>
    );
  };

  if (loading && !incident) return (
    <div className="flex flex-col items-center justify-center p-20 space-y-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A4A6]"></div>
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Consultando Base de Datos...</p>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
          <div>
            <p className="text-[#00A4A6] font-black text-[10px] uppercase tracking-[0.3em] mb-2">Expediente Logístico</p>
            <h1 className="text-4xl font-black tracking-tighter">{incident?.incidencia_id}</h1>
          </div>
          <button onClick={onBack} className="bg-white/10 hover:bg-white/20 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all backdrop-blur-md">
            Volver al Panel
          </button>
        </div>

        <div className="p-10 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-10">
            <section>
              <h3 className="text-[10px] font-black text-[#00A4A6] uppercase mb-6 tracking-widest flex items-center">
                <span className="w-8 h-[2px] bg-[#00A4A6] mr-3"></span>
                Trazabilidad del Producto
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">Cód. Pedido</p>
                  <p className="text-sm font-black text-slate-800">{incident?.numero_pedido}</p>
                </div>
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">Ref. Lote</p>
                  <p className="text-sm font-black text-slate-800">CES-{incident?.ces}</p>
                </div>
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">Estado Ruta</p>
                  <div className="mt-1">
                    <span className={`px-3 py-1 rounded-lg text-[10px] font-black border uppercase ${STATUS_MAP[incident?.estado || ''] || 'bg-slate-100'}`}>
                      {incident?.estado.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-[10px] font-black text-[#00A4A6] uppercase mb-6 tracking-widest flex items-center">
                <span className="w-8 h-[2px] bg-[#00A4A6] mr-3"></span>
                Informe de Incidencia
              </h3>
              <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 italic text-slate-600 leading-relaxed font-medium">
                "{incident?.descripcion}"
              </div>
            </section>

            <section>
              <h3 className="text-[10px] font-black text-[#00A4A6] uppercase mb-6 tracking-widest flex items-center">
                <span className="w-8 h-[2px] bg-[#00A4A6] mr-3"></span>
                Historial de Operaciones
              </h3>
              <div className="space-y-4">
                {logs.length === 0 ? (
                   <p className="text-xs text-slate-400 italic">No hay registros de actividad todavía.</p>
                ) : logs.map((log) => (
                  <div key={log.log_id} className="bg-white p-5 rounded-2xl border border-slate-50 shadow-sm flex flex-col group hover:border-[#00A4A6]/20 transition-all">
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-3">
                        {getLogTag(log)}
                        <span className="text-[10px] text-slate-700 font-bold">{log.detalle}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-black tabular-nums">{new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    
                    {/* Visualización del comentario de log (Columna J) */}
                    {log.comentario && (
                      <div className="mb-2 p-3 bg-slate-50 rounded-xl text-[10px] text-slate-600 border border-slate-100 italic leading-relaxed relative ml-4">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00A4A6]/20 rounded-l-xl"></div>
                        "{log.comentario}"
                      </div>
                    )}

                    <p className="text-[10px] text-slate-400 font-medium">Operador: <span className="text-slate-500 font-bold">{log.usuario_nombre}</span></p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-2xl shadow-slate-200">
              <h3 className="font-black text-xs uppercase tracking-[0.2em] mb-6 flex items-center text-[#00A4A6]">
                Flujo Operativo
              </h3>
              <div className="space-y-4">
                {incident?.estado === 'PENDIENTE' && (
                  <button 
                    onClick={handleMarkAsSent}
                    disabled={actionLoading}
                    className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#00A4A6] hover:text-white transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {actionLoading ? 'Actualizando...' : 'Marcar Email Enviado'}
                  </button>
                )}

                {(incident?.estado === 'GESTIONADO' || incident?.estado === 'REVISAR_URGENTE') && (
                  <button 
                    onClick={() => setFinishing(true)}
                    className="w-full bg-[#00A4A6] text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:brightness-110 shadow-lg shadow-teal-900/20 transition-all flex items-center justify-center gap-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Registrar Resolución
                  </button>
                )}

                {(incident?.estado === 'FINALIZADO' || incident?.estado === 'FINALIZADO_PERDIDA') && (
                  <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                    <p className="text-[9px] text-[#00A4A6] font-black uppercase mb-3 tracking-widest">Estado Final</p>
                    <p className="text-sm font-bold">{incident?.finalizado_motivo === 'BULTO_PERDIDO' ? '❌ Finalizada con Incidencia' : '✅ Finalizada Correctamente'}</p>
                    {incident?.nota_final && <p className="mt-4 text-xs italic opacity-60 leading-relaxed font-medium">"{incident.nota_final}"</p>}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-100 space-y-6 shadow-sm">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Personal Logístico</h4>
              <div className="space-y-5">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-xs font-black text-slate-400 border border-slate-100">{incident?.creado_por_nombre.charAt(0)}</div>
                  <div>
                    <p className="text-[9px] font-black text-[#00A4A6] uppercase tracking-tighter">Reporte inicial</p>
                    <p className="text-xs font-bold text-slate-800">{incident?.creado_por_nombre}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center text-xs font-black text-[#00A4A6] border border-teal-100">{incident?.asignado_a_nombre.charAt(0)}</div>
                  <div>
                    <p className="text-[9px] font-black text-[#00A4A6] uppercase tracking-tighter">Responsable Ruta</p>
                    <p className="text-xs font-bold text-slate-800">{incident?.asignado_a_nombre}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {finishing && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-md w-full border border-slate-200">
            <h3 className="text-3xl font-black text-slate-900 tracking-tighter mb-2">Dictamen Final</h3>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-8">Confirmación de entrega Unifarco</p>
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Resultado de la Gestión</label>
                <select 
                  className="w-full p-4 rounded-2xl bg-slate-50 border-none font-bold text-slate-700 outline-none appearance-none cursor-pointer"
                  value={motivo}
                  onChange={e => setMotivo(e.target.value)}
                >
                  <option value="OK_ENTREGADO">✅ Entregado Correctamente</option>
                  <option value="BULTO_PERDIDO">❌ Finalizado con Incidencia</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Notas de Cierre</label>
                <textarea 
                  className="w-full p-5 rounded-2xl bg-slate-50 border-none text-sm font-medium outline-none focus:ring-2 focus:ring-[#00A4A6]"
                  rows={3}
                  placeholder="Detalla la respuesta recibida o la resolución..."
                  value={nota}
                  onChange={e => setNota(e.target.value)}
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button onClick={() => setFinishing(false)} className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600 transition-all text-sm">Cancelar</button>
                <button 
                  onClick={handleFinalize}
                  disabled={actionLoading}
                  className="flex-1 py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-slate-800 shadow-xl shadow-slate-200 text-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Guardando...' : 'Confirmar Cierre'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IncidentDetail;
