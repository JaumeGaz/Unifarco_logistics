
export type Role = 'RESPONSABLE' | 'AGENTE';

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
}

export type IncidentStatus = 'PENDIENTE' | 'GESTIONADO' | 'REVISAR_URGENTE' | 'FINALIZADO' | 'FINALIZADO_PERDIDA';

/**
 * Interface for reason options in the catalog
 */
export interface ReasonOption {
  id: string;
  label: string;
}

/**
 * Interface for comments within an incident
 */
export interface Comment {
  id: string;
  text: string;
  userId: string;
  userName: string;
  timestamp: string | number;
  isInternal: boolean;
}

/**
 * Interface for audit log entries tracking status changes and other events
 */
export interface AuditEntry {
  log_id: string;
  incidencia_id: string;
  evento: string;
  de_estado: string | null;
  a_estado: string | null;
  usuario_email: string;
  usuario_nombre: string;
  timestamp: string | number;
  detalle: string;
  comentario?: string; // Nuevo campo vinculado a la Columna J de Incidencias_Log
}

/**
 * Core Incident interface representing a quality or production issue
 */
export interface Incident {
  incidencia_id: string;
  numero_pedido: string;
  numero_seguimiento: string;
  ces: string;
  descripcion: string;
  estado: IncidentStatus;
  creado_en: string | number;
  creado_por_email: string;
  creado_por_nombre: string;
  asignado_a_email: string;
  asignado_a_nombre: string;
  ultima_actualizacion: string | number;
  finalizado_motivo?: string;
  nota_final?: string;
  // Technical fields used for ownership and classification
  userId: string;
  reason: string;
  // Collections of related data
  comments?: Comment[];
  auditLog?: AuditEntry[];
}

export interface UserReference {
  email: string;
  nombre_completo: string;
}
