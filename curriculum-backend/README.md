# Currículum profesional — Supabase + Google Drive API

## Estado 12/12/2026
- Migraciones directory_cv_private_v1, directory_cv_drive_direct_config_v1, directory_cv_public_view_limits_v1 y directory_cv_public_metadata_v1 aplicadas. No repetir schema.sql.
- Edge Function drive-curriculum-api v5 activa con adaptador drive.ts. Sin Apps Script.
- Autorización OAuth renovada. La aplicación creó su propia carpeta privada en Google Drive: https://drive.google.com/drive/folders/1Gc4EnMvBwrsGLkKvSyp4jvNwKrWF_dV6
- Prueba real de carga, lectura y envío a papelera de PDF sintético aprobada. No se utilizaron CV personales.
- Prueba transaccional de publicación, ocultación, republicación, retirada y revocación de enlaces aprobada, revertida sin conservar datos de prueba.
- La API devuelve 404 ante un identificador inexistente. Límites de consultas comprobados (20 por documento y 180 en total por minuto). Son controles básicos, no una garantía contra descargas masivas.
- Aviso de privacidad actualizado en REGISTRO. CV opcional, 3 MiB; consentimiento separado. El enlace externo original sigue bajo control del titular.
- RPC público mantiene los campos de servicios profesionales. Verificación: 2184 perfiles y cero CV publicados al activar.
- Pendiente comprobación visual en un navegador con una sesión real y un CV autorizado. Revisar gestión de archivos retirados que no se pudieron enviar a papelera y posibles archivos huérfanos antes de escalar; la retirada invalida el acceso público incluso si el archivo queda privado en Drive.
- La interfaz de edición se encuentra en Mi perfil del Directorio. No se ha modificado el portal Mi Movida de la web principal ni la administración de Gestión.

## Operación
Si Google rechaza la renovación con invalid_grant, renovar únicamente Drive desde el flujo existente, con la cuenta info@movidasst.com:
https://lfdmbkzghnwvsapxypvt.supabase.co/functions/v1/drive-photo-connect/renew

No requiere nuevos secretos. No modificar Gmail o People API. La carpeta no debe compartirse ni hacerse pública; los PDF se sirven mediante la API con autorización revocable. No se garantiza borrar las copias que otros visitantes hayan conservado.