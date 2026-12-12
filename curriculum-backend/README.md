# Currículum profesional — borrador de integración

No publicar esta rama ni ejecutar schema.sql en producción hasta completar las pruebas.

## Pendiente
- Implementar y probar la Edge Function drive-curriculum-api. No está desplegada.
- Autorizar a la aplicación OAuth (scope drive.file) para la carpeta privada de currículums creada en Drive, sin ampliar permisos a todo Drive; comprobar creación/lectura y que ningún archivo herede acceso público.
- Probar schema.sql en entorno de pruebas, revisar RLS, permisos, actualización del RPC público y compatibilidad con los perfiles anteriores.
- La API debe verificar país/documento/código en servidor, validar PDF y tamaño, controlar concurrencia, guardar consentimiento explícito, entregar documentos con token revocable sin exponer el ID de Drive ni las credenciales, gestionar archivos retirados y limitar abuso. Usar el esquema y las funciones de servicio como base; no usar una clave de servicio en el navegador.
- Probar registro nuevo con/sin CV, fallo de carga sin revertir registro, enlaces válidos e inválidos, perfil existente, cambio de PDF, ocultación, eliminación, revocación de URL anterior y visualización en móvil. Verificar advertencia sobre información sensible, derechos de privacidad y retención.
- Los CV enlazados externamente pueden seguir siendo accesibles por su URL original aunque se retiren del Directorio.
- Ajustar aviso de privacidad y revisar controles de descargas automatizadas antes del lanzamiento.
- Mi Movida sigue siendo de consulta; la edición se realiza en Mi perfil del Directorio.
