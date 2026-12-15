# Directorio de La Movida de SST+

La portada es index.html. El buscador usa geo_buscar y abre fichas mediante geo_ficha. El mapa y las métricas consultan geo_mapa cuando se necesitan. La configuración de cuenta se guarda en el esquema privado geo_plus y no requiere cambios en la tabla integrantes.

## Validación

Ejecutar `npm ci --ignore-scripts`, `node verificar.mjs` y `npm test`. GitHub Actions ejecuta estas comprobaciones en cada cambio de la rama de mejoras y en main. Tras actualizar países y servicios en generar-seo.mjs, ejecutar `node generar-seo.mjs` y repetir la validación. Revisar Buscar, Mapa, Métricas, Registro y Mi perfil en móvil y escritorio. Probar una ficha directa sin WebGL y los formatos de QR antiguos.

## Operación

Los avisos se revisan en Mi perfil con el rol administrador_general activo. Las solicitudes de contacto requieren habilitación del destinatario. Los conteos de acciones miden interacciones y pueden incluir repeticiones. Las búsquedas se agregan por categoría sin guardar texto libre. El servicio de desconexión no almacena perfiles ni archivos.

## Bolsa de empleo y administración

Las vacantes y postulaciones se gestionan desde Mi perfil y la bolsa pública se consulta en Buscar > Empresas y oportunidades. Los estados, permisos y consentimiento son validados por las funciones del servidor `geo_panel` y `geo_ofertas`; las pruebas locales emplean datos simulados. No se envían avisos automáticos de empleo: solo se guarda la preferencia. Las páginas `/zonas/` y `/especialidades/` no contienen datos personales; las fichas individuales se mantienen fuera de la indexación. Los índices agregados se revisan al actualizar el catálogo y las zonas.

## Recuperación

La referencia anterior a este bloque de mejoras es b6fa71348e5bd3d2fe2ce098dbb921ac22c575a8. La plantilla de credencial coincide con el rediseño aprobado en 61438f4713e7a20a59f36fea50d47038b778d614. No confundir las copias internas de GEO con un respaldo integral de Supabase; comprobar la restauración en un entorno aislado antes de confiar en una copia. Conservar las reglas de privacidad en el servidor. Para restablecer la interfaz anterior recuperar index.html desde esa revisión mediante un commit nuevo. Conservar los archivos de compatibilidad, incluyendo app.html, el generador QR y los módulos anteriores. Comprobar el total de perfiles y las preferencias de privacidad antes de publicar.
