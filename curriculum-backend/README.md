# Currículum profesional: despliegue y verificación

## Estado 12/12/2026
- Carpeta privada creada y verificada: https://drive.google.com/drive/folders/1uVIqhO2tjoiwY_D9ADTnko_u5xU2r1z6
- Migración directory_cv_private_v1 aplicada. Solo la parte privada de schema.sql, no la modificación de directorio_internacional_v1. NO volver a ejecutar el esquema completo.
- Edge Function drive-curriculum-api desplegada (v1).
- Registro y Directorio permanecen en ramas de revisión. No fusionar hasta completar pruebas.

## Activación del puente independiente de Google Drive
1. En https://script.google.com/home/projects/create con la cuenta propietaria de la carpeta, crear un proyecto "Movida CV Drive".
2. Copiar Code.gs de esta rama.
3. En Configuración del proyecto > Propiedades de la secuencia de comandos, establecer CV_FOLDER_ID en 1uVIqhO2tjoiwY_D9ADTnko_u5xU2r1z6 y CV_SHARED_SECRET en un secreto aleatorio de al menos 32 caracteres. No escribir secretos en GitHub, en el cliente ni en el chat.
4. Implementar > Nueva implementación > Aplicación web, ejecutar como el propietario, acceso Cualquier persona (la API exige el secreto servidor a servidor; no concede acceso público a la carpeta). Autorizar los permisos solicitados. Si la organización no permite aplicaciones web anónimas, detener y evaluar OAuth independiente.
5. En https://supabase.com/dashboard/project/lfdmbkzghnwvsapxypvt/functions/secrets registrar CV_BRIDGE_URL (URL /exec de la implementación) y CV_SHARED_SECRET (el mismo valor). Mantener las variables existentes intactas.
6. Verificar llamada health desde el servidor, carga de PDF ficticio, permisos privados, lectura por token autorizado, cambio de CV, retiro, eliminación y revocación. No poner datos reales en pruebas.
7. Aplicar únicamente la sección final de schema.sql que modifica el RPC público tras verificar el esquema y revisar el aviso de privacidad.
8. Revisar protección frente a descargas masivas, limpieza de archivos retirados/huérfanos y cuotas de Apps Script. Comprobar el flujo de registro con/sin CV y que un fallo opcional no invalide el registro.
9. Fusionar ambos PR solo tras completar las pruebas.

## Diseño y limitaciones
- CV de máximo 3 MiB, enlace externo opcional, consentimiento separado, almacenamiento privado. El documento se sirve por un enlace revocable controlado por Supabase.
- No se publican IDs de Drive. El enlace externo original sigue bajo control del proveedor y del integrante.
- El puente utiliza DriveApp con autorización del propietario; su código limita operaciones a la carpeta exclusiva. El secreto solo permanece en propiedades del servidor.
- Mi Movida sigue siendo de consulta; la edición se realiza en Mi perfil del Directorio.
