# google-sheets-brevo-email-bot

Automatización de Correos Transaccionales Personalizados (Google Apps Script + Brevo API)

Sistema automatizado serverless desarrollado en Google Apps Script que procesa registros provenientes de Google Forms en Google Sheets, personaliza dinámicamente el contenido HTML según las respuestas de cada participante y gestiona el envío masivo por lotes mediante la API de Brevo.
Diseñado para gestionar la confirmación de más de 1,500 registros de un evento internacional en línea, respetando las cuotas diarias de envío, previniendo duplicados y manteniendo una identidad visual institucional.

Características Principales

• Personalización dinámica de contenido: Adapta el asunto, el saludo, la mención de país e institución (filtrando respuestas vacías o genéricas como "ninguna" o "N/A") y genera una lista HTML con las sesiones específicas seleccionadas por cada participante.
• Control de duplicados (Set en memoria): Escanea el historial completo de la hoja antes y durante cada ejecución para garantizar que cada dirección de correo electrónico reciba una única notificación, marcando los registros repetidos como OMITIDO - Correo duplicado.
• Gestión de lotes y límites de API (Rate Limiting): Procesa bloques configurables (290 correos por ejecución) con pausas controladas (Utilities.sleep) para operar dentro de las cuotas gratuitas de la API y evitar el límite máximo de tiempo de ejecución de Google Apps Script (6 minutos).
• Tolerancia a fallos y reanudación automática: Registra el estado exacto de cada fila (ENVIADO, OMITIDO, ERROR), permitiendo que los activadores programados (Time-driven Triggers) continúen exactamente donde se detuvo la ejecución anterior.
• Seguridad de credenciales: Desacopla las claves de API y correos remitentes del código fuente mediante PropertiesService de Google.

Arquitectura y Tecnologías

• Entorno de ejecución: Google Apps Script (JavaScript ES6+)
• Origen de datos: Google Forms + Google Sheets
• Servicio de entrega (SMTP/API): Brevo Transactional Email API (v3/smtp/email)
• Maquetación del correo: HTML5 + CSS inline responsivo compatible con clientes móviles y de escritorio.

Estructura Esperada en Google Sheets

El script lee los datos asumiendo la siguiente distribución de columnas (configurable en el código fuente):

Columna	Índice	Campo	Descripción
A
	0	Marca temporal	Fecha y hora del registro en Google Forms
B
	1	Nombre completo	Utilizado para extraer el primer nombre en saludo y asunto
C
	2	Correo electrónico	Destinatario validado y normalizado
D
	3	País de residencia	Incluido dinámicamente en la bienvenida
E
	4	Universidad u organización	Validado contra valores nulos antes de mostrarse
F
	5	Sesiones seleccionadas	Lista separada por comas convertida a viñetas HTML
J
	9	Estado	Columna de control escrita automáticamente por el script


Instalación y Configuración

1. Vincular hoja de cálculo: Abrir la hoja de Google Sheets asociada al formulario y añadir una columna llamada Estado en la posición J.
2. Configurar el entorno: Acceder a Extensiones > Apps Script y pegar el contenido del archivo Code.gs.
3. Configurar variables de entorno:
	• Navegar a Configuración del proyecto > Propiedades de la secuencia de comandos.
	• Añadir la propiedad BREVO_API_KEY con la clave privada generada en Brevo.
	• Añadir la propiedad REMITENTE_EMAIL con la dirección de correo electrónico verificada en Brevo.
4. Programar ejecución diaria:
	• En el panel lateral, seleccionar Activadores > Añadir activador.
	• Configurar la función enviarCorreosPersonalizados con origen Según el tiempo y frecuencia Temporizador por días.

Vista Previa del Resultado

(Incluir aquí una captura de pantalla del correo generado ocultando datos personales, utilizando la sintaxis ![Vista previa del correo](./preview-email.png))

Seguridad y Privacidad

Este repositorio no incluye claves de API, direcciones de correo reales ni bases de datos de participantes. Todas las credenciales sensibles se gestionan de forma aislada a través de PropertiesService.getScriptProperties().
