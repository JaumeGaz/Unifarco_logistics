
import { ReasonOption, IncidentStatus } from './types';

export const REASONS_CATALOG: ReasonOption[] = [
  { id: 'CADENA_FRIO', label: 'Rotura de Cadena de Frío' },
  { id: 'DAÑO_MEDICAMENTO', label: 'Medicamento / Envase Dañado' },
  { id: 'ERROR_LOTE', label: 'Discrepancia en Lote / Código Nacional' },
  { id: 'ENTREGA_TARDIA', label: 'Retraso en Entrega Crítica (Farmacia)' },
  { id: 'PEDIDO_INCOMPLETO', label: 'Pedido Incompleto / Faltas' },
  { id: 'DIRECCION_ERRONEA', label: 'Error en Destinatario / Ruta' },
  { id: 'OTRO', label: 'Otra Incidencia Logística' }
];

export const STATUS_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  'PENDIENTE': ['GESTIONADO', 'FINALIZADO', 'FINALIZADO_PERDIDA'],
  'GESTIONADO': ['FINALIZADO', 'FINALIZADO_PERDIDA', 'REVISAR_URGENTE'],
  'REVISAR_URGENTE': ['GESTIONADO', 'FINALIZADO', 'FINALIZADO_PERDIDA'],
  'FINALIZADO': ['GESTIONADO'],
  'FINALIZADO_PERDIDA': ['GESTIONADO']
};

export const STATUS_COLORS: Record<IncidentStatus, string> = {
  'PENDIENTE': 'bg-amber-100 text-amber-700 border-amber-200',
  'GESTIONADO': 'bg-teal-100 text-teal-700 border-teal-200',
  'REVISAR_URGENTE': 'bg-red-100 text-red-700 border-red-200',
  'FINALIZADO': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'FINALIZADO_PERDIDA': 'bg-slate-200 text-slate-700 border-slate-300'
};
