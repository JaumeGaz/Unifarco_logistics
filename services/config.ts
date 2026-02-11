
/**
 * CONFIGURACIÓN GLOBAL DEL BACKEND
 * 
 * URL de la nueva implementación de Google Apps Script.
 */
export const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx52OP7uIuxM31QW56d79T84Z1sWdXHDqvkhAdTsgLkhd0ZHqIjh_XPSVxvcNercfmhnw/exec';

/**
 * Función centralizada para realizar peticiones POST al Script de Google.
 * Incluye lógica de reintentos y control de timeout para mayor robustez.
 */
export async function postRequest(data: any, maxRetries = 2) {
  let lastError: any;
  
  for (let i = 0; i <= maxRetries; i++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 segundos de timeout

    try {
      if (i > 0) {
        // Espera exponencial antes del reintento (500ms, 1000ms...)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 250));
      }

      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(data),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.status === 'error') {
        throw new Error(result.message || 'Error desconocido en el servidor');
      }

      return result;
    } catch (err: any) {
      clearTimeout(timeoutId);
      lastError = err;
      
      // Si el error es una cancelación manual del usuario o algo que no vale la pena reintentar, cortamos
      if (err.name === 'AbortError') {
        console.warn(`Intento ${i + 1} fallido por timeout.`);
      } else {
        console.warn(`Intento ${i + 1} fallido:`, err.message);
      }
      
      // Solo reintentamos si es un error de red (Failed to fetch) o timeout
      if (err.name !== 'TypeError' && err.name !== 'AbortError') {
        break; 
      }
    }
  }

  return handleFetchError(lastError);
}

// Helper para manejar errores de fetch con descripciones claras
export const handleFetchError = (err: any) => {
  console.error("Detalle técnico final del error:", err);
  
  let userMessage = 'Se produjo un error al comunicar con el servidor.';
  
  if (!err) return { status: 'error', message: userMessage };

  if (err.name === 'AbortError') {
    userMessage = 'La conexión ha tardado demasiado tiempo. El servidor de Google podría estar saturado o tu conexión es inestable.';
  } else if (err.message.includes('Failed to fetch') || err instanceof TypeError) {
    userMessage = 'No se pudo conectar con el servidor de Google Sheets.\n\n' +
      'CAUSAS COMUNES:\n' +
      '1. Conflicto de sesión: Prueba a abrir en una VENTANA DE INCÓGNITO.\n' +
      '2. Red bloqueada: Un bloqueador de anuncios o VPN podría estar interceptando la petición.\n' +
      '3. Script no publicado: Verifica que el Script esté como "Cualquiera" (Anyone).\n' +
      '4. URL incorrecta: Asegúrate de que la URL termina en /exec.';
  } else {
    userMessage = err.message || userMessage;
  }

  throw new Error(userMessage);
};
