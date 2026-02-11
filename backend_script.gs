
/**
 * PRINTLOG BACKEND v5.3 - SOPORTE PARA COMENTARIOS EN LOGS
 */

function doPost(e) {
  var response = { status: "error", message: "Acción no reconocida" };
  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action;
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    switch(action) {
      case "login": response = handleLogin(ss, data); break;
      case "register": response = handleRegister(ss, data); break;
      case "list_incidents": response = handleListIncidents(ss, data); break;
      case "get_users_list": response = handleGetUsersList(ss); break;
      case "get_incident_logs": response = handleGetIncidentLogs(ss, data); break;
      case "create_incident": response = handleCreateIncident(ss, data); break;
      case "mark_mail_sent": response = handleMarkMailSent(ss, data); break;
      case "finalize_incident": response = handleFinalizeIncident(ss, data); break;
    }
  } catch (err) {
    response = { status: "error", message: "Error en el servidor: " + err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleFinalizeIncident(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var values = sheet.getDataRange().getValues();
  var targetId = data.id.toString().trim();
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === targetId) {
      var oldStatus = values[i][5];
      var newStatus = (data.motivo === "BULTO_PERDIDO") ? "FINALIZADO_PERDIDA" : "FINALIZADO";
      
      // Actualizar tabla principal
      sheet.getRange(i + 1, 6).setValue(newStatus);
      sheet.getRange(i + 1, 12).setValue(new Date().toISOString());
      sheet.getRange(i + 1, 13).setValue(data.motivo);
      sheet.getRange(i + 1, 14).setValue(data.nota);
      
      // Registrar en historial con el comentario (data.nota)
      logEvent(ss, targetId, "FINALIZACION", oldStatus, newStatus, data.user.email, data.user.nombre_completo, "Cierre: " + data.motivo, data.nota);
      
      return { status: "success" };
    }
  }
  throw new Error("Incidencia no encontrada");
}

/**
 * Función de log actualizada para incluir Columna J (Comentario)
 */
function logEvent(ss, incId, evento, de, a, userEmail, userNombre, detalle, comentario) {
  var sheet = ss.getSheetByName("Incidencias_Log");
  if (!sheet) return;
  
  // Columna A:ID, B:IncID, C:Evento, D:De, E:A, F:UserEmail, G:UserNombre, H:Timestamp, I:Detalle, J:Comentario
  sheet.appendRow([
    "LOG-"+Math.random().toString(36).substr(2,5).toUpperCase(), 
    incId, 
    evento, 
    de, 
    a, 
    userEmail, 
    userNombre, 
    new Date().toISOString(), 
    detalle,
    comentario || "" // Se guarda en la Columna J
  ]);
}

function handleGetUsersList(ss) {
  var sheet = ss.getSheetByName("Entrada");
  if (!sheet) return { status: "error", message: "No se encontró la pestaña Entrada" };
  var values = sheet.getDataRange().getValues();
  var users = [];
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  for (var i = 1; i < values.length; i++) {
    var email = String(values[i][2] || "").trim().toLowerCase();
    var rol = String(values[i][4] || "").trim().toUpperCase();
    var nombreCompleto = String(values[i][5] || "").trim();
    if (rol === "AGENTE" && emailRegex.test(email) && nombreCompleto.length > 4 && nombreCompleto.indexOf(" ") > 0) {
      users.push({ email: email, nombre_completo: nombreCompleto });
    }
  }
  var uniqueUsers = [];
  var seen = {};
  for(var j=0; j<users.length; j++) {
    if(!seen[users[j].email]) {
      seen[users[j].email] = true;
      uniqueUsers.push(users[j]);
    }
  }
  uniqueUsers.sort(function(a, b) { return a.nombre_completo.localeCompare(b.nombre_completo); });
  return { status: "success", users: uniqueUsers };
}

function handleCreateIncident(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var id = "INC-" + Math.floor(Math.random() * 90000 + 10000);
  var now = new Date().toISOString();
  sheet.appendRow([id, data.numero_pedido, data.numero_seguimiento, data.ces_digits, data.descripcion, "PENDIENTE", now, data.user.email, data.user.nombre_completo, data.asignado_email, data.asignado_nombre, now]);
  logEvent(ss, id, "CREACION", null, "PENDIENTE", data.user.email, data.user.nombre_completo, "Registro inicial", data.descripcion);
  return { status: "success", id: id };
}

function handleListIncidents(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return { status: "success", incidents: [] };
  var headers = values[0];
  var incidents = [];
  for (var i = 1; i < values.length; i++) {
    if (!values[i][0]) continue;
    var obj = {};
    headers.forEach((header, index) => { obj[header] = values[i][index]; });
    if (data.user.role === 'RESPONSABLE' || obj.asignado_a_email === data.user.email) {
      incidents.push(obj);
    }
  }
  return { status: "success", incidents: incidents };
}

function handleMarkMailSent(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var values = sheet.getDataRange().getValues();
  var targetId = data.id.toString().trim();
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === targetId) {
      var oldStatus = values[i][5];
      sheet.getRange(i + 1, 6).setValue("GESTIONADO");
      sheet.getRange(i + 1, 12).setValue(new Date().toISOString());
      logEvent(ss, targetId, "CAMBIO_ESTADO", oldStatus, "GESTIONADO", data.user.email, data.user.nombre_completo, "Email enviado confirmado.");
      return { status: "success" };
    }
  }
  throw new Error("Incidencia no encontrada");
}

function handleLogin(ss, data) {
  var sheet = ss.getSheetByName("Entrada");
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (values[i][2] && values[i][2].toString().trim().toLowerCase() === data.email.toLowerCase() && values[i][3].toString() === data.password) {
      return { status: "success", user: { nombre: values[i][0], apellido: values[i][1], email: values[i][2], rol: values[i][4] } };
    }
  }
  throw new Error("Credenciales inválidas");
}

function handleRegister(ss, data) {
  var sheet = ss.getSheetByName("Entrada");
  sheet.appendRow([data.nombre, data.apellido, data.mail, data.contraseña, data.rol, data.nombre + " " + data.apellido]);
  return { status: "success", message: "OK" };
}

function handleGetIncidentLogs(ss, data) {
  var sheet = ss.getSheetByName("Incidencias_Log");
  if (!sheet) return { status: "success", logs: [] };
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var logs = [];
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][1].toString().trim() === data.id.toString().trim()) {
      var obj = {};
      headers.forEach((h, idx) => { obj[h] = values[i][idx]; });
      logs.push(obj);
      if (logs.length > 40) break;
    }
  }
  return { status: "success", logs: logs };
}
