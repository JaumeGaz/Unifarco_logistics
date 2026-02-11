
# Guía de Configuración de Base de Datos (Google Sheets)

Para que el sistema funcione, tu hoja de cálculo debe tener exactamente estos nombres en las pestañas:

1.  **Entrada**: Gestión de usuarios y login.
2.  **Incidencias**: Base de datos principal de problemas.
3.  **Incidencias_Log**: Historial y auditoría.

### Estructura de la pestaña 'Incidencias' (Columnas):
*   A: incidencia_id
*   B: numero_pedido
*   C: numero_seguimiento
*   D: ces
*   E: descripcion
*   F: estado
*   G: creado_en
*   H: creado_por_email
*   I: creado_por_nombre
*   J: asignado_a_email
*   K: asignado_a_nombre
*   L: ultima_actualizacion
*   M: finalizado_motivo
*   N: nota_final

### 🚨 IMPORTANTE: Error "sheet.getCell is not a function"
Si ves este error, significa que el código guardado es antiguo. 
**SOLUCIÓN:** En el editor de Apps Script, ve a **Implementar > Administrar implementaciones > Editar (Lápiz) > Versión: NUEVA VERSIÓN > Implementar.**
