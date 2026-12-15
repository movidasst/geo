        function initMap() {
            if (!window.L) {
                throw new Error('Leaflet no se cargó.');
            }
            if (typeof L.markerClusterGroup !== 'function') {
                throw new Error('El complemento Leaflet MarkerCluster no se cargó.');
            }

            const mapContainer = document.getElementById('map-container');
            if (!mapContainer) throw new Error('No existe el contenedor #map-container.');

            map = L.map(mapContainer, {
                zoomControl: false,
                worldCopyJump: true,
                minZoom: 2, maxZoom:19
            }).setView([12, -45], 2);

geoBaseMap(map);
            markersCluster = L.markerClusterGroup({
                showCoverageOnHover: false,
                maxClusterRadius: 38,
                spiderfyOnMaxZoom: true,
                zoomToBoundsOnClick: true,
                spiderfyDistanceMultiplier: 2.15,
                spiderLegPolylineOptions: { weight: 2.2, color: '#007c83', opacity: 0.68 }
            });
            map.addLayer(markersCluster);
            countryLayer = L.layerGroup().addTo(map);

            let temporizadorZoomMapa = null;
            map.on('zoomend', () => {
                clearTimeout(temporizadorZoomMapa);
                temporizadorZoomMapa = setTimeout(() => {
                    const mostrarPaises = !stateFiltros.modoHeatmap && stateFiltros.pais === 'todos' && map.getZoom() <= 3;
                    const nuevaFirma = mostrarPaises
                        ? 'paises'
                        : (map.getZoom() >= 10 ? 'personas-foto' : 'personas-punto');

                    // No reconstruir el clúster en cada nivel de zoom. Hacerlo interrumpía
                    // el clic/zoom interno de MarkerCluster en escritorio, especialmente
                    // en países con varios integrantes muy próximos como España e Italia.
                    if (nuevaFirma !== firmaRenderMapa) {
                        aplicarFiltrosGlobales({ preservarVista: true });
                    }
                }, 90);
            });

            map.on('locationfound', (e) => {
                mostrarNotificacion('Ubicación obtenida', 'fa-check');
                L.circleMarker(e.latlng, {
                    radius: 8,
                    fillColor: '#f4b400',
                    color: '#fff',
                    weight: 2,
                    opacity: 1,
                    fillOpacity: 0.8
                }).addTo(map).bindPopup('Estás aquí').openPopup();
            });

            map.on('locationerror', () => {
                mostrarNotificacion('No fue posible obtener tu ubicación', 'fa-location-crosshairs');
            });

            // Corrige franjas grises causadas por cambios de altura del navegador móvil.
            [0, 120, 400, 1000].forEach(delay => {
                setTimeout(() => {
                    actualizarAlturaAplicacion();
                    map.invalidateSize({ pan: false, animate: false });
                }, delay);
            });
        }

        function mostrarNotificacion(texto, iconoClass) {
            const toast = document.getElementById('toast-notification');
            if(!toast) return;
            document.getElementById('toast-icon').className = `fa-solid ${iconoClass}`;
            document.getElementById('toast-text').innerText = texto;
            toast.classList.remove('opacity-0');
            setTimeout(() => toast.classList.add('opacity-0'), 3500);
        }



        function obtenerFechaRecuperacionAPA() {
            try {
                return new Intl.DateTimeFormat('es-VE', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                }).format(new Date());
            } catch (error) {
                const fecha = new Date();
                return `${fecha.getDate()}/${fecha.getMonth() + 1}/${fecha.getFullYear()}`;
            }
        }

        function construirReferenciaAPA() {
            const fecha = obtenerFechaRecuperacionAPA();
            return `Linares Brea, D. (s. f.). Directorio de Profesionales y Servicios de SST [Directorio en línea]. La Movida SST Plus. Recuperado el ${fecha}, de https://directorio.movidasst.com`;
        }

        function actualizarBloqueAPA() {
            const fechaElement = document.getElementById('apa-retrieval-date');
            if (fechaElement) fechaElement.textContent = obtenerFechaRecuperacionAPA();
        }

        async function copiarTextoAPA(texto, mensajeExito) {
            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(texto);
                } else {
                    const area = document.createElement('textarea');
                    area.value = texto;
                    area.setAttribute('readonly', '');
                    area.style.position = 'fixed';
                    area.style.opacity = '0';
                    area.style.pointerEvents = 'none';
                    document.body.appendChild(area);
                    area.select();
                    const copiado = document.execCommand('copy');
                    document.body.removeChild(area);
                    if (!copiado) throw new Error('El navegador rechazó la copia.');
                }
                mostrarNotificacion(mensajeExito || 'Texto copiado', 'fa-check');
                return true;
            } catch (error) {
                console.error('No se pudo copiar:', error);
                mostrarNotificacion('No se pudo copiar automáticamente', 'fa-triangle-exclamation');
                return false;
            }
        }

        function copiarReferenciaAPA() {
            return copiarTextoAPA(construirReferenciaAPA(), 'Referencia APA 7 copiada');
        }

        function localizarUsuario() {
            if(navigator.vibrate) navigator.vibrate(50);
            if (!map || !navigator.geolocation) {
                mostrarNotificacion('Geolocalización no disponible', 'fa-location-crosshairs');
                return;
            }
            mostrarNotificacion('Buscando tu ubicación...', 'fa-location-crosshairs fa-spin');
            map.locate({ setView: true, maxZoom: 12, timeout: 10000 });
        }


        function numeroActividad(valor) {
            const numero = Number(valor);
            return Number.isFinite(numero) ? numero : 0;
        }

        function formatearXP(valor) {
            return Math.round(numeroActividad(valor)).toLocaleString('es-VE');
        }

        function datosActividad(item) {
            const puntos = numeroActividad(item?.puntos);
            const posicion = Number(item?.posicion_actividad);
            const estudios = numeroActividad(item?.estudios_participados);
            return {
                puntos,
                posicion: Number.isFinite(posicion) && posicion > 0 ? Math.trunc(posicion) : null,
                estudios: Math.max(0, Math.trunc(estudios)),
                nivel: String(item?.nivel || 'Participante').trim() || 'Participante',
                icono: String(item?.nivel_icono || '🥉').trim() || '🥉'
            };
        }

        function chipActividadHTML(item, compacto = false) {
            if(item.actividad_oculta)return ''; const a = datosActividad(item);
            const posicion = a.posicion ? ` · #${a.posicion}` : '';
            const clases = compacto
                ? 'inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-1 text-[9px] font-black text-amber-800'
                : 'inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1.5 text-[10px] font-black text-amber-800';
            return `<span class="${clases}" title="Participación acumulada en La Movida SST"><span>${escapeHTML(a.icono)}</span><span>${escapeHTML(a.nivel)} · ${formatearXP(a.puntos)} XP${posicion}</span></span>`;
        }

        function crearMarcadorActividad(item, lat, lng, pinColor) {
            const fotoRaw = String(item?.foto_url || item?.foto || '');
            const nombreMarcador = String(item?._nombre_completo || 'Profesional SST').trim();
            if (map?.getZoom() >= 10 && fotoRaw) {
                let foto = fotoRaw;
                if (fotoRaw.includes('id=')) foto = `https://lh3.googleusercontent.com/d/${fotoRaw.split('id=')[1].split('&')[0]}`;
                else if (fotoRaw.includes('/d/')) foto = `https://lh3.googleusercontent.com/d/${fotoRaw.split('/d/')[1].split('/')[0]}`;
                const iconoFoto = L.divIcon({
                    className: 'movida-activity-div-icon',
                    html: `<div class="member-map-touch-target" aria-label="Abrir perfil de ${escapeHTML(nombreMarcador)}"><div class="member-photo-map-marker" style="box-shadow:0 0 0 3px ${pinColor}55,0 6px 16px rgba(15,23,42,.3)"><img src="${escapeHTML(foto)}" alt="" loading="lazy" onerror="this.parentElement.style.background='${pinColor}';this.remove()"></div></div>`,
                    iconSize: [46, 46],
                    iconAnchor: [23, 23]
                });
                return L.marker([lat, lng], { icon: iconoFoto, keyboard: true, riseOnHover: true, title: `Abrir perfil de ${nombreMarcador}` });
            }

            const actividad = datosActividad(item);
            if (actividad.puntos <= 0) {
                const iconoPunto = L.divIcon({
                    className: 'movida-activity-div-icon',
                    html: `<div class="member-map-touch-target" aria-label="Abrir perfil de ${escapeHTML(nombreMarcador)}"><span class="member-map-dot" style="background:${pinColor}"></span></div>`,
                    iconSize: [46, 46],
                    iconAnchor: [23, 23]
                });
                return L.marker([lat, lng], { icon: iconoPunto, keyboard: true, riseOnHover: true, title: `Abrir perfil de ${nombreMarcador}` });
            }

            const icon = L.divIcon({
                className: 'movida-activity-div-icon',
                html: `<div class="member-map-touch-target" aria-label="Abrir perfil de ${escapeHTML(nombreMarcador)}"><div class="movida-activity-marker" style="background:${pinColor}"><span class="movida-activity-marker__badge">${escapeHTML(actividad.icono)}</span></div></div>`,
                iconSize: [46, 46],
                iconAnchor: [23, 23]
            });
            return L.marker([lat, lng], { icon, keyboard: true, riseOnHover: true, title: `Abrir perfil de ${nombreMarcador}` });
        }

        function colorMarcadorIntegrante(item) {
            if (item?._laboral_clean === 'Buscando') return '#70ad47';
            if (item?._laboral_clean === 'Independiente') return '#ffb600';
            return '#007b85';
        }

        function crearMarcadorPais(iso2, cantidad, coords) {
            const nombre = nombrePais(iso2);
            const icon = L.divIcon({
                className: 'movida-activity-div-icon',
                html: `<div class="country-marker-shell" aria-label="${escapeHTML(nombre)}: ${cantidad} integrantes"><span class="country-marker-flag">${banderaPais(iso2)}</span><span><span class="country-marker-count">${cantidad.toLocaleString('es')}</span><span class="country-marker-name">${escapeHTML(nombre)}</span></span></div>`,
                iconSize: [68, 40],
                iconAnchor: [34, 20]
            });
            const marker = L.marker([coords.lat, coords.lng], { icon, keyboard: true, riseOnHover: true, title: `${nombre}: ${cantidad}` });
            marker.bindTooltip(`<strong>${escapeHTML(nombre)}</strong><br>${cantidad.toLocaleString('es')} profesionales`, { direction: 'top', offset: [0, -18], opacity: .96 });
            marker.on('click', () => map.setView([coords.lat, coords.lng], iso2 === 'VE' ? 5 : 5, { animate: true, duration: .7 }));
            return marker;
        }

        async function fetchYProcesarDatos() {
            const solicitud = ++solicitudDirectorio;
            const status = document.getElementById('dashboard-status');
            const retry = document.getElementById('dashboard-retry');
            if (status) status.textContent = 'Cargando perfiles del Directorio…';
            retry?.classList.add('hidden');
            try {
                if (!supabaseClient) throw new Error('El cliente de Supabase no está inicializado.');
                window.MovidaServices?.initFilters((name, args) => supabaseClient.rpc(name, args));

                /*
                 * La tabla integrantes está cerrada.
                 * El mapa consume únicamente la función pública autorizada.
                 */
                const PAGE_SIZE = 1000;

                async function consultarRpcPaginada(nombreRpc) {
                    const filas = [];
                    for (let desde = 0; ; desde += PAGE_SIZE) {
                        const respuesta = await conTimeout(
                            supabaseClient
                                .rpc(nombreRpc)
                                .range(desde, desde + PAGE_SIZE - 1),
                            15000,
                            `Supabase tardó más de 15 segundos al consultar ${nombreRpc}.`
                        );
                        if (respuesta.error) throw respuesta.error;
                        const pagina = Array.isArray(respuesta.data) ? respuesta.data : [];
                        filas.push(...pagina);
                        if (pagina.length < PAGE_SIZE) break;
                    }
                    return filas;
                }

const data=await consultarRpcPaginada('geo_mapa');
if(solicitud!==solicitudDirectorio)return;
data.forEach(prepararPersona);
                globalData = data;
                poblarSelectorPaisesMetricas(globalData);
                consultaMetricas = new Date();
                procesarDatosParaDashboard(globalData);
                if (status) status.textContent = data.length
                    ? 'Datos consultados el ' + consultaMetricas.toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })
                    : 'El Directorio no devolvió perfiles.';

                aplicarFiltrosGlobales();

                if (data.length === 0) {
                    mostrarNotificacion('El directorio público no devolvió registros', 'fa-database');
                }
            } catch (error) {
                if (solicitud !== solicitudDirectorio) return;
                if (status) status.textContent = consultaMetricas
                    ? 'No se pudo actualizar. Se muestran los datos de la consulta anterior.'
                    : 'No se pudieron cargar los perfiles del Directorio.';
                retry?.classList.remove('hidden');
                const detalle = error?.message || String(error);
                mostrarNotificacion('Error cargando la base de datos', 'fa-triangle-exclamation');
mostrarErrorVisible('Directorio','No se pudieron actualizar los datos. Intenta de nuevo.');
            } finally {
                ocultarSplash();
            }
        }

        function selectChip(grupo, valor) {
            if(navigator.vibrate) navigator.vibrate(20);
            document.querySelectorAll(`.chip-${grupo}`).forEach(btn => {
                btn.classList.remove('bg-movida-navy', 'text-white', 'border-movida-navy');
                btn.classList.add('bg-slate-50', 'text-slate-500', 'border-slate-200');
            });
            const selectedBtn = Array.from(document.querySelectorAll(`.chip-${grupo}`)).find(btn => btn.innerText.toLowerCase() === valor.toLowerCase() || (valor==='todos' && (btn.innerText==='Todos' || btn.innerText==='Ambos')));
            if(selectedBtn) {
                selectedBtn.classList.remove('bg-slate-50', 'text-slate-500', 'border-slate-200');
                selectedBtn.classList.add('bg-movida-navy', 'text-white', 'border-movida-navy');
            }
            stateFiltros[grupo] = valor;
        }

        function marcarFiltroPildora(btnEl) {
            document.querySelectorAll('.filter-pill').forEach(btn => {
                if(!btn.innerHTML.includes('Filtros')){
                    btn.classList.remove('active', 'bg-movida-navy', 'text-white');
                    btn.classList.add('bg-white', 'text-slate-500');
                }
            });
            btnEl?.classList.remove('bg-white', 'text-slate-500');
            btnEl?.classList.add('active', 'bg-movida-navy', 'text-white');
        }

        function setFiltroPildora(tipo, btnEl) {
            if(navigator.vibrate) navigator.vibrate(30);
            marcarFiltroPildora(btnEl);
            
            if(tipo === 'todos') { selectChip('genero', 'todos'); selectChip('laboral', 'todos'); }
            else if(tipo === 'asesores') { selectChip('laboral', 'Independiente'); selectChip('genero', 'todos'); }
            else if(tipo === 'buscando') { selectChip('laboral', 'Buscando'); selectChip('genero', 'todos'); }
            aplicarFiltrosGlobales();
        }

        function buscarNombreLive(texto) {
            const container = document.getElementById('resultados-nombre');
            const term = normalizarTextoMetrica(texto);
            if (term.length < 2) { container.classList.add('hidden'); return; }
            const filtrados = globalData.filter(item => cumpleFiltrosDirectorio(item, { omitirNombre: true }) && normalizarTextoMetrica(item._nombre_completo).includes(term)).slice(0, 5);
            
            if (filtrados.length === 0) {
                container.innerHTML = '<div class="p-4 text-xs text-slate-500 font-medium text-center">No se encontraron profesionales...</div>';
                container.classList.remove('hidden'); return;
            }
            let html = '';
            filtrados.forEach(item => {
                const itemStr = encodeURIComponent(JSON.stringify(item)).replace(/'/g, '%27');
                let iconGen = item.genero === 'Femenino' ? 'fa-venus text-movida-green' : 'fa-mars text-movida-teal';
                html += `
                <div class="p-3 border-b border-slate-100 hover:bg-slate-50 active:bg-slate-100 cursor-pointer flex items-center gap-3 transition-colors" onclick="seleccionarProfesionalBuscado('${itemStr}')">
                    <div class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200 shadow-sm"><i class="fa-solid ${iconGen} text-[10px]"></i></div>
                    <div class="truncate min-w-0">
                        <p class="text-xs font-bold text-movida-navy truncate leading-tight">${escapeHTML(item._nombre_completo)}</p>
                        <p class="text-[9px] font-medium text-slate-500 truncate mt-0.5">${escapeHTML(ubicacionIntegrante(item, true))} • ${escapeHTML(item._profesion_clean || '').toLowerCase()}</p>
                        <div class="mt-1">${chipActividadHTML(item, true)}</div>
                    </div>
                </div>`;
            });
            container.innerHTML = html; container.classList.remove('hidden');
        }

        function seleccionarProfesionalBuscado(itemStr) {
            if(navigator.vibrate) navigator.vibrate(30);
            const item = JSON.parse(decodeURIComponent(itemStr));
            document.getElementById('filtro-nombre').value = item._nombre_completo;
            document.getElementById('resultados-nombre').classList.add('hidden');
            stateFiltros.nombreBusqueda = item._nombre_completo.toLowerCase();
            aplicarFiltrosGlobales(); cerrarTodosLosPaneles(); setTimeout(() => { abrirPerfil(itemStr); }, 400); 
        }

        function leerFiltrosDirectorio() {
            stateFiltros.pais = document.getElementById('filtro-pais')?.value || 'todos';
            stateFiltros.estado = document.getElementById('filtro-estado')?.value || 'todos';
            stateFiltros.municipio = document.getElementById('filtro-municipio')?.value || 'todos';
            stateFiltros.servicio = document.getElementById('filtro-servicio')?.value || 'todos';
            stateFiltros.nombreBusqueda = normalizarTextoMetrica(document.getElementById('filtro-nombre')?.value || '');
        }

        function actualizarResumenFiltrosDirectorio() {
            const textoSeleccion = id => document.getElementById(id)?.selectedOptions?.[0]?.textContent?.trim() || '';
            const nombre = document.getElementById('filtro-nombre')?.value.trim() || '';
            const otrosPersonas = ['academico','laboral','genero'].some(key => stateFiltros[key] !== 'todos');
            const paisActivo = stateFiltros.pais !== 'todos' || stateFiltros.estado !== 'todos' || stateFiltros.municipio !== 'todos';
            const pais = [stateFiltros.pais !== 'todos' ? textoSeleccion('filtro-pais') : 'Todos los países', stateFiltros.estado !== 'todos' ? stateFiltros.estado : '', stateFiltros.municipio !== 'todos' ? stateFiltros.municipio : ''].filter(Boolean).join(' · ');
            const datos = {
                servicios: { activo: stateFiltros.servicio !== 'todos', texto: stateFiltros.servicio !== 'todos' ? textoSeleccion('filtro-servicio') : 'Cualquier servicio' },
                pais: { activo: paisActivo, texto: pais },
                personas: { activo: Boolean(nombre || otrosPersonas), texto: nombre || (otrosPersonas ? 'Opciones activas' : 'Nombre o apellido') }
            };
            Object.entries(datos).forEach(([key,value]) => {
                const button = document.getElementById('directory-filter-'+key);
                if (!button) return;
                button.classList.toggle('has-filter', value.activo);
                button.querySelector('.directory-filter-value').textContent = value.texto;
                button.title = value.texto;
            });
        }

        function abrirFiltroDirectorio(grupo = 'servicios') {
            const datos = {
                servicios: ['Servicios','Elige un servicio para encontrar profesionales que lo hayan publicado.','Limpiar servicio','filtro-servicio'],
                pais: ['País','Busca por país. Para Venezuela también puedes elegir estado y municipio.','Limpiar país','filtro-pais'],
                personas: ['Personas','Busca por nombre o apellido. Puedes combinar esta búsqueda con servicio y país.','Limpiar búsqueda','filtro-nombre']
            };
            filtroDirectorioActivo = datos[grupo] ? grupo : 'servicios';
            const [titulo,descripcion,limpiar,target] = datos[filtroDirectorioActivo];
            document.querySelectorAll('[data-directory-filter]').forEach(section => { section.hidden = section.dataset.directoryFilter !== filtroDirectorioActivo; });
            document.getElementById('directory-filter-title').textContent = titulo;
            document.getElementById('directory-filter-description').textContent = descripcion;
            document.getElementById('directory-filter-clear').textContent = limpiar;
            document.querySelectorAll('.directory-filter-button').forEach(button => button.setAttribute('aria-expanded',String(button.id === 'directory-filter-'+filtroDirectorioActivo)));
            document.getElementById('ui-backdrop').classList.remove('hidden');
            setTimeout(() => {
                document.getElementById('ui-backdrop').classList.remove('opacity-0');
                document.getElementById('advanced-filters-sheet').classList.remove('translate-y-full');
                document.getElementById(target)?.focus({preventScroll:true});
            }, 10);
        }

        function limpiarFiltroDirectorioActivo() {
            if (filtroDirectorioActivo === 'servicios') {
                document.getElementById('filtro-servicio').value = 'todos';
            } else if (filtroDirectorioActivo === 'pais') {
                document.getElementById('filtro-pais').value = 'todos';
                document.getElementById('filtro-estado').value = 'todos';
                stateFiltros.continente = 'todos';
                actualizarMunicipios();
                actualizarVisibilidadFiltrosTerritoriales();
            } else {
                document.getElementById('filtro-nombre').value = '';
                document.getElementById('resultados-nombre').classList.add('hidden');
                selectChip('academico','todos'); selectChip('laboral','todos'); selectChip('genero','todos');
            }
            aplicarFiltrosGlobales({ ajustarResultados: true });
        }

        function abrirFiltrosAvanzados() {
            abrirFiltroDirectorio('servicios');
        }

        function cerrarTodosLosPaneles() { Geo.close();
            document.querySelectorAll('.directory-filter-button').forEach(button => button.setAttribute('aria-expanded','false'));
            document.getElementById('advanced-filters-sheet').classList.add('translate-y-full');
            document.getElementById('profile-sheet').classList.add('translate-y-full');
            document.getElementById('ui-backdrop').classList.add('opacity-0');
            setTimeout(() => {if(document.getElementById('ui-backdrop').classList.contains('opacity-0'))document.getElementById('ui-backdrop').classList.add('hidden')},300);
        }

        function restablecerFiltrosAvanzados() {
            if(document.getElementById('filtro-pais')) document.getElementById('filtro-pais').value = 'todos';
            if(document.getElementById('filtro-estado')) document.getElementById('filtro-estado').value = 'todos';
            const muniSelect = document.getElementById('filtro-municipio');
            if(muniSelect) {
                muniSelect.innerHTML = '<option value="todos">Todos</option>'; muniSelect.disabled = true;
                muniSelect.classList.add('text-slate-400', 'cursor-not-allowed'); muniSelect.classList.remove('text-movida-navy');
            }
            if(document.getElementById('filtro-nombre')) document.getElementById('filtro-nombre').value = '';
            if(document.getElementById('resultados-nombre')) document.getElementById('resultados-nombre').classList.add('hidden');
            stateFiltros.nombreBusqueda = '';
            if (document.getElementById('filtro-servicio')) document.getElementById('filtro-servicio').value = 'todos';
            stateFiltros.continente = 'todos';
            document.querySelectorAll('.map-region-chip').forEach(chip => chip.classList.toggle('active', chip.dataset.region === 'todos'));
            selectChip('academico', 'todos'); selectChip('laboral', 'todos'); selectChip('genero', 'todos');
            marcarFiltroPildora(document.querySelector('.filter-pill'));
            actualizarVisibilidadFiltrosTerritoriales();
        }

        function limpiarFiltrosAvanzados() {
            restablecerFiltrosAvanzados();
            aplicarFiltrosGlobales({ ajustarResultados: true }); cerrarTodosLosPaneles(); mostrarNotificacion('Filtros limpiados', 'fa-eraser');
        }

        function actualizarMunicipios() {
            const estadoSelect = document.getElementById('filtro-estado');
            const muniSelect = document.getElementById('filtro-municipio');
            if (!estadoSelect || !muniSelect) return;
            
            muniSelect.innerHTML = '<option value="todos">Todos</option>';
            stateFiltros.municipio = 'todos';
            if (estadoSelect.value === 'todos') {
                muniSelect.disabled = true; muniSelect.classList.add('text-slate-400', 'cursor-not-allowed'); muniSelect.classList.remove('text-movida-navy');
            } else {
                const municipios = new Map();
                const claveEstado = claveTerritorial(estadoSelect.value);
                globalData.forEach(item => {
                    if (item.pais_iso2 !== 'VE' || claveTerritorial(item.estado) !== claveEstado) return;
                    const clave = claveTerritorial(item.municipio);
                    if (clave && !municipios.has(clave)) municipios.set(clave, toTitleCase(item.municipio));
                });
                [...municipios.values()].sort((a, b) => a.localeCompare(b, 'es'))
                    .forEach(nombre => muniSelect.add(new Option(nombre, nombre)));
                muniSelect.disabled = false; muniSelect.classList.remove('text-slate-400', 'cursor-not-allowed'); muniSelect.classList.add('text-movida-navy');
            }
        }

        function toggleHeatmap({ aplicar = true } = {}) {
            stateFiltros.modoHeatmap = !stateFiltros.modoHeatmap;
            const btn = document.getElementById('btn-heatmap');
            if(stateFiltros.modoHeatmap) {
                btn.classList.add('bg-movida-navy', 'text-white'); btn.classList.remove('bg-white', 'text-movida-teal'); mostrarNotificacion('Mapa de Calor activado', 'fa-fire');
            } else {
                btn.classList.remove('bg-movida-navy', 'text-white'); btn.classList.add('bg-white', 'text-movida-teal'); mostrarNotificacion('Marcadores activados', 'fa-location-dot');
            }
            if (aplicar) aplicarFiltrosGlobales();
        }

        function esRegistroBaseValido(item) {
            if (!item) return false;
            const pais = String(item.pais_iso2 || 'VE').trim();
            return Boolean(pais);
        }

        function cumpleFiltrosDirectorio(item, { omitirNombre = false } = {}) {
            if (!esRegistroBaseValido(item)) return false;
            if (stateFiltros.pais !== 'todos' && item.pais_iso2 !== stateFiltros.pais) return false;
            if (!perteneceARegion(item.pais_iso2, stateFiltros.continente)) return false;
            if (stateFiltros.academico !== 'todos' && item._nivel_acad !== stateFiltros.academico) return false;
            if (stateFiltros.estado !== 'todos' && claveTerritorial(item.estado) !== claveTerritorial(stateFiltros.estado)) return false;
            if (stateFiltros.municipio !== 'todos' && claveTerritorial(item.municipio) !== claveTerritorial(stateFiltros.municipio)) return false;
            if (stateFiltros.laboral !== 'todos' && item._laboral_clean !== stateFiltros.laboral) return false;
            if (stateFiltros.genero !== 'todos' && item.genero !== stateFiltros.genero) return false;
            if (window.MovidaServices && !window.MovidaServices.matches(item,stateFiltros.servicio)) return false;
            if (!omitirNombre && stateFiltros.nombreBusqueda && !normalizarTextoMetrica(item._nombre_completo).includes(stateFiltros.nombreBusqueda)) return false;
            return true;
        }

        function aplicarFiltrosGlobales(opciones = {}) {
            leerFiltrosDirectorio();
            actualizarResumenFiltrosDirectorio();
            const registrosBaseFiltrados = globalData.filter(item => Geo.inMap(item) && cumpleFiltrosDirectorio(item));

            Geo.sideList(registrosBaseFiltrados);if (!map || !markersCluster) {
                const countEl = document.getElementById('map-visible-count');
                if (countEl) countEl.textContent = String(registrosBaseFiltrados.length);
                const paisesEl = document.getElementById('map-visible-countries');
                const internacionalesEl = document.getElementById('map-visible-international');
                if (paisesEl) paisesEl.textContent = String(new Set(registrosBaseFiltrados.map(item => item.pais_iso2)).size);
                if (internacionalesEl) internacionalesEl.textContent = String(registrosBaseFiltrados.filter(item => item.pais_iso2 !== 'VE').length);
                return;
            }

            markersCluster.clearLayers();
            countryLayer?.clearLayers();
            if(heatmapLayer && map.hasLayer(heatmapLayer)) map.removeLayer(heatmapLayer);
            let countVisibles = 0;
            let heatPoints = [];
            let marcadoresArray = [];
            const registrosFiltrados = [];
            const paisesVisibles = new Set();
            let internacionalesVisibles = 0;

            registrosBaseFiltrados.forEach(item => {
                const baseCoords = coordenadasIntegrante(item);
                if (!baseCoords) {
                    console.warn('País sin coordenadas; se omite del mapa:', item.pais_iso2, item.codigo_integrante || item.id);
                    return;
                }

                countVisibles++;
                registrosFiltrados.push(item);
                paisesVisibles.add(item.pais_iso2);
                if (item.pais_iso2 !== 'VE') internacionalesVisibles++;
            });

            const modoPaises = !stateFiltros.modoHeatmap && stateFiltros.pais === 'todos' && map.getZoom() <= 3;
            firmaRenderMapa = modoPaises
                ? 'paises'
                : (map.getZoom() >= 10 ? 'personas-foto' : 'personas-punto');

            if (modoPaises) {
                const agrupados = new Map();
                registrosFiltrados.forEach(item => {
                    const iso2 = item.pais_iso2;
                    if (!agrupados.has(iso2)) agrupados.set(iso2, []);
                    agrupados.get(iso2).push(item);
                });
                agrupados.forEach((personas, iso2) => {
                    const coords = coordenadasPaises[iso2];
                    if (coords) countryLayer.addLayer(crearMarcadorPais(iso2, personas.length, coords));
                });
            } else {
                registrosFiltrados.forEach(item => {
                const baseCoords = coordenadasIntegrante(item);
                const esVenezuela = String(item.pais_iso2 || 'VE').toUpperCase() === 'VE';
                const desplazamiento = desplazamientoEstableIntegrante(item, esVenezuela ? 0.012 : 0.18);
                const lat = baseCoords.lat + desplazamiento.lat;
                const lng = baseCoords.lng + desplazamiento.lng;

                if (stateFiltros.modoHeatmap) heatPoints.push([lat, lng, 1]);
                else {
                    const pinColor = colorMarcadorIntegrante(item);
                    const marker = crearMarcadorActividad(item, lat, lng, pinColor);
                    const itemStr = encodeURIComponent(JSON.stringify(item)).replace(/'/g, '%27');
                    marker.on('click', () => abrirPerfil(itemStr));
                    marcadoresArray.push(marker);
                }
                });
            }
            
            if (stateFiltros.modoHeatmap && heatPoints.length > 0) {
                if (typeof L.heatLayer === 'function') {
                    heatmapLayer = L.heatLayer(heatPoints, {radius: 35, blur: 25, maxZoom: 8, gradient: {0.18: '#082f5b', 0.42: '#007c83', 0.68: '#17864b', 1: '#f4b400'}}).addTo(map);
                } else {
                    stateFiltros.modoHeatmap = false;
                    mostrarNotificacion('El complemento de mapa de calor no cargó', 'fa-triangle-exclamation');
                }
            } else if (marcadoresArray.length > 0) {
                markersCluster.addLayers(marcadoresArray); 
            }

            const puntosEncuadre = modoPaises
                ? Array.from(countryLayer?.getLayers() || []).map(marker => marker.getLatLng())
                : marcadoresArray.map(marker => marker.getLatLng());
            if ((!mapaEncuadradoInicial || opciones.ajustarResultados) && !opciones.preservarVista && puntosEncuadre.length > 0) {
                const limites = L.latLngBounds(puntosEncuadre);
                if (limites.isValid()) map.fitBounds(limites, { padding: [34, 34], maxZoom: modoPaises ? 3 : 6, animate: Boolean(opciones.ajustarResultados), duration: .7 });
                mapaEncuadradoInicial = true;
            }
            
            document.getElementById('map-visible-count').innerText = countVisibles;
            const paisesEl = document.getElementById('map-visible-countries');
            const internacionalesEl = document.getElementById('map-visible-international');
            if (paisesEl) paisesEl.innerText = paisesVisibles.size;
            if (internacionalesEl) internacionalesEl.innerText = internacionalesVisibles;
        }

