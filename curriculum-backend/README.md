# Currículum profesional — Supabase + Google Drive API

## Estado 12/12/2026
- Migración privada directory_cv_private_v1 aplicada y permisos comprobados.
- Migración directory_cv_drive_direct_config_v1 aplicada.
- Edge Function drive-curriculum-api v3 activa con adaptador drive.ts. No usa Apps Script.
- Dos pruebas de inicialización ejecutadas. Google rechazó la renovación del permiso existente: invalid_grant.
- No se ha creado la carpeta desde la API. La carpeta privada creada previamente por el conector se conserva.
- No se ha modificado el RPC público del Directorio ni publicado los frontends.

## Siguiente acción
Renovar únicamente Google Drive con la cuenta info@movidasst.com mediante el flujo ya existente:
https://lfdmbkzghnwvsapxypvt.supabase.co/functions/v1/drive-photo-connect/renew

No se requiere Apps Script ni nuevos secretos. La autorización se guarda mediante la integración existente. No cambiar la configuración de Gmail ni People API.

Tras la renovación, ejecutar de nuevo la prueba de inicialización mediante la configuración privada y su desafío de un solo uso. Debe confirmar creación de carpeta privada por la API, carga, lectura y envío a papelera del archivo sintético. Verificar que la carpeta solo tenga permiso de propietario. El adaptador limita operaciones a archivos propios etiquetados dentro de esa carpeta.

Antes de publicar: revisar protección contra descargas masivas y limpieza de archivos retirados/huérfanos, validar autorización y revocación de CV, probar registro nuevo y perfil existente, visualización móvil, sustitución y retirada, aviso de privacidad. Aplicar únicamente la sección final de schema.sql que modifica el RPC público tras las pruebas. No repetir la migración privada. Fusionar las dos PR solo después de verificar los flujos completos.

Los CV externos siguen bajo control de su proveedor; retirar el enlace del Directorio no revoca las copias ni el enlace original.
