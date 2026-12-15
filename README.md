# Directorio de La Movida de SST+

La portada es index.html. El buscador usa geo_buscar y abre fichas mediante geo_ficha. El mapa y las métricas consultan geo_mapa cuando se necesitan. La configuración de cuenta se guarda en el esquema privado geo_plus y no requiere cambios en la tabla integrantes.

## Validación

Ejecutar `node verificar.mjs`. Tras actualizar países y servicios en generar-seo.mjs, ejecutar `node generar-seo.mjs` y repetir la validación. Revisar Buscar, Mapa, Métricas, Registro y Mi perfil en móvil y escritorio. Probar una ficha directa sin WebGL y los formatos de QR antiguos.

## Operación

Los avisos se revisan en Mi perfil con el rol administrador_general activo. Las solicitudes de contacto requieren habilitación del destinatario. Los conteos de acciones miden interacciones y pueden incluir repeticiones. Las búsquedas se agregan por categoría sin guardar texto libre. El servicio de desconexión no almacena perfiles ni archivos.

## Recuperación

La versión previa al despliegue está en c310552260ea2b6f41d7f86550949705de6fa39a. Conservar las reglas de privacidad en el servidor. Para restablecer la interfaz anterior recuperar index.html desde esa revisión mediante un commit nuevo. Conservar los archivos de compatibilidad, incluyendo app.html, el generador QR y los módulos anteriores. Comprobar el total de perfiles y las preferencias de privacidad antes de publicar.
