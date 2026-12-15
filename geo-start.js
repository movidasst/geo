        function switchTab(tabId) {
            if(navigator.vibrate) navigator.vibrate(50);
            
            ['search-view','map-view', 'dashboard-view', 'info-view', 'credencial-view'].forEach(id => {
                const el = document.getElementById(id); 
                const btn = document.getElementById(`btn-${id}`);
                
                if (!el || !btn) return; 
                
                el.inert=id!==tabId;
btn.setAttribute('aria-current',id===tabId?'page':'false');
let zIndex = id === 'map-view' ? 'z-10' : 'z-20';
                
                if(id === tabId) { 
                    el.className = `view-active absolute inset-0 ${zIndex} overflow-y-auto pb-[120px] pt-[85px] px-2`; 
                    btn.classList.add('active', 'text-movida-teal'); 
                    btn.classList.remove('text-slate-400'); 
                } else { 
                    el.className = `view-hidden absolute inset-0 ${zIndex} overflow-y-auto pb-[120px] pt-[85px] px-2`; 
                    btn.classList.remove('active', 'text-movida-teal'); 
                    btn.classList.add('text-slate-400'); 
                }
                
                if(id === 'map-view') {
                    el.className = (id === tabId) ? 'view-active absolute inset-0 z-10' : 'view-hidden absolute inset-0 z-10';
                }
            });
            
            Geo.tab(tabId);if(tabId === 'map-view') {
                setTimeout(() => { if(map) map.invalidateSize() }, 300);
            } else if (tabId === 'dashboard-view' && globalGenData) {
                dibujarGraficos(globalGenData, globalLabData, globalEdadData);
            }
        }

        async function iniciarAplicacion() {
            if (window.__movidaStartupStarted) return;
            window.__movidaStartupStarted = true;
            actualizarAlturaAplicacion();

            // El splash nunca bloquea la navegación.
            setTimeout(ocultarSplash, 700);

            const iniciarSupabase = (async () => {
                const listo = await esperarHasta(
                    () => Boolean(window.supabase && typeof window.supabase.createClient === 'function'),
                    7000
                );
                if (!listo) {
                    const status = document.getElementById('dashboard-status');
                    if (status) status.textContent = 'No se pudo conectar con la fuente. Recarga la página para reintentar.';
                    mostrarErrorVisible('Supabase no cargó', 'La aplicación abrió, pero no pudo descargar los datos. Revise la conexión, el CDN o la política CSP del alojamiento.');
                    return;
                }
                try {
                    initSupabase();
Geo.init();
                } catch (error) {
                    mostrarErrorVisible('Supabase no pudo iniciarse', error.message || String(error));
                }
            })();

            await esperarHasta(() => Boolean(window.intlTelInput), 7000);
            await cargarCoordenadasPaises();

            try { initCredenciales(); }
            catch (error) { mostrarErrorVisible('El módulo de credenciales no pudo iniciarse', error.message || String(error)); }

            const iniciarLeaflet = (async () => {
                const listo = await esperarHasta(
                    () => Boolean(window.L && typeof window.L.map === 'function' && typeof window.L.markerClusterGroup === 'function'),
                    7000
                );
                if (!listo) {
                    Geo.mapError();
                    return;
                }
                try {
                    initMap();
                    if (globalData.length) aplicarFiltrosGlobales();
                } catch (error) {
Geo.mapError();}
})();

            // No bloquea la interfaz; sólo evita rechazos no controlados.
            Promise.allSettled([iniciarSupabase, iniciarLeaflet]);
        }

        // No se usa window.load: ese evento espera imágenes, fuentes y recursos externos.
        iniciarAplicacion();
        actualizarBloqueAPA();
        document.addEventListener('DOMContentLoaded', () => {
            iniciarAplicacion();
            actualizarBloqueAPA();
        }, { once: true });
