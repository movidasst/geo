        function paisMetrica(item) {
            const iso = String(item.pais_iso2 ?? '').trim().toUpperCase();
            return item._pais_metricas ?? (/^[A-Z]{2}$/.test(iso) ? iso : '');
        }

        function nombrePaisMetrica(iso) {
            return iso ? nombrePais(iso) : 'País sin informar';
        }

        function claveTerritorial(valor) {
            return normalizarTextoMetrica(valor).replace(/\s+/g, ' ');
        }

        function poblarSelectorPaisesMetricas(data) {
            const select = document.getElementById('dashboard-country');
            if (!select) return;
            const paises = new Map();
            data.forEach(item => {
                const iso2 = paisMetrica(item);
                paises.set(iso2, nombrePaisMetrica(iso2));
            });
            const opciones = Array.from(paises.entries()).sort((a, b) => {
                if (a[0] === 'VE') return -1;
                if (b[0] === 'VE') return 1;
                return String(a[1]).localeCompare(String(b[1]), 'es', { sensitivity: 'base' });
            });
            select.innerHTML = '<option value="todos">🌎 Mundo · Toda la red</option>' + opciones.map(([iso2, nombre]) =>
                `<option value="${escapeHTML(iso2)}">${iso2 ? banderaPais(iso2) : "—"} ${escapeHTML(nombre)}</option>`
            ).join('');
            if (!paises.has(dashboardCountry) && dashboardCountry !== 'todos') dashboardCountry = 'todos';
            select.value = dashboardCountry;
        }

        function cambiarPaisMetricas(iso2) {
            dashboardCountry = String(iso2 ?? 'todos').trim().toUpperCase();
            if (dashboardCountry === 'TODOS') dashboardCountry = 'todos';
            procesarDatosParaDashboard(globalData);
            document.getElementById('dashboard-view')?.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function procesarDatosParaDashboard(data) {
            const todosLosRegistros = data;
            const registrosValidos = dashboardCountry === 'todos'
                ? todosLosRegistros
                : todosLosRegistros.filter(item => paisMetrica(item) === dashboardCountry);

            const porMunicipio = new Set();
            const paisesRepresentados = new Set();
            datosGeograficosGlobal = {};

            const genData = { 'Masculino': 0, 'Femenino': 0, 'Sin especificar': 0 };
            const labData = { 'Dependiente': 0, 'Independiente': 0, 'Buscando': 0, 'Sin especificar': 0 };
            const edadData = {
                'Menores de 30': 0,
                '30 a 45 años': 0,
                '46 a 60 años': 0,
                '61 años o más': 0,
                'Sin especificar': 0
            };
            const catalogoEstados = new Map(Object.entries(datosVenezuela).map(([estado, municipios]) =>
                [claveTerritorial(estado), {
                    nombre: estado,
                    municipios: new Map(municipios.map(municipio => [claveTerritorial(municipio), municipio]))
                }]
            ));
            const carreras = Object.create(null);
            let carrerasInformadas = 0;
            const statsAcademico = {
                total: registrosValidos.length,
                doctorado: 0,
                postgrado: 0,
                profesional: 0,
                tsu: 0,
                bachiller: 0,
                otro: 0,
                sinEspecificar: 0
            };

            registrosValidos.forEach(item => {
                const paisIso2 = paisMetrica(item);
                const paisNombre = nombrePaisMetrica(paisIso2);
                if (paisIso2) paisesRepresentados.add(paisIso2);
                const estado = (item.estado || '').toString().trim();
                const municipio = (item.municipio || '').toString().trim();

                if (!datosGeograficosGlobal[paisIso2]) {
                    datosGeograficosGlobal[paisIso2] = { total: 0, nombre: paisNombre, estados: Object.create(null) };
                }
                datosGeograficosGlobal[paisIso2].total++;

                if (paisIso2 === 'VE') {
                    const claveEstado = claveTerritorial(estado);
                    const estadoCatalogo = catalogoEstados.get(claveEstado);
                    const claveMunicipio = claveTerritorial(municipio);
                    if (claveEstado && claveMunicipio) porMunicipio.add(JSON.stringify([claveEstado, claveMunicipio]));
                    const estados = datosGeograficosGlobal.VE.estados;
                    const detalle = estados[claveEstado] ??= {
                        nombre: estadoCatalogo?.nombre || estado || 'Estado sin informar',
                        total: 0,
                        municipios: Object.create(null)
                    };
                    detalle.total++;
                    const municipioCatalogo = estadoCatalogo?.municipios.get(claveMunicipio);
                    const fila = detalle.municipios[claveMunicipio] ??= {
                        nombre: municipioCatalogo || municipio || 'Municipio sin informar',
                        total: 0
                    };
                    fila.total++;
                }

                const genero = normalizarGenero(item.genero || item.Genero || item.GENERO) || 'Sin especificar';
                if (!Object.prototype.hasOwnProperty.call(genData, genero)) genData['Sin especificar']++;
                else genData[genero]++;

                const laboral = normalizarLaboral(item.laboral || item.Laboral || item.LABORAL) || 'Sin especificar';
                if (!Object.prototype.hasOwnProperty.call(labData, laboral)) labData['Sin especificar']++;
                else labData[laboral]++;

                const edad = obtenerEdadValida(item.edad);
                if (edad === null) edadData['Sin especificar']++;
                else if (edad <= 29) edadData['Menores de 30']++;
                else if (edad <= 45) edadData['30 a 45 años']++;
                else if (edad <= 60) edadData['46 a 60 años']++;
                else edadData['61 años o más']++;

                const nivel = normalizarNivelAcademico(item);
                item._nivel_acad = nivel;
                if (nivel === 'Doctorado') statsAcademico.doctorado++;
                else if (nivel === 'Postgrado') statsAcademico.postgrado++;
                else if (nivel === 'Profesional') statsAcademico.profesional++;
                else if (nivel === 'T.S.U.') statsAcademico.tsu++;
                else if (nivel === 'Bachiller') statsAcademico.bachiller++;
                else if (nivel === 'Otro nivel') statsAcademico.otro++;
                else statsAcademico.sinEspecificar++;

                const carrera = String(item.carrera || item.Carrera || '').trim();
                const claveCarrera = claveTerritorial(carrera);
                if (claveCarrera && !['no', 'ninguna', 'ninguno', 'no aplica', 'n/a', 'sin especificar', 'no informado'].includes(claveCarrera)) {
                    const profesion = item._profesion_clean && item.carrera ? item._profesion_clean : toTitleCase(carrera);
                    const fila = carreras[claveTerritorial(profesion)] ??= { nombre: profesion, total: 0 };
                    fila.total++;
                    carrerasInformadas++;
                }
            });

            const esMundo = dashboardCountry === 'todos';
            const esVenezuela = dashboardCountry === 'VE';
            const nombreAmbito = esMundo ? 'Toda la red internacional' : nombrePaisMetrica(dashboardCountry);
            const banderaAmbito = esMundo ? '🌎' : (dashboardCountry ? banderaPais(dashboardCountry) : '');

            document.getElementById('dash-total').innerText = registrosValidos.length;
            document.getElementById('dash-total-label').innerText = esMundo ? 'Total red' : 'Profesionales';
            document.getElementById('dash-territory-label').innerText = esVenezuela ? 'Estados' : 'Países';
            document.getElementById('dash-estados').innerText = esVenezuela
                ? Object.keys(datosGeograficosGlobal.VE?.estados || {}).filter(Boolean).length
                : paisesRepresentados.size;
            document.getElementById('dash-municipios').innerText = porMunicipio.size;

            document.getElementById('dash-territory-card')?.classList.toggle('hidden', !esMundo && !esVenezuela);
            document.getElementById('dash-municipality-card')?.classList.toggle('hidden', !esVenezuela);


            const scope = document.getElementById('dashboard-country-scope');
            if (scope) scope.innerHTML = `${banderaAmbito} Mostrando únicamente las métricas de <strong>${escapeHTML(nombreAmbito)}</strong> · ${registrosValidos.length} profesionales.`;
            document.getElementById('dashboard-geography-title').textContent = esVenezuela ? 'Venezuela por estado y municipio' : 'Red por países';
            document.getElementById('dashboard-career-coverage').textContent =
                `${carrerasInformadas} de ${registrosValidos.length} perfiles informaron una carrera.`;
            const geographyHelp = document.getElementById('dashboard-geography-help');
            if (geographyHelp) geographyHelp.textContent = esVenezuela
                ? 'Distribución territorial de Venezuela. Toca un estado para consultar sus municipios.'
                : 'Abre el mapa filtrado desde el país que quieras explorar.';

            const topCarreras = Object.values(carreras)
                .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es')).slice(0, 5);

            dibujarResumenAcademico(statsAcademico);
            dibujarTopCarreras(topCarreras);
            dibujarListaEstados(datosGeograficosGlobal, 5);

            globalGenData = genData;
            globalLabData = labData;
            globalEdadData = edadData;

            const dashboardVisible = document.getElementById('dashboard-view')?.classList.contains('view-active');
            if (dashboardVisible) {
                dibujarGraficos(globalGenData, globalLabData, globalEdadData);
            }
        }

        function dibujarResumenAcademico(stats) {
            const contenedor = document.getElementById('academic-summary');
            if (!contenedor) return [];

            const total = Number(stats?.total || 0);
            const filas = [
                { key: 'doctorado', label: 'Doctorado', icon: 'fa-microscope', color: '#ffb600' },
                { key: 'postgrado', label: 'Postgrado', icon: 'fa-award', color: '#007b85' },
                { key: 'profesional', label: 'Profesional universitario', icon: 'fa-briefcase', color: '#00205b' },
                { key: 'tsu', label: 'T.S.U.', icon: 'fa-book-open', color: '#70ad47' },
                { key: 'bachiller', label: 'Bachiller / técnico medio', icon: 'fa-school', color: '#7c3aed' },
                { key: 'otro', label: 'Otro nivel informado', icon: 'fa-layer-group', color: '#64748b' },
                { key: 'sinEspecificar', label: 'Sin formación especificada', icon: 'fa-circle-question', color: '#94a3b8' }
            ].map(fila => ({ ...fila, cantidad: Number(stats?.[fila.key] || 0) }))
             .filter(fila => fila.cantidad > 0);

            if (!filas.length || total <= 0) {
                contenedor.innerHTML = '<p class="text-center text-slate-400 text-sm py-6">No hay datos académicos disponibles.</p>';
                return [];
            }

            contenedor.innerHTML = filas.map(fila => {
                const p = porcentaje(fila.cantidad, total, 1);
                return `
                    <div>
                        <div class="flex items-center justify-between gap-3 text-xs mb-1.5 font-bold">
                            <span class="flex items-center gap-2 min-w-0 text-slate-700">
                                <i class="fa-solid ${fila.icon} w-4 text-center shrink-0" style="color:${fila.color}"></i>
                                <span class="truncate">${fila.label}</span>
                            </span>
                            <span class="text-slate-600 shrink-0">${fila.cantidad} · ${p.toFixed(1)}%</span>
                        </div>
                        <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                            <div class="h-2.5 rounded-full transition-all duration-700" style="width:${Math.max(p, 1)}%;background:${fila.color}"></div>
                        </div>
                    </div>`;
            }).join('');
            return filas;
        }

        function dibujarTopCarreras(sorted) {
            const listDiv = document.getElementById('professions-list'); listDiv.innerHTML = '';
            if(sorted.length === 0) return listDiv.innerHTML = '<p class="text-sm text-slate-400 text-center">No hay datos suficientes.</p>';
            sorted.forEach((carrera, index) => {
                let color = index === 0 ? 'text-movida-yellow' : (index === 1 ? 'text-slate-400' : (index === 2 ? 'text-amber-700' : 'text-movida-teal/50'));
                listDiv.innerHTML += `
                    <div class="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div class="flex items-center gap-3 overflow-hidden">
                            <span class="font-black ${color} w-4 text-center">${index + 1}</span>
                            <span class="font-semibold text-slate-700 text-xs truncate">${escapeHTML(carrera.nombre)}</span>
                        </div>
                        <span class="text-xs font-bold bg-white text-movida-navy border border-slate-200 px-2 py-1 rounded-md">${carrera.total}</span>
                    </div>`;
            });
        }

        function abrirMapaDesdeMetricas({ pais, estado, municipio }) {
            const seleccionar = (id, nombre) => {
                const selector = document.getElementById(id);
                const clave = claveTerritorial(nombre);
                const opcion = Array.from(selector.options).find(item => claveTerritorial(item.value) === clave);
                if (!opcion) selector.add(new Option(nombre, nombre));
                selector.value = opcion?.value ?? nombre;
            };
            restablecerFiltrosAvanzados();
            seleccionar('filtro-pais', pais);
            actualizarVisibilidadFiltrosTerritoriales();
            if (estado) {
                seleccionar('filtro-estado', estado);
                actualizarMunicipios();
                if (municipio) seleccionar('filtro-municipio', municipio);
            }
            if (stateFiltros.modoHeatmap) toggleHeatmap({ aplicar: false });
            cerrarTodosLosPaneles();
            window.switchTab('map-view');
            aplicarFiltrosGlobales({ ajustarResultados: true });
        }

        function dibujarListaEstados(datosGeog, limit = null) {
            const listDiv = document.getElementById('states-list'); listDiv.innerHTML = '';
            const btnShowMore = document.getElementById('btn-show-more-states');
            btnShowMore.classList.add('hidden');
            const sortedCountries = Object.keys(datosGeog).sort((a,b) => datosGeog[b].total - datosGeog[a].total);
            if(sortedCountries.length === 0) return listDiv.innerHTML = '<p class="text-sm text-slate-400 text-center">Aún no hay distribución geográfica disponible.</p>';
            const countriesToShow = limit ? sortedCountries.slice(0, limit) : sortedCountries;
            const maxCount = datosGeog[sortedCountries[0]].total;
            const botonMapa = (filtros, nombre) =>
                `<button type="button" class="rounded-lg border border-movida-teal px-3 py-2 text-xs font-bold text-movida-teal hover:bg-movida-teal/10"
                    data-territorio="${escapeHTML(JSON.stringify(filtros))}" onclick="abrirMapaDesdeMetricas(JSON.parse(this.dataset.territorio))"
                    aria-label="Ver profesionales en el mapa de ${escapeHTML(nombre)}">Ver en mapa</button>`;
            countriesToShow.forEach(iso2 => {
                const country = datosGeog[iso2];
                const estados = Object.entries(country.estados).sort(([, a], [, b]) => b.total - a.total);
                const heading = `<span class="font-bold text-slate-700">${iso2 ? banderaPais(iso2) : ''} ${escapeHTML(country.nombre)} · ${country.total}</span>`;
                const bar = `<div aria-hidden="true" class="mt-2 w-full bg-slate-100 rounded-full h-1.5"><div class="bg-movida-teal h-1.5 rounded-full" style="width:${country.total / maxCount * 100}%"></div></div>`;
                const detail = estados.map(([claveEstado, estado]) => {
                    const filtros = { pais: iso2, estado: estado.nombre };
                    const municipios = Object.entries(estado.municipios).sort(([, a], [, b]) => b.total - a.total);
                    return `<details class="rounded-xl bg-slate-50 border p-3"><summary class="cursor-pointer text-sm font-bold">${escapeHTML(estado.nombre)} · ${estado.total}</summary>
                        ${claveEstado ? `<div class="mt-2">${botonMapa(filtros, estado.nombre)}</div>` : ''}
                        <ul class="mt-2">${municipios.map(([claveMunicipio, municipio]) => `<li class="flex flex-wrap items-center justify-between gap-2 py-1 text-sm">
                            <span>${escapeHTML(municipio.nombre)} · <strong>${municipio.total}</strong></span>
                            ${claveEstado && claveMunicipio ? botonMapa({ ...filtros, municipio: municipio.nombre }, `${municipio.nombre}, ${estado.nombre}`) : ''}
                        </li>`).join('')}</ul></details>`;
                }).join('');
                listDiv.insertAdjacentHTML('beforeend', `<div class="rounded-xl border p-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">${heading}${iso2 ? botonMapa({ pais: iso2 }, country.nombre) : ''}</div>
                    ${bar}
                    ${estados.length ? `<details ${dashboardCountry === 'VE' ? 'open' : ''} class="mt-3">
                        <summary class="cursor-pointer text-sm font-bold text-movida-navy">Estados y municipios</summary>
                        <div class="mt-2 space-y-2">${detail}</div></details>` : ''}
                </div>`);
            });
            if (limit && sortedCountries.length > limit) { btnShowMore.classList.remove('hidden'); btnShowMore.innerText = `Ver los ${sortedCountries.length - limit} países restantes`; } else { btnShowMore.classList.add('hidden'); }
        }

        function mostrarTodosLosEstados() { dibujarListaEstados(datosGeograficosGlobal, null); }

        function dibujarGraficos(genData, labData, edadData) {
            const chartDisponible = Boolean(window.Chart);
            if (chartDisponible) {
                if (window.ChartDataLabels && !Chart.registry?.plugins?.get('datalabels')) {
                    Chart.register(window.ChartDataLabels);
                }
                Chart.defaults.font.family = "'Outfit', sans-serif";
                Chart.defaults.color = '#475569';
            }

            const numeroSeguro = valor => {
                const n = Number(valor);
                return Number.isFinite(n) && n > 0 ? n : 0;
            };

            const construirSerie = (fuente, orden) => {
                const objeto = fuente && typeof fuente === 'object' ? fuente : {};
                const filas = orden
                    .map(item => ({ ...item, value: numeroSeguro(objeto[item.key]) }))
                    .filter(item => item.value > 0);
                return {
                    rows: filas,
                    labels: filas.map(item => item.chartLabel || item.label),
                    values: filas.map(item => item.value),
                    colors: filas.map(item => item.color)
                };
            };

            const renderResumen = (id, rows, total) => {
                const contenedor = document.getElementById(id);
                if (!contenedor) return;
                if (!rows.length || total <= 0) {
                    contenedor.innerHTML = '<p class="text-center text-slate-400 text-xs py-2">Sin datos disponibles.</p>';
                    return;
                }
                contenedor.innerHTML = rows.map(row => `
                    <div class="flex items-start justify-between gap-3 text-xs">
                        <span class="flex items-start gap-2 min-w-0 text-slate-600 font-semibold">
                            <span class="w-2.5 h-2.5 rounded-full mt-0.5 shrink-0" style="background:${row.color}"></span>
                            <span class="leading-tight">${row.legendLabel || row.label}</span>
                        </span>
                        <span class="text-movida-navy font-black shrink-0">${row.value} · ${porcentaje(row.value, total, 1).toFixed(1)}%</span>
                    </div>`).join('');
            };

            const opcionesBarras = (serie, total) => ({
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 450 },
                interaction: { mode: 'nearest', axis: 'y', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        enabled: true,
                        displayColors: false,
                        callbacks: {
                            title: items => {
                                const label = items?.[0]?.label;
                                return Array.isArray(label) ? label.join(' — ') : (label || '');
                            },
                            label: context => `${numeroSeguro(context.raw)} personas · ${porcentaje(numeroSeguro(context.raw), total, 1).toFixed(1)}%`
                        }
                    },
                    datalabels: { display: false }
                },
                scales: {
                    x: {
                        display: false,
                        beginAtZero: true,
                        suggestedMax: Math.max(...serie.values, 1) * 1.08
                    },
                    y: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: {
                            autoSkip: false,
                            color: '#334155',
                            padding: 8,
                            font: { size: 10, weight: '700', lineHeight: 1.15 }
                        }
                    }
                },
                layout: { padding: { left: 0, right: 8, top: 4, bottom: 4 } }
            });

            const edadSerie = construirSerie(edadData, [
                {
                    key: 'Menores de 30',
                    label: 'Menores de 30',
                    color: '#70ad47'
                },
                {
                    key: '30 a 45 años',
                    label: '30 a 45 años',
                    color: '#007b85'
                },
                {
                    key: '46 a 60 años',
                    label: '46 a 60 años',
                    color: '#00205b'
                },
                {
                    key: '61 años o más',
                    label: '61 años o más',
                    color: '#ffb600'
                },
                {
                    key: 'Sin especificar',
                    label: 'Sin edad informada',
                    legendLabel: '<strong>Sin edad informada</strong>',
                    chartLabel: ['Sin edad', 'informada'],
                    color: '#94a3b8'
                }
            ]);
            const totalEdad = edadSerie.values.reduce((sum, value) => sum + value, 0);

            if (chartInstances.edad) chartInstances.edad.destroy();
            const canvasEdad = document.getElementById('chartEdad');
            if (canvasEdad) canvasEdad.parentElement.hidden = !chartDisponible;
            if (chartDisponible && canvasEdad && edadSerie.rows.length) {
                chartInstances.edad = new Chart(canvasEdad.getContext('2d'), {
                    type: 'bar',
                    data: {
                        labels: edadSerie.labels,
                        datasets: [{
                            data: edadSerie.values,
                            backgroundColor: edadSerie.colors,
                            borderRadius: 7,
                            borderSkipped: false,
                            maxBarThickness: 30
                        }]
                    },
                    options: opcionesBarras(edadSerie, totalEdad)
                });
            }
            renderResumen('age-summary', edadSerie.rows, totalEdad);

            const laboralSerie = construirSerie(labData, [
                { key: 'Dependiente', label: 'Dependiente', color: '#00205b' },
                { key: 'Independiente', label: 'Independiente', color: '#007b85' },
                { key: 'Buscando', label: 'Buscando oportunidades', chartLabel: ['Buscando', 'oportunidades'], color: '#ffb600' },
                { key: 'Sin especificar', label: 'Sin especificar', color: '#94a3b8' }
            ]);
            const totalLaboral = laboralSerie.values.reduce((sum, value) => sum + value, 0);

            if (chartInstances.lab) chartInstances.lab.destroy();
            const canvasLaboral = document.getElementById('chartLaboral');
            if (canvasLaboral) canvasLaboral.parentElement.hidden = !chartDisponible;
            if (chartDisponible && canvasLaboral && laboralSerie.rows.length) {
                chartInstances.lab = new Chart(canvasLaboral.getContext('2d'), {
                    type: 'bar',
                    data: {
                        labels: laboralSerie.labels,
                        datasets: [{
                            data: laboralSerie.values,
                            backgroundColor: laboralSerie.colors,
                            borderRadius: 7,
                            borderSkipped: false,
                            maxBarThickness: 30
                        }]
                    },
                    options: opcionesBarras(laboralSerie, totalLaboral)
                });
            }
            renderResumen('labor-summary', laboralSerie.rows, totalLaboral);

            const generoSerie = construirSerie(genData, [
                { key: 'Femenino', label: 'Femenino', color: '#70ad47' },
                { key: 'Masculino', label: 'Masculino', color: '#00205b' },
                { key: 'Sin especificar', label: 'Sin especificar', color: '#94a3b8' }
            ]);
            const totalGenero = generoSerie.values.reduce((sum, value) => sum + value, 0);

            if (chartInstances.gen) chartInstances.gen.destroy();
            const canvasGenero = document.getElementById('chartGenero');
            if (canvasGenero) canvasGenero.parentElement.hidden = !chartDisponible;
            if (chartDisponible && canvasGenero && generoSerie.rows.length) {
                chartInstances.gen = new Chart(canvasGenero.getContext('2d'), {
                    type: 'doughnut',
                    data: {
                        labels: generoSerie.rows.map(row => row.label),
                        datasets: [{
                            data: generoSerie.values,
                            backgroundColor: generoSerie.colors,
                            borderWidth: 3,
                            borderColor: '#ffffff',
                            hoverOffset: 5
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: '58%',
                        animation: { duration: 450 },
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                enabled: true,
                                displayColors: true,
                                callbacks: {
                                    label: context => {
                                        const etiqueta = context.label || 'Sin especificar';
                                        const valor = numeroSeguro(context.raw);
                                        return `${etiqueta}: ${valor} personas · ${porcentaje(valor, totalGenero, 1).toFixed(1)}%`;
                                    }
                                }
                            },
                            datalabels: {
                                display: context => numeroSeguro(context.dataset.data[context.dataIndex]) > 0,
                                color: '#ffffff',
                                textStrokeColor: 'rgba(0, 32, 91, 0.88)',
                                textStrokeWidth: 3,
                                font: { weight: '900', size: 12 },
                                formatter: value => `${porcentaje(numeroSeguro(value), totalGenero, 1).toFixed(1)}%`
                            }
                        }
                    }
                });
            }
            renderResumen('gender-legend', generoSerie.rows, totalGenero);

            return true;
        }

