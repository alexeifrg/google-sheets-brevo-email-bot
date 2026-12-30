/**
 * Automatización de Envío Masivo Personalizado con Google Apps Script + Brevo API
 * Características:
 * - Procesamiento por lotes (Rate Limiting) para respetar cuotas gratuitas.
 * - Control de duplicados en tiempo real y persistente entre ejecuciones.
 * - Plantilla HTML responsiva personalizada según datos del formulario.
 */

// ==========================================
// 1. CREDENCIALES SEGURAS (Desacopladas del código)
// ==========================================
const scriptProps = PropertiesService.getScriptProperties();
const BREVO_API_KEY = scriptProps.getProperty('BREVO_API_KEY');
const REMITENTE_EMAIL = scriptProps.getProperty('REMITENTE_EMAIL');

const REMITENTE_NOMBRE = 'Nombre de tu Evento u Organización';
const LIMITE_POR_EJECUCION = 290;

// ==========================================
// 2. DATOS DEL EVENTO (Configurables)
// ==========================================
const URL_LOGO = '';
const FECHAS_Y_MODALIDAD = 'Modalidad 100% en Línea · Fechas por confirmar';
const PROXIMOS_PASOS = 'Recibirás oportunamente en este correo la agenda detallada y los enlaces de acceso.';
const NOTA_CERTIFICADO = 'Tu asistencia quedará registrada para la emisión de tu certificado.';

// ==========================================
// FUNCIÓN PRINCIPAL (CON CONTROL DE DUPLICADOS)
// ==========================================
function enviarCorreosPersonalizados() {
  if (!BREVO_API_KEY || !REMITENTE_EMAIL) {
    throw new Error('Faltan configurar BREVO_API_KEY o REMITENTE_EMAIL en Script Properties.');
  }

  const hoja = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const datos = hoja.getDataRange().getValues();
  let enviadosEnEstaEjecucion = 0;

  const correosYaProcesados = new Set();

  for (let i = 1; i < datos.length; i++) {
    const emailPrevio = datos[i][2];
    const estadoPrevio = datos[i][9];
    if (emailPrevio && estadoPrevio && estadoPrevio.toString().startsWith('ENVIADO')) {
      correosYaProcesados.add(emailPrevio.toString().trim().toLowerCase());
    }
  }

  for (let i = 1; i < datos.length; i++) {
    if (enviadosEnEstaEjecucion >= LIMITE_POR_EJECUCION) {
      Logger.log('Límite diario de ' + LIMITE_POR_EJECUCION + ' alcanzado.');
      break;
    }

    const fila = datos[i];
    const nombreCompleto = fila[1];
    const emailRaw = fila[2];
    const pais = fila[3];
    const organizacion = fila[4];
    const sesiones = fila[5];
    const estado = fila[9];

    if (!estado || estado.toString().trim() === '') {
      if (!emailRaw || !emailRaw.toString().includes('@')) {
        hoja.getRange(i + 1, 10).setValue('OMITIDO - Correo inválido');
        continue;
      }

      const emailLimpio = emailRaw.toString().trim().toLowerCase();

      if (correosYaProcesados.has(emailLimpio)) {
        hoja.getRange(i + 1, 10).setValue('OMITIDO - Correo duplicado');
        continue;
      }

      try {
        const primerNombre = nombreCompleto
          ? nombreCompleto.toString().trim().split(' ')[0]
          : 'Participante';

        const asuntoPersonalizado = `[Registro Confirmado] ${primerNombre}, bienvenida al Evento`;
        const cuerpoHtml = construirPlantillaMarca(nombreCompleto, pais, organizacion, sesiones);
        const exito = enviarPorBrevo(emailLimpio, nombreCompleto, asuntoPersonalizado, cuerpoHtml);

        if (exito) {
          correosYaProcesados.add(emailLimpio);
          hoja.getRange(i + 1, 10).setValue('ENVIADO - ' + new Date().toLocaleDateString());
          enviadosEnEstaEjecucion++;
          Utilities.sleep(500);
        } else {
          hoja.getRange(i + 1, 10).setValue('ERROR_BREVO');
        }
      } catch (error) {
        Logger.log('Error en fila ' + (i + 1) + ': ' + error.message);
        hoja.getRange(i + 1, 10).setValue('ERROR: ' + error.message);
      }
    }
  }
  Logger.log('Proceso terminado. Total enviados hoy: ' + enviadosEnEstaEjecucion);
}

// ==========================================
// PLANTILLA HTML RESPONSIVA
// ==========================================
function construirPlantillaMarca(nombreCompleto, pais, organizacion, sesiones) {
  const primerNombre = nombreCompleto
    ? nombreCompleto.toString().trim().split(' ')[0]
    : 'Participante';

  const orgTexto = organizacion ? organizacion.toString().trim() : '';
  const orgInvalida = ['ninguna', 'ninguno', 'no', 'n/a', '-', '.', 'na', 'independiente'];
  const tieneOrg = orgTexto.length > 1 && !orgInvalida.includes(orgTexto.toLowerCase());

  let fraseBienvenida = '';
  if (pais && tieneOrg) {
    fraseBienvenida = `Nos alegra darte la bienvenida desde <strong>${pais}</strong>, representando a <strong>${orgTexto}</strong>.`;
  } else if (pais) {
    fraseBienvenida = `Nos alegra darte la bienvenida como participante desde <strong>${pais}</strong>.`;
  } else {
    fraseBienvenida = `Nos alegra darte la bienvenida a este espacio internacional.`;
  }

  let listaSesionesHtml = '<li style="margin-bottom: 6px;">Sesiones generales</li>';
  if (sesiones && sesiones.toString().trim() !== '') {
    const arraySesiones = sesiones.toString().split(',').map(s => s.trim()).filter(s => s !== '');
    if (arraySesiones.length > 0) {
      listaSesionesHtml = arraySesiones.map(s => `<li style="margin-bottom: 6px;">${s}</li>`).join('');
    }
  }

  return `
    <div style="background-color: #F7F0E2; padding: 28px 12px; font-family: Arial, sans-serif;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; border: 1px solid #e5dec9;">
        <div style="background-color: #1F3A68; padding: 32px 24px; text-align: center; color: #ffffff; border-bottom: 4px solid #C8901A;">
          <h1 style="margin: 0 0 8px 0; font-family: Georgia, serif; font-size: 26px; color: #ffffff;">Registro Confirmado</h1>
          <p style="margin: 0; font-size: 13px; color: #d9e2ec;">${FECHAS_Y_MODALIDAD}</p>
        </div>
        <div style="padding: 28px; color: #1F3A68; font-size: 15px; line-height: 1.6;">
          <p>¡Hola, <strong>${primerNombre}</strong>!</p>
          <p style="color: #2d3748;">${fraseBienvenida}</p>
          <div style="background-color: #F7F0E2; border-left: 4px solid #C8901A; padding: 16px; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: bold; text-transform: uppercase;">Sesiones seleccionadas:</p>
            <ul style="margin: 0; padding-left: 20px; color: #2d3748;">${listaSesionesHtml}</ul>
          </div>
          <p>${PROXIMOS_PASOS}</p>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// CLIENTE HTTP PARA BREVO API
// ==========================================
function enviarPorBrevo(emailDestino, nombreDestino, asunto, htmlContent) {
  const url = 'https://api.' + 'brevo.com' + '/v3/smtp/email';

  const payload = {
    sender: { name: REMITENTE_NOMBRE, email: REMITENTE_EMAIL },
    to: [{ email: emailDestino, name: nombreDestino ? nombreDestino.toString().trim() : emailDestino }],
    subject: asunto,
    htmlContent: htmlContent
  };

  const opciones = {
    method: 'post',
    contentType: 'application/json',
    headers: { 'api-key': BREVO_API_KEY, 'accept': 'application/json' },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const respuesta = UrlFetchApp.fetch(url, opciones);
  const codigo = respuesta.getResponseCode();
  return codigo === 201 || codigo === 200;
}
