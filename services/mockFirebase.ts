
import { Incident, User, IncidentStatus, Comment, AuditEntry } from '../types';

// Simulación de una DB en LocalStorage para que el prototipo sea funcional y persistente
const DB_KEY = 'printlog_incidents_db';
const USER_KEY = 'printlog_current_user';

export const getStoredIncidents = (): Incident[] => {
  const data = localStorage.getItem(DB_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveIncidents = (incidents: Incident[]) => {
  localStorage.setItem(DB_KEY, JSON.stringify(incidents));
};

export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
};

export const setCurrentUser = (user: User | null) => {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
};

// Lógica de servicio simulando Firestore Security Rules
export const incidentService = {
  list: async (user: User): Promise<Incident[]> => {
    const all = getStoredIncidents();
    if (user.role === 'RESPONSABLE') return all;
    return all.filter(i => i.userId === user.uid);
  },

  get: async (id: string, user: User): Promise<Incident | null> => {
    const all = getStoredIncidents();
    const found = all.find(i => i.incidencia_id === id);
    if (!found) return null;
    if (user.role === 'RESPONSABLE' || found.userId === user.uid) return found;
    throw new Error('No tienes permisos para ver esta incidencia');
  },

  create: async (data: Partial<Incident> & { ces_digits?: string }, user: User): Promise<Incident> => {
    const newId = Math.random().toString(36).substr(2, 9);
    // Updated to include missing properties from the type definition
    const newIncident: Incident = {
      incidencia_id: newId,
      creado_en: Date.now(),
      ultima_actualizacion: Date.now(),
      userId: user.uid,
      creado_por_nombre: user.displayName,
      creado_por_email: user.email,
      numero_pedido: data.numero_pedido || '',
      numero_seguimiento: data.numero_seguimiento || '',
      ces: data.ces || data.ces_digits || '',
      reason: data.reason || 'OTRO',
      descripcion: data.descripcion || '',
      estado: 'PENDIENTE',
      comments: [],
      // Corrected AuditEntry properties to match type definition
      auditLog: [{
        log_id: Math.random().toString(36).substr(2, 9),
        incidencia_id: newId,
        evento: 'CREACION',
        de_estado: null,
        a_estado: 'PENDIENTE',
        usuario_email: user.email,
        usuario_nombre: user.displayName,
        timestamp: Date.now(),
        detalle: 'Incidencia creada'
      }],
      asignado_a_email: data.asignado_a_email || '',
      asignado_a_nombre: data.asignado_a_nombre || ''
    };
    const all = getStoredIncidents();
    saveIncidents([newIncident, ...all]);
    return newIncident;
  },

  updateStatus: async (id: string, newStatus: IncidentStatus, user: User): Promise<Incident> => {
    if (user.role !== 'RESPONSABLE') throw new Error('Solo los responsables pueden cambiar estados');
    
    const all = getStoredIncidents();
    const index = all.findIndex(i => i.incidencia_id === id);
    if (index === -1) throw new Error('Incidencia no encontrada');

    const oldStatus = all[index].estado;
    // Corrected AuditEntry properties to match type definition
    const audit: AuditEntry = {
      log_id: Math.random().toString(36).substr(2, 9),
      incidencia_id: id,
      evento: 'CAMBIO_ESTADO',
      de_estado: oldStatus,
      a_estado: newStatus,
      usuario_email: user.email,
      usuario_nombre: user.displayName,
      timestamp: Date.now(),
      detalle: `Estado cambiado de ${oldStatus} a ${newStatus}`
    };

    all[index] = {
      ...all[index],
      estado: newStatus,
      ultima_actualizacion: Date.now(),
      auditLog: [...(all[index].auditLog || []), audit]
    };

    saveIncidents(all);
    return all[index];
  },

  addComment: async (id: string, text: string, user: User, isInternal: boolean): Promise<Incident> => {
    const all = getStoredIncidents();
    const index = all.findIndex(i => i.incidencia_id === id);
    if (index === -1) throw new Error('Incidencia no encontrada');

    const newComment: Comment = {
      id: Math.random().toString(36).substr(2, 5),
      text,
      userId: user.uid,
      userName: user.displayName,
      timestamp: Date.now(),
      isInternal
    };

    all[index] = {
      ...all[index],
      comments: [...(all[index].comments || []), newComment],
      ultima_actualizacion: Date.now()
    };

    saveIncidents(all);
    return all[index];
  }
};
