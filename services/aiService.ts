
import { GoogleGenAI } from "@google/genai";
import { Incident } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const aiService = {
  async summarizeIncident(incident: Incident): Promise<string> {
    try {
      const prompt = `
        Actúa como un experto en logística y distribución farmacéutica para UNIFARCO.
        Analiza la siguiente incidencia de transporte y genera un resumen operativo breve (máximo 3 frases) 
        sobre el impacto logístico y la acción recomendada para garantizar la seguridad del paciente/producto.
        
        Pedido/Lote: ${incident.numero_pedido}
        Motivo Logístico: ${incident.reason || 'No especificado'}
        Descripción: ${incident.descripcion}
        Estado Actual: ${incident.estado}
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      return response.text || "No se pudo generar el resumen logístico.";
    } catch (error) {
      console.error("AI Error:", error);
      return "Error al conectar con el asistente logístico.";
    }
  }
};
