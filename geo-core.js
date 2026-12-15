        // MOTOR SUPABASE JS V2 — versión reparada
        const SUPABASE_URL = 'https://lfdmbkzghnwvsapxypvt.supabase.co';
        const SUPABASE_KEY = 'sb_publishable_bRnkA6PA8-v073nrw9zxiQ_8rVGiOn1';

        /*
         * La fotografía se guarda en Google Drive.
         * La Edge Function verifica al integrante y actualiza foto_url en Supabase.
         */
        const PHOTO_API_URL = SUPABASE_URL + '/functions/v1/drive-profile-photo-api';

        /*
         * Sustituir después de implementar el Apps Script
         * exclusivo de recuperación de acceso.
         */
        const RECOVERY_API_URL = SUPABASE_URL + '/functions/v1/gmail-recovery-api';
        let supabaseClient = null;

        let map; let markersCluster; let countryLayer; let heatmapLayer = null;
        let firmaRenderMapa = null;
        let editorTelefonoIntl = null;
        // Coordenadas integradas: el mapa no depende de un servicio externo para ubicar países.
        const COORDENADAS_PAISES_BASE = {"AD":{"lat":42.5422,"lng":1.5969},"AE":{"lat":24.3588,"lng":53.9825},"AF":{"lat":33.9305,"lng":67.6789},"AG":{"lat":17.3632,"lng":-61.7894},"AI":{"lat":18.2251,"lng":-63.0722},"AL":{"lat":41.157,"lng":20.1812},"AM":{"lat":40.0662,"lng":45.1111},"AO":{"lat":-11.2095,"lng":17.8806},"AQ":{"lat":-75.2577,"lng":0.0},"AR":{"lat":-38.4213,"lng":-63.5874},"AS":{"lat":-12.7161,"lng":-170.254},"AT":{"lat":47.697,"lng":13.3465},"AU":{"lat":-26.8534,"lng":133.275},"AW":{"lat":12.5177,"lng":-69.9651},"AZ":{"lat":40.1474,"lng":47.5721},"BA":{"lat":43.8927,"lng":17.6705},"BB":{"lat":13.1836,"lng":-59.5346},"BD":{"lat":23.6876,"lng":90.351},"BE":{"lat":50.4995,"lng":4.4754},"BF":{"lat":12.2419,"lng":-1.5568},"BG":{"lat":42.7298,"lng":25.4917},"BH":{"lat":26.0397,"lng":50.5593},"BI":{"lat":-3.3879,"lng":29.9204},"BJ":{"lat":9.322,"lng":2.3131},"BM":{"lat":32.3202,"lng":-64.774},"BN":{"lat":4.5251,"lng":114.715},"BO":{"lat":-16.2883,"lng":-63.5495},"BR":{"lat":-14.2429,"lng":-53.1893},"BS":{"lat":24.886,"lng":-76.7099},"BT":{"lat":27.5157,"lng":90.4425},"BV":{"lat":-54.4314,"lng":3.4117},"BW":{"lat":-22.344,"lng":24.6802},"BY":{"lat":53.7111,"lng":27.9738},"BZ":{"lat":17.1929,"lng":-88.5009},"CA":{"lat":62.3933,"lng":-96.8182},"CD":{"lat":-2.9,"lng":23.7},"CF":{"lat":6.6141,"lng":20.9417},"CH":{"lat":46.8155,"lng":8.2245},"CI":{"lat":7.5468,"lng":-5.5471},"CK":{"lat":-15.9836,"lng":-159.203},"CL":{"lat":-36.7166,"lng":-73.6017},"CM":{"lat":7.3653,"lng":12.3434},"CN":{"lat":34.6681,"lng":104.1659},"CO":{"lat":4.5773,"lng":-74.2989},"CR":{"lat":9.6249,"lng":-84.2533},"CU":{"lat":21.527,"lng":-79.5446},"CV":{"lat":16.0026,"lng":-24.014},"CX":{"lat":-10.4915,"lng":105.623},"CY":{"lat":35.1674,"lng":33.4355},"CZ":{"lat":49.8009,"lng":15.4781},"DE":{"lat":51.1657,"lng":10.4528},"DJ":{"lat":11.8084,"lng":42.5953},"DK":{"lat":56.1554,"lng":11.6172},"DM":{"lat":15.4168,"lng":-61.3641},"DO":{"lat":18.7366,"lng":-70.1617},"DZ":{"lat":28.0268,"lng":1.6528},"EC":{"lat":-1.7799,"lng":-78.1316},"EE":{"lat":58.5962,"lng":25.0238},"EG":{"lat":26.6964,"lng":30.7982},"EH":{"lat":24.2219,"lng":-12.8867},"ER":{"lat":15.1814,"lng":39.7867},"ES":{"lat":39.8958,"lng":-2.4869},"ET":{"lat":9.1481,"lng":40.493},"FI":{"lat":64.9524,"lng":26.0689},"FK":{"lat":-51.8006,"lng":-59.5288},"FM":{"lat":6.9,"lng":158.2},"FO":{"lat":61.8978,"lng":-6.9288},"FR":{"lat":46.2322,"lng":2.2097},"GA":{"lat":-0.8281,"lng":11.5989},"GB":{"lat":54.6332,"lng":-3.4323},"GD":{"lat":12.1526,"lng":-61.6895},"GE":{"lat":42.3199,"lng":43.368},"GF":{"lat":3.9518,"lng":-53.0782},"GH":{"lat":7.955,"lng":-1.0318},"GI":{"lat":36.1322,"lng":-5.3523},"GL":{"lat":71.7024,"lng":-42.1771},"GM":{"lat":13.4454,"lng":-15.3115},"GN":{"lat":9.9349,"lng":-11.2838},"GP":{"lat":16.1922,"lng":-61.2724},"GQ":{"lat":1.6339,"lng":10.3413},"GR":{"lat":38.2753,"lng":23.8103},"GS":{"lat":-56.7249,"lng":-32.1253},"GT":{"lat":15.7763,"lng":-90.2297},"GU":{"lat":13.4441,"lng":144.7875},"GW":{"lat":11.8026,"lng":-15.177},"GY":{"lat":4.8663,"lng":-58.9325},"HK":{"lat":22.3565,"lng":114.1365},"HM":{"lat":-53.0507,"lng":73.2278},"HN":{"lat":14.7463,"lng":-86.2531},"HR":{"lat":44.4873,"lng":16.4603},"HT":{"lat":19.0544,"lng":-73.046},"HU":{"lat":47.1647,"lng":19.5089},"ID":{"lat":-2.5187,"lng":118.0156},"IE":{"lat":53.4198,"lng":-8.2405},"IL":{"lat":31.4184,"lng":35.0735},"IN":{"lat":21.1257,"lng":82.795},"IO":{"lat":-6.3532,"lng":71.8766},"IQ":{"lat":33.2237,"lng":43.6859},"IR":{"lat":32.4207,"lng":53.6824},"IS":{"lat":64.9639,"lng":-19.0211},"IT":{"lat":41.874,"lng":12.5641},"JM":{"lat":18.1153,"lng":-77.2734},"JO":{"lat":31.2768,"lng":37.1306},"JP":{"lat":34.8863,"lng":134.38},"KE":{"lat":0.1709,"lng":37.904},"KG":{"lat":41.2055,"lng":74.7799},"KH":{"lat":12.5478,"lng":104.984},"KI":{"lat":1.87,"lng":-157.36},"KM":{"lat":-11.8751,"lng":43.877},"KN":{"lat":17.2577,"lng":-62.7065},"KP":{"lat":40.3397,"lng":127.4955},"KR":{"lat":35.9017,"lng":127.736},"KW":{"lat":29.3102,"lng":47.4935},"KY":{"lat":19.5124,"lng":-80.58},"KZ":{"lat":48.0,"lng":68.0},"LA":{"lat":18.2052,"lng":103.895},"LB":{"lat":33.8727,"lng":35.8768},"LC":{"lat":13.904,"lng":-60.9742},"LI":{"lat":47.1595,"lng":9.5537},"LK":{"lat":7.9,"lng":80.7},"LR":{"lat":6.4524,"lng":-9.4286},"LS":{"lat":-29.6206,"lng":28.2475},"LT":{"lat":55.1741,"lng":23.9067},"LU":{"lat":49.8157,"lng":6.1315},"LV":{"lat":56.8756,"lng":24.6077},"MA":{"lat":31.7923,"lng":-7.0802},"MC":{"lat":43.7383,"lng":7.4245},"MD":{"lat":46.9796,"lng":28.3772},"MG":{"lat":-18.7772,"lng":46.8543},"MH":{"lat":10.1038,"lng":168.7285},"MK":{"lat":41.611,"lng":21.7514},"ML":{"lat":17.5798,"lng":-3.9988},"MN":{"lat":46.861,"lng":103.8368},"MO":{"lat":22.2013,"lng":113.5475},"MP":{"lat":17.3318,"lng":145.4755},"MQ":{"lat":14.6356,"lng":-61.0228},"MR":{"lat":21.0068,"lng":-10.9471},"MS":{"lat":16.7495,"lng":-62.1928},"MT":{"lat":35.9442,"lng":14.38},"MU":{"lat":-15.4225,"lng":60.0065},"MV":{"lat":3.1994,"lng":73.1653},"MW":{"lat":-13.2463,"lng":34.2954},"MX":{"lat":23.6248,"lng":-102.5787},"MY":{"lat":4.1093,"lng":109.4557},"MZ":{"lat":-18.6703,"lng":35.5302},"NA":{"lat":-22.9657,"lng":18.4861},"NC":{"lat":-21.1239,"lng":165.847},"NE":{"lat":17.611,"lng":8.0809},"NF":{"lat":-29.0292,"lng":167.9565},"NG":{"lat":9.0846,"lng":8.6743},"NI":{"lat":12.8667,"lng":-85.2143},"NL":{"lat":52.133,"lng":5.2953},"NO":{"lat":64.583,"lng":17.8641},"NP":{"lat":28.395,"lng":84.1278},"NR":{"lat":-0.5283,"lng":166.922},"NU":{"lat":-19.0517,"lng":-169.863},"NZ":{"lat":-41.0,"lng":174.0},"OM":{"lat":21.5169,"lng":55.8593},"PA":{"lat":8.4177,"lng":-80.1128},"PE":{"lat":-9.1813,"lng":-75.0024},"PF":{"lat":-17.7786,"lng":-143.9035},"PG":{"lat":-6.4883,"lng":148.403},"PH":{"lat":12.882,"lng":121.767},"PK":{"lat":30.4419,"lng":69.3598},"PL":{"lat":51.9228,"lng":19.1368},"PM":{"lat":46.9661,"lng":-56.3368},"PR":{"lat":18.2233,"lng":-66.5927},"PS":{"lat":31.8815,"lng":34.895},"PT":{"lat":39.5578,"lng":-7.8448},"PW":{"lat":5.6366,"lng":132.9205},"PY":{"lat":-23.4513,"lng":-58.4532},"QA":{"lat":25.3188,"lng":51.1969},"RE":{"lat":-21.126,"lng":55.5252},"RO":{"lat":45.9471,"lng":24.9806},"RW":{"lat":-1.9471,"lng":29.8764},"SA":{"lat":23.8863,"lng":45.0812},"SB":{"lat":-9.2201,"lng":161.245},"SC":{"lat":-7.0188,"lng":51.2512},"SD":{"lat":15.4585,"lng":30.2176},"SE":{"lat":62.1998,"lng":17.6375},"SG":{"lat":1.3649,"lng":103.8225},"SH":{"lat":-11.9537,"lng":-10.03},"SI":{"lat":46.1492,"lng":14.993},"SJ":{"lat":79.9912,"lng":25.4933},"SK":{"lat":48.6656,"lng":19.709},"SL":{"lat":8.4648,"lng":-11.7959},"SM":{"lat":43.9429,"lng":12.46},"SN":{"lat":14.4994,"lng":-14.4456},"SO":{"lat":5.1522,"lng":46.1996},"SR":{"lat":3.9179,"lng":-56.032},"SS":{"lat":7.3,"lng":30.0},"ST":{"lat":0.863,"lng":6.9683},"SV":{"lat":13.7969,"lng":-88.9104},"SY":{"lat":34.8149,"lng":39.0561},"SZ":{"lat":-26.5183,"lng":31.4657},"TC":{"lat":21.6923,"lng":-71.8038},"TD":{"lat":15.4457,"lng":18.7381},"TF":{"lat":-43.763,"lng":63.8845},"TG":{"lat":8.6217,"lng":0.8297},"TH":{"lat":13.0366,"lng":101.4923},"TJ":{"lat":38.8582,"lng":71.2622},"TK":{"lat":-8.9674,"lng":-171.8555},"TM":{"lat":38.9684,"lng":59.5628},"TN":{"lat":33.8922,"lng":9.5616},"TO":{"lat":-18.5091,"lng":-174.795},"TP":{"lat":-8.7997,"lng":125.6775},"TR":{"lat":38.9615,"lng":35.2518},"TT":{"lat":10.6872,"lng":-61.2208},"TV":{"lat":-8.2216,"lng":177.964},"TZ":{"lat":-6.3682,"lng":34.8852},"UA":{"lat":48.3799,"lng":31.1682},"UG":{"lat":1.3652,"lng":32.3047},"US":{"lat":36.9664,"lng":-95.8439},"UY":{"lat":-32.5315,"lng":-55.7583},"UZ":{"lat":41.3797,"lng":64.5644},"VC":{"lat":12.9809,"lng":-61.2874},"VE":{"lat":6.4141,"lng":-66.579},"VG":{"lat":18.42,"lng":-64.64},"VI":{"lat":18.34,"lng":-64.9},"VN":{"lat":15.9742,"lng":105.8065},"VU":{"lat":-16.6611,"lng":168.215},"WF":{"lat":-13.7657,"lng":-177.1735},"WS":{"lat":-13.7366,"lng":-172.1075},"YE":{"lat":15.5556,"lng":48.5315},"YT":{"lat":-12.8245,"lng":45.1654},"ZA":{"lat":-28.4832,"lng":24.677},"ZM":{"lat":-13.1519,"lng":27.8526},"ZW":{"lat":-19.0132,"lng":29.1467}};
        let coordenadasPaises = { ...COORDENADAS_PAISES_BASE };
        let chartInstances = { lab: null, gen: null, edad: null };
        let globalData = []; 
        let datosGeograficosGlobal = {};
        let mapaEncuadradoInicial = false;
        let filtroDirectorioActivo = 'servicios';
        let stateFiltros = { servicio: 'todos', pais: 'todos', continente: 'todos', academico: 'todos', estado: 'todos', municipio: 'todos', laboral: 'todos', genero: 'todos', nombreBusqueda: '', modoHeatmap: false };

        const REGIONES_ISO = {
            sudamerica: new Set(['AR','BO','BR','CL','CO','EC','FK','GF','GY','PE','PY','SR','UY','VE']),
            'centro-caribe': new Set(['AG','AI','AW','BB','BZ','BS','CR','CU','CW','DM','DO','GD','GP','GT','HN','HT','JM','KN','KY','LC','MQ','MS','NI','PA','PR','SV','TC','TT','VC','VG','VI']),
            norteamerica: new Set(['BM','CA','GL','MX','PM','US']),
            europa: new Set(['AD','AL','AT','AX','BA','BE','BG','BY','CH','CY','CZ','DE','DK','EE','ES','FI','FO','FR','GB','GG','GI','GR','HR','HU','IE','IM','IS','IT','JE','LI','LT','LU','LV','MC','MD','ME','MK','MT','NL','NO','PL','PT','RO','RS','RU','SE','SI','SJ','SK','SM','TR','UA','VA','XK'])
        };

        function nombrePais(iso2) {
            try { return new Intl.DisplayNames(['es'], { type: 'region' }).of(String(iso2 || 'VE').toUpperCase()); }
            catch (_) { return String(iso2 || 'VE').toUpperCase(); }
        }

        function banderaPais(iso2) {
            return String(iso2 || 'VE').toUpperCase().replace(/./g, l => String.fromCodePoint(127397 + l.charCodeAt()));
        }

        function ubicacionIntegrante(item, incluirBandera = false) {
            const iso2 = String(item?.pais_iso2 || 'VE').toUpperCase();
            const pais = item?.pais_nombre || nombrePais(iso2);
            const partes = iso2 === 'VE' ? [item?.municipio, item?.estado, pais] : [pais];
            return `${incluirBandera ? `${banderaPais(iso2)} ` : ''}${partes.filter(Boolean).join(', ')}`;
        }

        function perteneceARegion(iso2, region) {
            if (!region || region === 'todos') return true;
            const codigo = String(iso2 || '').toUpperCase();
            if (region === 'otros') {
                return !REGIONES_ISO.sudamerica.has(codigo) &&
                    !REGIONES_ISO['centro-caribe'].has(codigo) &&
                    !REGIONES_ISO.norteamerica.has(codigo) &&
                    !REGIONES_ISO.europa.has(codigo);
            }
            return Boolean(REGIONES_ISO[region]?.has(codigo));
        }

        function setFiltroContinente(region, boton) {
            stateFiltros.continente = region || 'todos';
            const paisSelect = document.getElementById('filtro-pais');
            if (paisSelect) paisSelect.value = 'todos';
            document.querySelectorAll('.map-region-chip').forEach(chip => chip.classList.toggle('active', chip === boton));
            mapaEncuadradoInicial = true;
            aplicarFiltrosGlobales({ ajustarResultados: true });
        }

        function toggleMapLegend() {
            const panel = document.getElementById('map-legend-panel');
            const boton = document.getElementById('btn-map-legend');
            const mostrar = panel?.classList.contains('hidden');
            panel?.classList.toggle('hidden', !mostrar);
            boton?.setAttribute('aria-expanded', String(Boolean(mostrar)));
        }

        function actualizarVisibilidadFiltrosTerritoriales() {
            const pais = document.getElementById('filtro-pais')?.value || 'todos';
            if (pais !== 'todos') {
                stateFiltros.continente = 'todos';
                document.querySelectorAll('.map-region-chip').forEach(chip => chip.classList.toggle('active', chip.dataset.region === 'todos'));
            }
            document.getElementById('filtros-venezuela')?.classList.toggle('hidden', !['todos', 'VE'].includes(pais));
            if (pais !== 'VE') {
                const estado = document.getElementById('filtro-estado');
                const municipio = document.getElementById('filtro-municipio');
                if (estado) estado.value = 'todos';
                if (municipio) { municipio.value = 'todos'; municipio.disabled = true; }
            }
        }

        function poblarSelectorPaises(select, incluirTodos = false) {
            if (!select || !window.intlTelInput) return;
            const actual = select.value;
            select.innerHTML = incluirTodos ? '<option value="todos">Todos los países</option>' : '<option value="">Selecciona un país</option>';
            window.intlTelInput.getCountryData().slice().sort((a,b) => nombrePais(a.iso2).localeCompare(nombrePais(b.iso2), 'es')).forEach(p => {
                const option = document.createElement('option');
                option.value = p.iso2.toUpperCase();
                option.textContent = `${banderaPais(p.iso2)} ${nombrePais(p.iso2)}`;
                select.appendChild(option);
            });
            if (actual && Array.from(select.options).some(o => o.value === actual)) select.value = actual;
        }

        async function cargarCoordenadasPaises() {
            // Se conserva como función asíncrona por compatibilidad con el arranque existente.
            // El catálogo local evita que una caída de terceros agrupe la red en el Atlántico.
            coordenadasPaises = { ...COORDENADAS_PAISES_BASE };
        }

        function desplazamientoEstableIntegrante(item, amplitud = 0.16) {
            const semilla = String(item?.profile_slug || item?.public_id || item?.id || item?.codigo_integrante || item?.documento || 'movida');
            let hash = 2166136261;
            for (let i = 0; i < semilla.length; i++) {
                hash ^= semilla.charCodeAt(i);
                hash = Math.imul(hash, 16777619);
            }
            const angulo = ((hash >>> 0) % 3600) * Math.PI / 1800;
            const radio = (0.3 + (((hash >>> 12) & 1023) / 1023) * 0.7) * amplitud;
            return { lat: Math.sin(angulo) * radio, lng: Math.cos(angulo) * radio };
        }

        function coordenadasIntegrante(item) {
            const iso2 = String(item?.pais_iso2 || 'VE').trim().toUpperCase();
            if (iso2 === 'VE') {
                const estado = String(item?.estado || '').trim();
                const municipio = String(item?.municipio || '').trim();
                return geodata.municipios[`${estado}_${municipio}`] || geodata.estados[estado] || coordenadasPaises.VE;
            }
            return coordenadasPaises[iso2] || null;
        }
        
        // Variables para renderizado diferido (Lazy Loading) de Gráficos
        let consultaMetricas = null;
        let solicitudDirectorio = 0;
        let globalGenData = null;
        let globalLabData = null;
        let globalEdadData = null;
        let dashboardCountry = 'todos';


        // =========================================================
        // CATÁLOGO ESTADO -> MUNICIPIOS
        // Reutilizado del formulario oficial de Registro Movida SST.
        // Se usa en "Actualizar mis datos" para impedir escritura libre.
        // =========================================================
        const datosVenezuela = {
            "Amazonas": [
                        "Alto Orinoco",
                        "Atabapo",
                        "Atures",
                        "Autana",
                        "Manapiare",
                        "Maroa",
                        "Río Negro"
            ],
            "Anzoátegui": [
                        "Anaco",
                        "Aragua",
                        "Bolívar",
                        "Bruzual",
                        "Cajigal",
                        "Carvajal",
                        "Diego Bautista Urbaneja",
                        "Freites",
                        "Guanipa",
                        "Guanta",
                        "Independencia",
                        "Libertad",
                        "Miranda",
                        "Monagas",
                        "Peñalver",
                        "Píritu",
                        "San Juan de Capistrano",
                        "Santa Ana",
                        "Simón Rodríguez",
                        "Sir Arthur McGregor",
                        "Sotillo"
            ],
            "Apure": [
                        "Achaguas",
                        "Biruaca",
                        "Muñoz",
                        "Páez",
                        "Pedro Camejo",
                        "Rómulo Gallegos",
                        "San Fernando"
            ],
            "Aragua": [
                        "Bolívar",
                        "Camatagua",
                        "Francisco Linares Alcántara",
                        "Girardot",
                        "José Ángel Lamas",
                        "José Félix Ribas",
                        "José Rafael Revenga",
                        "Libertador",
                        "Mario Briceño Iragorry",
                        "Ocumare de la Costa de Oro",
                        "San Casimiro",
                        "San Sebastián",
                        "Santiago Mariño",
                        "Santos Michelena",
                        "Sucre",
                        "Tovar",
                        "Urdaneta",
                        "Zamora"
            ],
            "Barinas": [
                        "Alberto Arvelo Torrealba",
                        "Andrés Eloy Blanco",
                        "Antonio José de Sucre",
                        "Arismendi",
                        "Barinas",
                        "Bolívar",
                        "Cruz Paredes",
                        "Ezequiel Zamora",
                        "Obispos",
                        "Pedraza",
                        "Rojas",
                        "Sosa"
            ],
            "Bolívar": [
                        "Caroní",
                        "Cedeño",
                        "El Callao",
                        "Gran Sabana",
                        "Heres",
                        "Padre Pedro Chien",
                        "Piar",
                        "Raúl Leoni",
                        "Roscio",
                        "Sifontes",
                        "Sucre"
            ],
            "Carabobo": [
                        "Bejuma",
                        "Carlos Arvelo",
                        "Diego Ibarra",
                        "Guacara",
                        "Juan José Mora",
                        "Libertador",
                        "Los Guayos",
                        "Miranda",
                        "Montalbán",
                        "Naguanagua",
                        "Puerto Cabello",
                        "San Diego",
                        "San Joaquín",
                        "Valencia"
            ],
            "Cojedes": [
                        "Anzoátegui",
                        "Tinaquillo",
                        "Girardot",
                        "Lima Blanco",
                        "Pao de San Juan Bautista",
                        "Ricaurte",
                        "Rómulo Gallegos",
                        "San Carlos",
                        "Tinaco"
            ],
            "Delta Amacuro": [
                        "Antonio Díaz",
                        "Casacoima",
                        "Pedernales",
                        "Tucupita"
            ],
            "Distrito Capital": [
                        "Libertador"
            ],
            "Falcón": [
                        "Acosta",
                        "Bolívar",
                        "Buchivacoa",
                        "Cacique Manaure",
                        "Carirubana",
                        "Colina",
                        "Dabajuro",
                        "Democracia",
                        "Falcón",
                        "Federación",
                        "Jacura",
                        "Los Taques",
                        "Mauroa",
                        "Miranda",
                        "Monseñor Iturriza",
                        "Palmasola",
                        "Petit",
                        "Píritu",
                        "San Francisco",
                        "Silva",
                        "Sucre",
                        "Tocópero",
                        "Unión",
                        "Urumaco",
                        "Zamora"
            ],
            "Guárico": [
                        "Camaguán",
                        "Chaguaramas",
                        "El Socorro",
                        "Francisco de Miranda",
                        "José Félix Ribas",
                        "José Tadeo Monagas",
                        "Juan Germán Roscio",
                        "Julián Mellado",
                        "Las Mercedes",
                        "Leonardo Infante",
                        "Ortiz",
                        "Pedro Zaraza",
                        "San Gerónimo de Guayabal",
                        "San José de Guaribe",
                        "Santa María de Ipire"
            ],
            "Lara": [
                        "Andrés Eloy Blanco",
                        "Crespo",
                        "Iribarren",
                        "Jiménez",
                        "Morán",
                        "Palavecino",
                        "Simón Planas",
                        "Torres",
                        "Urdaneta"
            ],
            "Mérida": [
                        "Alberto Adriani",
                        "Andrés Bello",
                        "Antonio Pinto Salinas",
                        "Aricagua",
                        "Arzobiposa Chacón",
                        "Campo Elías",
                        "Caracciolo Parra Olmedo",
                        "Cardenal Quintero",
                        "Guaraque",
                        "Julio César Salas",
                        "Justo Briceño",
                        "Libertador",
                        "Miranda",
                        "Obispo Ramos de Lora",
                        "Padre Noguera",
                        "Pueblo Llano",
                        "Rangel",
                        "Rivas Dávila",
                        "Santos Marquina",
                        "Sucre",
                        "Tovar",
                        "Tulio Febres Cordero",
                        "Zea"
            ],
            "Miranda": [
                        "Acevedo",
                        "Andrés Bello",
                        "Baruta",
                        "Brión",
                        "Buroz",
                        "Carrizal",
                        "Chacao",
                        "Cristóbal Rojas",
                        "El Hatillo",
                        "Guaicaipuro",
                        "Independencia",
                        "Lander",
                        "Los Salias",
                        "Páez",
                        "Paz Castillo",
                        "Pedro Gual",
                        "Plaza",
                        "Simón Bolívar",
                        "Sucre",
                        "Urdaneta",
                        "Zamora"
            ],
            "Monagas": [
                        "Acosta",
                        "Aguasay",
                        "Bolívar",
                        "Caripe",
                        "Cedeño",
                        "Ezequiel Zamora",
                        "Libertador",
                        "Maturín",
                        "Piar",
                        "Punceres",
                        "Santa Bárbara",
                        "Sotillo",
                        "Uracoa"
            ],
            "Nueva Esparta": [
                        "Antolín del Campo",
                        "Arismendi",
                        "Díaz",
                        "García",
                        "Gómez",
                        "Maneiro",
                        "Marcano",
                        "Mariño",
                        "Península de Macanao",
                        "Tubores",
                        "Villalba"
            ],
            "Portuguesa": [
                        "Agua Blanca",
                        "Araure",
                        "Esteller",
                        "Guanare",
                        "Guanarito",
                        "Monseñor di Stefano",
                        "Ospino",
                        "Páez",
                        "Papelón",
                        "San Genaro de Boconoíto",
                        "San Rafael de Onoto",
                        "Santa Rosalía",
                        "Sucre",
                        "Turén"
            ],
            "Sucre": [
                        "Andrés Eloy Blanco",
                        "Andrés Mata",
                        "Arismendi",
                        "Benítez",
                        "Bermúdez",
                        "Bolívar",
                        "Cajigal",
                        "Cruz Salmerón Acosta",
                        "Libertador",
                        "Mariño",
                        "Mejía",
                        "Montes",
                        "Ribero",
                        "Sucre",
                        "Valdez"
            ],
            "Táchira": [
                        "Andrés Bello",
                        "Antonio Rómulo Costa",
                        "Ayacucho",
                        "Bolívar",
                        "Cárdenas",
                        "Córdoba",
                        "Fernández Feo",
                        "Francisco de Miranda",
                        "García de Hevia",
                        "Guásimos",
                        "Independencia",
                        "Jáuregui",
                        "José María Vargas",
                        "Junín",
                        "Libertad",
                        "Libertador",
                        "Lobatera",
                        "Michelena",
                        "Panamericano",
                        "Pedro María Ureña",
                        "Rafael Urdaneta",
                        "Samuel Darío Maldonado",
                        "San Cristóbal",
                        "San Judas Tadeo",
                        "Seboruco",
                        "Simón Rodríguez",
                        "Sucre",
                        "Torbes",
                        "Uribante"
            ],
            "Trujillo": [
                        "Andrés Bello",
                        "Boconó",
                        "Bolívar",
                        "Candelaria",
                        "Carache",
                        "Escuque",
                        "José Felipe Márquez Cañizalez",
                        "Juan Vicente Campo Elías",
                        "La Ceiba",
                        "Miranda",
                        "Monte Carmelo",
                        "Motatán",
                        "Pampán",
                        "Pampanito",
                        "Rafael Rangel",
                        "San Rafael de Carvajal",
                        "Sucre",
                        "Trujillo",
                        "Urdaneta",
                        "Valera"
            ],
            "La Guaira": [
                        "Vargas"
            ],
            "Yaracuy": [
                        "Arístides Bastidas",
                        "Bolívar",
                        "Bruzual",
                        "Cocorote",
                        "Independencia",
                        "José Antonio Páez",
                        "La Trinidad",
                        "Manuel Monge",
                        "Nirgua",
                        "Peña",
                        "San Felipe",
                        "Sucre",
                        "Urachiche",
                        "Veroes"
            ],
            "Zulia": [
                        "Almirante Padilla",
                        "Baralt",
                        "Cabimas",
                        "Catatumbo",
                        "Colón",
                        "Francisco Javier Pulgar",
                        "Guajira",
                        "Jesús Enrique Lossada",
                        "Jesús María Semprún",
                        "La Cañada de Urdaneta",
                        "Lagunillas",
                        "Machiques de Perijá",
                        "Mara",
                        "Maracaibo",
                        "Miranda",
                        "Rosario de Perijá",
                        "San Francisco",
                        "Santa Rita",
                        "Simón Bolívar",
                        "Sucre",
                        "Valmore Rodríguez"
            ]
};

        const geodata = {
            municipios: {
                "Distrito Capital_Libertador": { lat: 10.4806, lng: -66.9036 }, "Miranda_Sucre": { lat: 10.4894, lng: -66.8124 },
                "Miranda_Chacao": { lat: 10.4950, lng: -66.8492 }, "Miranda_Baruta": { lat: 10.4358, lng: -66.8744 },
                "Zulia_Maracaibo": { lat: 10.6316, lng: -71.6406 }, "Zulia_San Francisco": { lat: 10.5606, lng: -71.6471 },
                "Carabobo_Valencia": { lat: 10.1620, lng: -68.0077 }, "Carabobo_San Diego": { lat: 10.2605, lng: -67.9547 },
                "Lara_Iribarren": { lat: 10.0678, lng: -69.3468 }, "Aragua_Girardot": { lat: 10.2469, lng: -67.5958 },
                "Anzoátegui_Simón Bolívar": { lat: 10.1362, lng: -64.6861 }, "Bolívar_Caroní": { lat: 8.3644, lng: -62.6689 },
                "Táchira_San Cristóbal": { lat: 7.7669, lng: -72.2250 }, "Mérida_Libertador": { lat: 8.5952, lng: -71.1433 },
                "Falcón_Miranda": { lat: 11.4045, lng: -69.6734 }, "Nueva Esparta_Mariño": { lat: 10.9575, lng: -63.8647 },
                "Sucre_Sucre": { lat: 10.4539, lng: -64.1825 }, "Barinas_Barinas": { lat: 8.6225, lng: -70.2075 }
            },
            estados: {
                "Distrito Capital": { lat: 10.48, lng: -66.90 }, "Zulia": { lat: 10.30, lng: -72.00 },
                "Carabobo": { lat: 10.16, lng: -68.00 }, "Lara": { lat: 10.06, lng: -69.30 },
                "Aragua": { lat: 10.24, lng: -67.50 }, "Anzoátegui": { lat: 9.30, lng: -64.30 },
                "Miranda": { lat: 10.20, lng: -66.30 }, "Bolívar": { lat: 6.50, lng: -63.50 },
                "Táchira": { lat: 7.80, lng: -72.10 }, "Mérida": { lat: 8.50, lng: -71.10 },
                "Falcón": { lat: 11.00, lng: -69.50 }, "Nueva Esparta": { lat: 11.00, lng: -64.00 },
                "Sucre": { lat: 10.50, lng: -63.00 }, "Barinas": { lat: 8.00, lng: -70.00 },
                "Apure": { lat: 7.50, lng: -68.50 }, "Guárico": { lat: 8.80, lng: -66.50 },
                "Portuguesa": { lat: 9.00, lng: -69.20 }, "Cojedes": { lat: 9.50, lng: -68.50 },
                "Yaracuy": { lat: 10.30, lng: -68.70 }, "Trujillo": { lat: 9.30, lng: -70.50 },
                "Monagas": { lat: 9.50, lng: -63.00 }, "Delta Amacuro": { lat: 8.50, lng: -61.50 },
                "Amazonas": { lat: 3.50, lng: -66.00 }, "La Guaira": { lat: 10.60, lng: -66.90 }
            }
        };

        function toTitleCase(str) {
            if(!str) return '';
            return str.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        }

        function ocultarSplash() {
            if (typeof window.__movidaHideSplash === 'function') {
                window.__movidaHideSplash();
                return;
            }
            const splash = document.getElementById('splash-screen');
            if (!splash || splash.dataset.hidden === 'true') return;
            splash.dataset.hidden = 'true';
            splash.style.opacity = '0';
            splash.style.pointerEvents = 'none';
            setTimeout(() => { splash.style.display = 'none'; }, 650);
        }

        function mostrarErrorVisible(titulo, detalle = '') {
            console.error(titulo, detalle);
            let panel = document.getElementById('startup-error-panel');
            if (!panel) {
                panel = document.createElement('div');
                panel.id = 'startup-error-panel';
                panel.className = 'fixed left-3 right-3 top-20 z-[100000] max-w-xl mx-auto bg-white border border-rose-200 shadow-2xl rounded-2xl p-4';
                document.body.appendChild(panel);
            }
            panel.innerHTML = `
                <div class="flex gap-3 items-start">
                    <div class="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="font-black text-rose-700 text-sm">${titulo}</p>
                        <p class="text-xs text-slate-600 mt-1 break-words">${detalle || 'Revise la consola del navegador para conocer el detalle técnico.'}</p>
                    </div>
                    <button type="button" class="ml-auto text-slate-400" onclick="this.closest('#startup-error-panel').remove()">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>`;
        }

        function initSupabase() {
            if (!window.supabase || typeof window.supabase.createClient !== 'function') {
                throw new Error('No se cargó la librería de Supabase. Verifique la conexión, el CDN o las políticas CSP del alojamiento.');
            }
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
                auth: { persistSession: false, autoRefreshToken: false }
            });
        }

        function conTimeout(promesa, milisegundos, mensaje) {
            let temporizador;
            const limite = new Promise((_, reject) => {
                temporizador = setTimeout(() => reject(new Error(mensaje || 'La operación excedió el tiempo permitido.')), milisegundos);
            });
            return Promise.race([Promise.resolve(promesa), limite]).finally(() => clearTimeout(temporizador));
        }

        function esperarHasta(comprobacion, milisegundos = 7000, intervalo = 100) {
            return new Promise(resolve => {
                const inicio = Date.now();
                const revisar = () => {
                    if (comprobacion()) return resolve(true);
                    if (Date.now() - inicio >= milisegundos) return resolve(false);
                    setTimeout(revisar, intervalo);
                };
                revisar();
            });
        }

        function normalizarTextoMetrica(valor) {
            return (valor || '')
                .toString()
                .trim()
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
        }

        function escapeHTML(value) {
            return String(value ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }


        function normalizarSitioWeb(valor) {
            const texto = String(valor ?? '').trim();
            if (!texto) return '';
            if (texto.length > 500 || /[\s\x00-\x1f\x7f<>"\\]/.test(texto)) return null;
            try {
                const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto}`);
                const dominio = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
                if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || !dominio.test(url.hostname) || url.hostname.length > 253 || url.href.length > 500) return null;
                return url.href;
            } catch { return null; }
        }

        function normalizarGenero(valor) {
            const v = normalizarTextoMetrica(valor);
            if (['femenino', 'mujer', 'female', 'f'].includes(v)) return 'Femenino';
            if (['masculino', 'hombre', 'male', 'm'].includes(v)) return 'Masculino';
            return '';
        }

        function normalizarLaboral(valor) {
            const v = normalizarTextoMetrica(valor);
            if (['dependiente', 'empleado', 'empleada'].includes(v)) return 'Dependiente';
            if (['independiente', 'autonomo', 'autonoma', 'freelance'].includes(v)) return 'Independiente';
            if (['buscando', 'desempleado', 'desempleada', 'buscando oportunidades'].includes(v)) return 'Buscando';
            return '';
        }

        function normalizarNivelAcademico(item) {
            return window.MovidaAcademico.summary(item).group;
        }

        function obtenerEdadValida(valor) {
            const texto = String(valor ?? '').trim();
            const edad = /^\d+$/.test(texto) ? Number(texto) : NaN;
            return Number.isInteger(edad) && edad >= 18 && edad <= 100 ? edad : null;
        }

        function porcentaje(valor, total, decimales = 1) {
            if (!total) return 0;
            return Number(((valor / total) * 100).toFixed(decimales));
        }

        function actualizarAlturaAplicacion() {
            const viewportHeight = window.visualViewport?.height || window.innerHeight;
            document.documentElement.style.setProperty('--app-height', `${Math.round(viewportHeight)}px`);

            if (map) {
                requestAnimationFrame(() => map.invalidateSize({ pan: false, animate: false }));
            }
        }

        let temporizadorAjusteMapa = null;
        function programarAjusteMapa() {
            clearTimeout(temporizadorAjusteMapa);
            temporizadorAjusteMapa = setTimeout(actualizarAlturaAplicacion, 80);
        }

        window.addEventListener('resize', programarAjusteMapa, { passive: true });
        window.addEventListener('orientationchange', () => {
            setTimeout(actualizarAlturaAplicacion, 120);
            setTimeout(actualizarAlturaAplicacion, 500);
        }, { passive: true });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', programarAjusteMapa, { passive: true });
            window.visualViewport.addEventListener('scroll', programarAjusteMapa, { passive: true });
        }
        actualizarAlturaAplicacion();

function prepararPersona(item){
                    item._pais_metricas = paisMetrica(item);
                    item.estado = (item.estado || '').toString().trim();
                    item.municipio = (item.municipio || '').toString().trim();
                    item.pais_iso2 = (item.pais_iso2 || 'VE').toString().trim().toUpperCase();
                    item.pais_nombre = (item.pais_nombre || nombrePais(item.pais_iso2)).toString().trim();
                    item.genero = normalizarGenero(item.genero || item.Genero || item.GENERO);

                    item._laboral_clean = normalizarLaboral(item.laboral || item.Laboral || item.LABORAL);
                    item._nivel_acad = normalizarNivelAcademico(item);

                    const nom = (item.nombres || item.Nombres || '').toString().trim();
                    const ape = (item.apellidos || item.Apellidos || '').toString().trim();
                    item._nombre_completo = toTitleCase(`${nom} ${ape}`.trim()) || 'Profesional SST';

                    let profFinal = item._profesion_clean || (item.carrera ? item.carrera.toString().trim() : 'Profesional de SST');
                    const crLimpia = (item.carrera || '').toString().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                    if (crLimpia.includes('ING') && crLimpia.includes('INDUSTRIAL')) profFinal = 'Ingeniería Industrial';
                    item._profesion_clean = toTitleCase(profFinal).replace(/\btsu\b/ig, 'TSU').replace(/\bsst\b/ig, 'SST');
return item;
}