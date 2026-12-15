        function initCredenciales() {
            const tabs = {
                btnPortal: document.getElementById('btn-tab-portal'), btnValidador: document.getElementById('btn-tab-validator'),
                contentPortal: document.getElementById('tab-portal'), contentValidador: document.getElementById('tab-validator')
            };

            if (!tabs.btnPortal) {
                console.warn("Módulo de Credenciales inactivo por falta de elementos HTML.");
                return;
            }

            const DOMINIO_OFICIAL = "https://directorio.movidasst.com/";

            let currentMemberDNI = null; let currentMemberCode = null; let currentMemberData = null; let currentValidatorData = null;
            let hubCropper = null; let valMapInstance = null; let valMarkerInstance = null;

            const views = { home: document.getElementById('view-home'), portalResult: document.getElementById('view-portal-result'), valResult: document.getElementById('view-validator-result') };
            const portal = { dni: document.getElementById('portal-dni'), code: document.getElementById('portal-code'), codeToggle: document.getElementById('portal-code-toggle'), btnSubmit: document.getElementById('btn-portal-submit'), error: document.getElementById('portal-error'), photo: document.getElementById('cred-photo'), name: document.getElementById('cred-name'), lastname: document.getElementById('cred-lastname'), dniDisplay: document.getElementById('cred-dni'), grado: document.getElementById('cred-grado'), carrera: document.getElementById('cred-carrera'), estado: document.getElementById('cred-estado'), rank: document.getElementById('cred-rank'), codeDisplay: document.getElementById('cred-code'), qr: document.getElementById('cred-qr'), uploadPhoto: document.getElementById('photo-upload'), uploadCamera: document.getElementById('camera-upload'), uploadStatus: document.getElementById('portal-upload-status'), btnDownload: document.getElementById('btn-download'), downloadStatus: document.getElementById('portal-download-status'), btnWaGroup: document.getElementById('btn-whatsapp-group') };
            const recovery = {
                openButton: document.getElementById('btn-forgot-code'),
                modal: document.getElementById('recovery-modal'),
                closeButton: document.getElementById('btn-close-recovery'),
                form: document.getElementById('recovery-form'),
                dni: document.getElementById('recovery-dni'),
                website: document.getElementById('recovery-website'),
                submitButton: document.getElementById('btn-send-recovery'),
                status: document.getElementById('recovery-status')
            };
            const editor = {
                form: document.getElementById('member-data-editor'),
                age: document.getElementById('member-age'),
                country: document.getElementById('member-country'),
                state: document.getElementById('member-state'),
                municipality: document.getElementById('member-municipality'),
                employment: document.getElementById('member-employment'),
                email: document.getElementById('member-email'),
                whatsapp: document.getElementById('member-whatsapp'),
                whatsappUsername: document.getElementById('member-whatsapp-username'),
                whatsappUsernameVisibility: document.getElementById('member-show-whatsapp-username'),
                whatsappUsernameVisibilityStatus: document.getElementById('member-show-whatsapp-username-status'),
                whatsappVisibility: document.getElementById('member-show-whatsapp'),
                whatsappVisibilityStatus: document.getElementById('member-show-whatsapp-status'),
                linkedin: document.getElementById('member-linkedin'),
                website: document.getElementById('member-website'),
                degree: document.getElementById('member-degree'),
                career: document.getElementById('member-career'),
                careerOther: document.getElementById('member-career-other'),
                postgraduate: document.getElementById('member-postgraduate'),
                doctorate: document.getElementById('member-doctorate'),
                btnSave: document.getElementById('btn-save-member-data'),
                status: document.getElementById('member-data-status')
            };
            poblarSelectorPaises(editor.country);
            poblarSelectorPaises(document.getElementById('portal-country'));
            poblarSelectorPaises(document.getElementById('filtro-pais'), true);
            document.getElementById('portal-country').value = 'VE';
            editorTelefonoIntl = window.intlTelInput(editor.whatsapp, {
                initialCountry: 've', separateDialCode: true, nationalMode: true, strictMode: true,
                loadUtils: () => import('https://cdn.jsdelivr.net/npm/intl-tel-input@25.12.2/build/js/utils.js')
            });
            const codeChange = {
                form: document.getElementById('member-code-change'),
                newCode: document.getElementById('member-new-code'),
                confirmCode: document.getElementById('member-confirm-code'),
                newCodeToggle: document.getElementById('member-new-code-toggle'),
                confirmCodeToggle: document.getElementById('member-confirm-code-toggle'),
                btnSave: document.getElementById('btn-change-member-code'),
                status: document.getElementById('member-code-status')
            };
            const validator = {
                input: document.getElementById('val-input'),
                country: document.getElementById('val-country'),
                btnSubmit: document.getElementById('btn-val-submit'),
                idleState: document.getElementById('val-idle'),
                errorState: document.getElementById('val-error'),
                errorTitle: document.querySelector('#val-error h3'),
                errorText: document.querySelector('#val-error p'),
                photo: document.getElementById('val-photo'),
                photoPlaceholder: document.getElementById('val-photo-placeholder'),
                nombres: document.getElementById('val-nombres'),
                apellidos: document.getElementById('val-apellidos'),
                cedula: document.getElementById('val-cedula'),
                grado: document.getElementById('val-grado'),
                carrera: document.getElementById('val-carrera'),
                ubicacion: document.getElementById('val-ubicacion'),
                btnShare: document.getElementById('btn-val-share'),
                btnChat: document.getElementById('btn-val-chat')
            };
            poblarSelectorPaises(validator.country);
            validator.country.value = 'VE';
            const modal = { container: document.getElementById('cropper-modal'), img: document.getElementById('image-to-crop'), btnCancel: document.getElementById('btn-crop-cancel'), btnSave: document.getElementById('btn-crop-save') };

            const manageBtnState = (btn, isLoading) => {
                const textEl = btn.querySelector('.btn-text'); btn.disabled = isLoading;
                if (isLoading) {
                    if (textEl) textEl.classList.add('opacity-0');
                    if (!btn.querySelector('.spinner')) { const s = document.createElement('div'); s.className = `spinner spinner-center ${btn.classList.contains('bg-white') ? 'spinner-dark' : ''}`; btn.appendChild(s); }
                } else {
                    if (textEl) textEl.classList.remove('opacity-0');
                    const s = btn.querySelector('.spinner'); if (s) s.remove();
                }
            };

            const setCodeChangeStatus = (message = '', type = '') => {
                if (!codeChange.status) return;
                codeChange.status.textContent = message;
                codeChange.status.className = `code-change-status${type ? ` ${type}` : ''}`;
            };

            const normalizarCodigoPrivado = (value) => {
                return String(value || '')
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 5);
            };

            const establecerVisibilidadCampoCodigo = (input, button, mostrar) => {
                if (!input || !button) return;

                input.type = mostrar ? 'text' : 'password';
                button.setAttribute('aria-pressed', String(mostrar));

                const descripcion = input === codeChange.confirmCode
                    ? 'confirmación del código'
                    : 'nuevo código';

                button.setAttribute(
                    'aria-label',
                    `${mostrar ? 'Ocultar' : 'Mostrar'} ${descripcion}`
                );
                button.setAttribute(
                    'title',
                    `${mostrar ? 'Ocultar' : 'Mostrar'} ${descripcion}`
                );

                const icon = button.querySelector('i');
                if (icon) {
                    icon.className = mostrar
                        ? 'fa-solid fa-eye-slash'
                        : 'fa-solid fa-eye';
                }
            };

            const changeView = (viewToShow) => {
                Object.values(views).forEach(v => { v.classList.add('hidden'); v.classList.remove('opacity-100', 'translate-y-0'); v.classList.add('opacity-0', 'translate-y-4'); });
                setTimeout(() => {
                    viewToShow.classList.remove('hidden'); viewToShow.offsetHeight; 
                    viewToShow.classList.remove('opacity-0', 'translate-y-4'); viewToShow.classList.add('opacity-100', 'translate-y-0');
                    if(viewToShow === views.valResult && valMapInstance) setTimeout(() => valMapInstance.invalidateSize(), 200);
                }, 10);
            };

            const switchHubTab = (tab) => {
                tabs.btnPortal.setAttribute('aria-pressed', String(tab === 'portal'));
                tabs.btnValidador.setAttribute('aria-pressed', String(tab !== 'portal'));
                const activeCls = "px-6 py-3 sm:py-2.5 rounded-lg text-sm font-bold transition-all shadow-sm bg-white text-movida-teal w-full sm:w-auto text-center flex items-center justify-center gap-2 border border-slate-200/50";
                const inactiveCls = "px-6 py-3 sm:py-2.5 rounded-lg text-sm font-bold transition-all text-slate-500 hover:text-slate-800 w-full sm:w-auto text-center flex items-center justify-center gap-2 border border-transparent";
                if(tab === 'portal') { tabs.btnPortal.className = activeCls; tabs.btnValidador.className = inactiveCls; tabs.contentValidador.classList.add('hidden'); tabs.contentPortal.classList.remove('hidden'); } 
                else { tabs.btnValidador.className = activeCls; tabs.btnPortal.className = inactiveCls; tabs.contentPortal.classList.add('hidden'); tabs.contentValidador.classList.remove('hidden'); }
            };

            const obtenerIdFotoDrive = (url) => {
                const value = String(url || '').trim();
                if (!value) return '';

                const patterns = [
                    /\/file\/d\/([a-zA-Z0-9_-]+)/,
                    /[?&]id=([a-zA-Z0-9_-]+)/,
                    /\/thumbnail\?id=([a-zA-Z0-9_-]+)/,
                    /googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/
                ];

                for (const pattern of patterns) {
                    const match = value.match(pattern);
                    if (match && match[1]) return match[1];
                }

                return '';
            };

            const transformDriveUrl = (url) => {
                const value = String(url || '').trim();
                if (!value) return '';

                const fileId = obtenerIdFotoDrive(value);
                return fileId
                    ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`
                    : value;
            };

            const getCorsDriveUrl = (url) => {
                const value = String(url || '').trim();
                if (!value) return '';

                const fileId = obtenerIdFotoDrive(value);
                return fileId
                    ? `https://lh3.googleusercontent.com/d/${fileId}`
                    : value;
            };

            const agregarCacheBuster = (url) => {
                const value = String(url || '').trim();
                if (!value || value.startsWith('data:')) return value;

                const separator = value.includes('?') ? '&' : '?';
                return `${value}${separator}t=${Date.now()}`;
            };

            const setEditorStatus = (message = '', type = '') => {
                if (!editor.status) return;
                editor.status.textContent = message;
                editor.status.className = `member-data-status${type ? ` ${type}` : ''}`;
            };

            const obtenerDigitosWasap = (valor) => String(valor ?? '').replace(/\D/g, '');

            const normalizarWasapVenezuela = (valor) => {
                let digitos = obtenerDigitosWasap(valor);
                if (/^584\d{9}$/.test(digitos)) return digitos;
                if (/^04\d{9}$/.test(digitos)) return `58${digitos.slice(1)}`;
                if (/^4\d{9}$/.test(digitos)) return `58${digitos}`;
                if (/^0584\d{9}$/.test(digitos)) return digitos.slice(1);
                return digitos.slice(0, 12);
            };

            const formatearWasapVenezuela = (valor) => {
                const digitos = obtenerDigitosWasap(valor).slice(0, 12);
                if (!digitos) return '';
                if (!digitos.startsWith('58')) return digitos;
                const pais = digitos.slice(0, 2);
                const operadora = digitos.slice(2, 5);
                const bloque1 = digitos.slice(5, 8);
                const bloque2 = digitos.slice(8, 12);
                return `+${pais}${operadora ? ` ${operadora}` : ''}${bloque1 ? ` ${bloque1}` : ''}${bloque2 ? ` ${bloque2}` : ''}`;
            };

            const normalizarLinkedIn = (valor) => {
                let enlace = String(valor || '').trim();
                if (!enlace) return '';
                if (!/^https?:\/\//i.test(enlace)) enlace = `https://${enlace}`;

                try {
                    const url = new URL(enlace);
                    const host = url.hostname.toLowerCase().replace(/^www\./, '');
                    if (host !== 'linkedin.com' && host !== 'lnkd.in') return null;
                    url.protocol = 'https:';
                    url.hash = '';
                    return url.href;
                } catch (_) {
                    return null;
                }
            };

            const establecerValorSelectSeguro = (select, valor) => {
                if (!select) return;
                const limpio = String(valor ?? '').trim();
                select.querySelectorAll('option[data-dynamic="true"]').forEach(option => option.remove());
                if (!limpio) {
                    select.value = '';
                    return;
                }
                const existe = Array.from(select.options).some(option => option.value === limpio);
                if (!existe) {
                    const option = document.createElement('option');
                    option.value = limpio;
                    option.textContent = limpio;
                    option.dataset.dynamic = 'true';
                    select.appendChild(option);
                }
                select.value = limpio;
            };

            // Normaliza únicamente para comparar. El valor que se guarda siempre
            // es el nombre canónico perteneciente al estado seleccionado.
            const normalizarTerritorio = (valor) => String(valor || '')
                .trim()
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ');

            const obtenerMunicipiosPorEstado = (estado) => {
                const estadoLimpio = String(estado || '').trim();
                return Array.from(
                    new Set(
                        (datosVenezuela[estadoLimpio] || [])
                            .map(municipio => String(municipio || '').trim())
                            .filter(Boolean)
                    )
                ).sort((a, b) => a.localeCompare(b, 'es'));
            };

            const obtenerMunicipioCanonico = (estado, municipio) => {
                const buscado = normalizarTerritorio(municipio);
                if (!buscado) return '';
                return obtenerMunicipiosPorEstado(estado)
                    .find(item => normalizarTerritorio(item) === buscado) || '';
            };

            const actualizarSugerenciasMunicipioEditor = (estado, municipioActual = '') => {
                if (!editor.municipality) return;

                const estadoLimpio = String(estado || '').trim();
                const municipios = obtenerMunicipiosPorEstado(estadoLimpio);
                const actualCanonico = obtenerMunicipioCanonico(estadoLimpio, municipioActual);

                editor.municipality.innerHTML = '';

                const placeholder = document.createElement('option');
                placeholder.value = '';
                placeholder.textContent = estadoLimpio
                    ? 'Selecciona un municipio'
                    : 'Selecciona primero un estado';
                placeholder.disabled = true;
                editor.municipality.appendChild(placeholder);

                if (!estadoLimpio) {
                    placeholder.selected = true;
                    editor.municipality.disabled = true;
                    return;
                }

                municipios.forEach(municipio => {
                    const option = document.createElement('option');
                    option.value = municipio;
                    option.textContent = municipio;
                    editor.municipality.appendChild(option);
                });

                editor.municipality.disabled = false;

                // IMPORTANTE: ya no se inyecta un municipio legado dentro de otro
                // estado. Si el dato antiguo no corresponde al estado, se obliga a
                // seleccionar el municipio correcto antes de guardar.
                if (actualCanonico) {
                    editor.municipality.value = actualCanonico;
                } else {
                    editor.municipality.value = '';
                    placeholder.selected = true;
                }
            };

            const actualizarTextoPrivacidadWasap = () => {
                if (!editor.whatsappVisibilityStatus || !editor.whatsappVisibility) return;

                if (editor.whatsappVisibility.checked) {
                    editor.whatsappVisibilityStatus.textContent =
                        'Visible: los visitantes podrán usar el botón de WhatsApp para contactarte.';
                } else {
                    editor.whatsappVisibilityStatus.textContent =
                        'Oculto: tu número no aparecerá en el directorio ni en la verificación pública.';
                }
            };

            const actualizarTextoPrivacidadUsuario = () => {
                if (!editor.whatsappUsernameVisibilityStatus || !editor.whatsappUsernameVisibility) return;
                editor.whatsappUsernameVisibilityStatus.textContent = editor.whatsappUsernameVisibility.checked
                    ? 'Visible: otros visitantes podrán ver tu usuario de WhatsApp.'
                    : 'Oculto: tu usuario de WhatsApp no aparecerá en el perfil público.';
            };

            const cargarFormularioDatos = (data) => {
                if (!editor.form || !data) return;
                editor.age.value = data.edad ?? '';
                editor.country.value = (data.pais_iso2 || 'VE').toString().toUpperCase();
                const esVenezuela = editor.country.value === 'VE';
                document.getElementById('member-state-field')?.classList.toggle('hidden', !esVenezuela);
                document.getElementById('member-municipality-field')?.classList.toggle('hidden', !esVenezuela);
                editor.state.required = esVenezuela;
                editor.municipality.required = esVenezuela;
                editor.state.value = (data.estado || '').toString().trim();

                const municipioActual = (data.municipio || '').toString().trim();
                actualizarSugerenciasMunicipioEditor(editor.state.value, municipioActual);

                if (editor.employment) {
                    const laboralNormalizado =
                        normalizarLaboral(
                            data.laboral ||
                            data.Laboral ||
                            data.LABORAL ||
                            ''
                        );

                    establecerValorSelectSeguro(
                        editor.employment,
                        laboralNormalizado === 'Buscando'
                            ? 'Desempleado'
                            : laboralNormalizado
                    );
                }

                editor.email.value = (data.correo || data.Correo || data.CORREO || '').toString().trim();
                editor.linkedin.value = (data.linkedin || data.Linkedin || data.LINKEDIN || data.LinkedIn || '').toString().trim();
                editor.website.value = (data.sitio_web || '').toString().trim();
                editor.website.setCustomValidity('');
                editor.linkedin.setCustomValidity('');

                const wasapActual = data.wasap || data.Wasap || data.WASAP || data.whatsapp || data.WhatsApp || '';
                const wasapNormalizado = obtenerDigitosWasap(wasapActual);
                editorTelefonoIntl?.setCountry((data.telefono_pais_iso2 || data.pais_iso2 || 'VE').toLowerCase());
                editorTelefonoIntl?.setNumber(data.telefono_e164 || (wasapNormalizado ? `+${wasapNormalizado}` : ''));
                editor.whatsapp.setCustomValidity('');
                editor.linkedin.setCustomValidity('');

                if (editor.whatsappUsername) {
                    editor.whatsappUsername.value = (
                        data.whatsapp_username ||
                        data.whatsappUsername ||
                        ''
                    ).toString().trim();
                    editor.whatsappUsername.setCustomValidity('');
                }

                if (editor.whatsappUsernameVisibility) {
                    const mostrarUsuario =
                        data.mostrar_whatsapp_username ??
                        data.mostrarWhatsappUsername ??
                        false;
                    editor.whatsappUsernameVisibility.checked =
                        mostrarUsuario === true ||
                        String(mostrarUsuario).toLowerCase() === 'true';
                    actualizarTextoPrivacidadUsuario();
                }

                if (editor.whatsappVisibility) {
                    const preferencia =
                        data.mostrar_wasap ??
                        data.mostrarWasap ??
                        data.MOSTRAR_WASAP;

                    const preferenciaDefinida =
                        preferencia === true ||
                        String(preferencia).toLowerCase() === 'true';

                    const preferenciaAusente =
                        preferencia === null ||
                        typeof preferencia === 'undefined' ||
                        preferencia === '';

                    editor.whatsappVisibility.checked =
                        preferenciaAusente
                            ? false
                            : preferenciaDefinida;

                    actualizarTextoPrivacidadWasap();
                }

                establecerValorSelectSeguro(editor.degree, data.grado || data.Grado || '');
                const carreraActual = (data.carrera || data.Carrera || '').toString().trim();
      establecerValorSelectSeguro(editor.career, carreraActual);
      if (editor.careerOther) {
          const usarOtra = editor.career.value === 'Otra';
          editor.careerOther.hidden = !usarOtra;
          editor.careerOther.required = usarOtra;
          if (!usarOtra) editor.careerOther.value = '';
      }
      const postgradoActual = (data.postgrado || data.Postgrado || '').toString().trim();
      establecerValorSelectSeguro(editor.postgraduate, postgradoActual);
                editor.doctorate.value = (data.doctorado || data.Doctorado || data.DOCTORADO || '').toString().trim();
                document.getElementById('academic-titulo_obtenido').value=data.titulo_obtenido||'';
                document.getElementById('academic-area_desempeno').value=data.area_desempeno||'';
                document.getElementById('academic-formacion_complementaria').value=data.formacion_complementaria||'';
                document.getElementById('academic-estudios_en_curso').value=data.estudios_en_curso||'';
                document.getElementById('academic-confirmed').checked=data.academico_confirmado===true;

                setEditorStatus('');
            };

            const normalizarRegistroLocal = (registro) => {
                registro.pais_iso2 = (registro.pais_iso2 || 'VE').toString().trim().toUpperCase();
                registro.pais_nombre = (registro.pais_nombre || nombrePais(registro.pais_iso2)).toString().trim();
                registro.estado = (registro.estado || '').toString().trim();
                registro.municipio = (registro.municipio || '').toString().trim();
                registro.genero = normalizarGenero(registro.genero || registro.Genero || registro.GENERO);

                registro._laboral_clean = normalizarLaboral(registro.laboral || registro.Laboral || registro.LABORAL);
                registro._nivel_acad = normalizarNivelAcademico(registro);

                const nombres = (registro.nombres || registro.Nombres || '').toString().trim();
                const apellidos = (registro.apellidos || registro.Apellidos || '').toString().trim();
                registro._nombre_completo = toTitleCase(`${nombres} ${apellidos}`.trim()) || 'Profesional SST';

                let profesion = registro._profesion_clean || (registro.carrera ? registro.carrera.toString().trim() : 'Profesional de SST');
                const carreraLimpia = (registro.carrera || '').toString().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                if (carreraLimpia.includes('ING') && carreraLimpia.includes('INDUSTRIAL')) profesion = 'Ingeniería Industrial';
                registro._profesion_clean = toTitleCase(profesion).replace(/\btsu\b/ig, 'TSU').replace(/\bsst\b/ig, 'SST');
                return registro;
            };

            const sincronizarRegistroEnInterfaz = (registroActualizado) => {
                const combinado = {
                    ...(currentMemberData || {}),
                    ...(registroActualizado || {})
                };

                currentMemberData = combinado;
                return combinado;
            };

            const refrescarDirectorioPublico = async () => {
                Geo.refresh().catch(()=>{});Geo.search();
                await fetchYProcesarDatos();
            };
            const servicesEditor = window.MovidaServices?.createEditor({
                mount: document.getElementById('member-services-editor'),
                rpc: async (name, args) => {
                    if (!supabaseClient || !currentMemberDNI || !currentMemberCode) throw new Error('Ingresa nuevamente para actualizar tus servicios.');
                    if (name === 'catalogo_servicios_sst') return supabaseClient.rpc(name, args);
                    return supabaseClient.rpc(name, {
                        ...args, p_pais_iso2: currentMemberData?.pais_iso2 || 'VE',
                        p_documento: currentMemberDNI, p_codigo: currentMemberCode
                    });
                },
                onSaved: refrescarDirectorioPublico
            });

            const cvEditor = window.MovidaCV?.createEditor({
                mount: document.getElementById('member-cv-editor'),
                identity: () => {
                    if (!currentMemberDNI || !currentMemberCode) throw new Error('Ingresa nuevamente para actualizar tu CV.');
                    return {country: currentMemberData?.pais_iso2 || 'VE', document: currentMemberDNI, code: currentMemberCode};
                }, onSaved: refrescarDirectorioPublico
            });

            const establecerVisibilidadCodigo = (mostrar) => {
                if (!portal.code || !portal.codeToggle) return;

                portal.code.type = mostrar ? 'text' : 'password';
                portal.codeToggle.setAttribute('aria-pressed', String(mostrar));
                portal.codeToggle.setAttribute(
                    'aria-label',
                    mostrar ? 'Ocultar código' : 'Mostrar código'
                );
                portal.codeToggle.setAttribute(
                    'title',
                    mostrar ? 'Ocultar código' : 'Mostrar código'
                );

                const icon = portal.codeToggle.querySelector('i');
                if (icon) {
                    icon.className = mostrar
                        ? 'fa-solid fa-eye-slash'
                        : 'fa-solid fa-eye';
                }
            };

            if (portal.codeToggle) {
                portal.codeToggle.addEventListener('click', () => {
                    establecerVisibilidadCodigo(portal.code.type === 'password');
                    portal.code.focus();
                    const cursor = portal.code.value.length;
                    portal.code.setSelectionRange(cursor, cursor);
                });
            }

            establecerVisibilidadCodigo(false);

            const obtenerRegistroRpc = (data, operationName) => {
                if (data == null) return null;

                if (Array.isArray(data)) {
                    if (data.length === 0) return null;

                    if (data.length > 1) {
                        throw new Error(
                            `${operationName} devolvió más de un registro.`
                        );
                    }

                    return data[0];
                }

                return data;
            };

            const mensajeErrorSupabase = (error) => {
                const code =
                    error && error.code
                        ? String(error.code)
                        : '';

                const message =
                    error && error.message
                        ? String(error.message)
                        : 'Error desconocido.';

                if (code === 'PGRST202') {
                    return (
                        'La función de acceso todavía no está disponible en la API. ' +
                        'Ejecuta el SQL de corrección y vuelve a intentar.'
                    );
                }

                if (code === '42501') {
                    return (
                        'Supabase rechazó el permiso para ejecutar el acceso. ' +
                        'Ejecuta el SQL de corrección.'
                    );
                }

                return code
                    ? `Error ${code}: ${message}`
                    : message;
            };

            const setRecoveryStatus = (
                message = '',
                type = ''
            ) => {
                if (!recovery.status) return;

                if (!message) {
                    recovery.status.textContent = '';
                    recovery.status.className =
                        'hidden rounded-xl border px-4 py-3 text-sm leading-relaxed';
                    return;
                }

                recovery.status.textContent =
                    message;

                const classes = {
                    success:
                        'block rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-800',
                    error:
                        'block rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700',
                    info:
                        'block rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-relaxed text-sky-800'
                };

                recovery.status.className =
                    classes[type] ||
                    classes.info;
            };

            const openRecoveryModal = () => {
                if (!recovery.modal) return;

                const dni =
                    String(
                        portal.dni?.value || ''
                    )
                        .replace(/\D/g, '')
                        .slice(0, 12);

                recovery.dni.value =
                    dni;

                recovery.website.value =
                    '';

                setRecoveryStatus();

                recovery.modal.classList.remove(
                    'hidden'
                );

                recovery.modal.classList.add(
                    'flex'
                );

                document.body.style.overflow =
                    'hidden';

                setTimeout(
                    () => recovery.dni.focus(),
                    50
                );
            };

            const closeRecoveryModal = () => {
                if (!recovery.modal) return;

                recovery.modal.classList.add(
                    'hidden'
                );

                recovery.modal.classList.remove(
                    'flex'
                );

                document.body.style.overflow =
                    '';
            };

            const enviarRecuperacion = async (
                event
            ) => {
                event.preventDefault();

                const cedula =
                    String(
                        recovery.dni.value || ''
                    )
                        .replace(/\D/g, '');

                if (!/^\d{6,12}$/.test(cedula)) {
                    setRecoveryStatus(
                        'La cédula debe contener entre 6 y 12 dígitos.',
                        'error'
                    );

                    recovery.dni.focus();
                    return;
                }

                if (
                    !RECOVERY_API_URL ||
                    RECOVERY_API_URL.includes(
                        'PEGAR_AQUI'
                    )
                ) {
                    setRecoveryStatus(
                        'El servicio de recuperación todavía no ha sido configurado.',
                        'error'
                    );

                    return;
                }

                manageBtnState(
                    recovery.submitButton,
                    true
                );

                setRecoveryStatus(
                    'Procesando la solicitud...',
                    'info'
                );

                try {
                    const body =
                        new URLSearchParams();

                    body.set(
                        'action',
                        'recover_member_access'
                    );

                    body.set(
                        'cedula',
                        cedula
                    );

                    body.set(
                        'website',
                        recovery.website.value || ''
                    );

                    const response =
                        await fetch(
                            RECOVERY_API_URL,
                            {
                                method:
                                    'POST',
                                headers: {
                                    'Content-Type':
                                        'application/x-www-form-urlencoded;charset=UTF-8'
                                },
                                body:
                                    body.toString()
                            }
                        );

                    const result =
                        await response.json();

                    if (
                        !response.ok ||
                        result.result !== 'success'
                    ) {
                        throw new Error(
                            result.message ||
                            'No fue posible procesar la solicitud.'
                        );
                    }

                    setRecoveryStatus(
                        'Si la cédula está registrada y tiene un correo válido, recibirás tu código de integrante. Este correo no modifica tu contraseña de Moodle. Revisa también spam y promociones.',
                        'success'
                    );

                    recovery.submitButton.disabled =
                        true;

                } catch (error) {
                    console.error(
                        'Error recuperando el acceso:',
                        error
                    );

                    setRecoveryStatus(
                        error?.message ||
                        'No fue posible procesar la solicitud en este momento.',
                        'error'
                    );

                } finally {
                    manageBtnState(
                        recovery.submitButton,
                        false
                    );
                }
            };

            // LOGIN PRIVADO MEDIANTE FUNCIÓN SEGURA
            const loginPortal = async () => {
                const dni =
                    portal.dni.value
                        .replace(/\D/g, '');
                const paisIso2 = document.getElementById('portal-country')?.value || 'VE';

                const code =
                    portal.code.value
                        .trim()
                        .toUpperCase();

                portal.error.textContent = '';

                if (!dni || !code) {
                    portal.error.textContent =
                        'Ingrese Cédula y Código.';
                    return;
                }

                manageBtnState(portal.btnSubmit, true);

                try {
                    const { data: rpcData, error } = await supabaseClient
                        .rpc('acceso_integrante_internacional', {
                            p_pais_iso2: paisIso2,
                            p_documento: dni,
                            p_codigo: code
                        });

                    if (error) throw error;

                    const data =
                        obtenerRegistroRpc(
                            rpcData,
                            'El acceso de integrantes'
                        );

                    if (!data) {
                        portal.error.textContent =
                            'La cédula o el código no coinciden.';
                        return;
                    }

                    currentMemberDNI = data.documento || data.cedula;
                    currentMemberCode = code;
                    currentMemberData = data;
                    GeoAccount.login(data,()=>({p_documento:currentMemberDNI,p_codigo:currentMemberCode,p_pais_iso2:currentMemberData.pais_iso2||"VE"}),()=>renderCredential(currentMemberData));
                    window.MovidaProfileShare?.mount(document.getElementById('own-profile-share'),data);

                    renderCredential(data);
                    changeView(views.portalResult);
                    servicesEditor?.load();
                    cvEditor?.load();

                } catch (error) {
                    console.error(
                        'Error al abrir el acceso de integrantes:',
                        error
                    );

                    portal.error.textContent =
                        mensajeErrorSupabase(error);
                } finally {
                    manageBtnState(portal.btnSubmit, false);
                }
            };

            const construirUrlVerificacion = (consulta, paisIso2 = 'VE') => {
                const valor = String(consulta || '').trim();

                let baseUrl = DOMINIO_OFICIAL;

                if (
                    window.location.protocol === 'https:' ||
                    window.location.protocol === 'http:'
                ) {
                    baseUrl =
                        window.location.origin +
                        window.location.pathname;
                }

                const url =
                    new URL(
                        baseUrl,
                        DOMINIO_OFICIAL
                    );

                url.search = '';
                url.hash = '';
                if (/^[0-9a-f-]{36}$/i.test(valor)) url.searchParams.set('id', valor);
                else { url.searchParams.set('verificar', valor); url.searchParams.set('pais', paisIso2); }

                return url.toString();
            };

            const obtenerCedulaVerificacionDesdeUrl = () => {
                const actual =
                    new URL(window.location.href);

                const hashParams =
                    new URLSearchParams(
                        actual.hash.replace(/^#/, '')
                    );

                const idPublico = actual.searchParams.get('id') || hashParams.get('id');
                if (/^[0-9a-f-]{36}$/i.test(String(idPublico || ''))) return idPublico;
                const candidatos = [
                    actual.searchParams.get('verificar'),
                    actual.searchParams.get('cedula'),
                    actual.searchParams.get('dni'),
                    hashParams.get('verificar'),
                    hashParams.get('cedula'),
                    hashParams.get('dni')
                ];

                for (const candidato of candidatos) {
                    const documento = String(candidato || '').replace(/\D/g, '');
                    if (documento.length >= 3) return documento;
                }

                /*
                 * Algunos QR antiguos utilizaban token.
                 * Sólo se acepta como cédula si contiene 6–12 dígitos.
                 * Un token de 5 caracteres no se usa porque corresponde
                 * al código privado y no debe exponerse públicamente.
                 */
                const token =
                    String(
                        actual.searchParams.get('token') ||
                        hashParams.get('token') ||
                        ''
                    )
                        .replace(/\D/g, '');

                return /^\d{6,12}$/.test(token)
                    ? token
                    : '';
            };

            const establecerErrorVerificador = (
                titulo,
                mensaje
            ) => {
                if (validator.errorTitle) {
                    validator.errorTitle.textContent =
                        titulo;
                }

                if (validator.errorText) {
                    validator.errorText.textContent =
                        mensaje;
                }

                validator.errorState.classList.remove(
                    'hidden'
                );
            };

            const limpiarErrorVerificador = () => {
                validator.errorState.classList.add(
                    'hidden'
                );

                if (validator.errorTitle) {
                    validator.errorTitle.textContent =
                        'No Encontrado';
                }

                if (validator.errorText) {
                    validator.errorText.textContent =
                        'La credencial no es válida o no existe en la base de datos oficial.';
                }
            };

            const esperar = (milisegundos) =>
                new Promise(resolve =>
                    setTimeout(resolve, milisegundos)
                );

            const renderCredential = (data) => {
                const normalizarValorCredencial = valor => String(valor || '').trim().toLowerCase();
                const integranteRanking = (globalData || []).find(item => {
                    const correoData = data.correo || data.email;
                    const correoItem = item.correo || item.email;
                    const mismoPublicId = data.public_id && item.public_id && normalizarValorCredencial(data.public_id) === normalizarValorCredencial(item.public_id);
                    const mismoCorreo = correoData && correoItem && normalizarValorCredencial(correoData) === normalizarValorCredencial(correoItem);
                    const documentoData = normalizarValorCredencial(data.documento || data.cedula).replace(/\D/g, '');
                    const documentoItem = normalizarValorCredencial(item.documento || item.cedula).replace(/\D/g, '');
                    return (data.profile_slug && data.profile_slug===item.profile_slug) || mismoPublicId || mismoCorreo || (documentoData && documentoData === documentoItem);
                });
                const datosCompletos = integranteRanking ? { ...data, ...integranteRanking } : data;
                const fullName = (data.nombres || "N/A").toString().trim();
                let nPart = fullName;
                let lPart = (data.apellidos || "").toString().trim();

                if (fullName !== "N/A" && !lPart && fullName.includes(' ')) {
                    const parts = fullName.split(/\s+/);
                    nPart = parts.length > 2
                        ? parts.slice(0, 2).join(' ')
                        : parts[0];
                    lPart = parts.length > 2
                        ? parts.slice(2).join(' ')
                        : (parts[1] || '');
                }

                const maxLength = Math.max(nPart.length, lPart.length);
                const fontSizeUniforme =
                    maxLength > 28 ? '15px' :
                    maxLength > 23 ? '17px' :
                    maxLength > 18 ? '20px' :
                    maxLength > 14 ? '23px' :
                    '26px';

                const letterSpacing =
                    maxLength > 23 ? '-0.15px' :
                    maxLength > 18 ? '-0.35px' :
                    '-0.6px';

                portal.name.style.fontSize = fontSizeUniforme;
                portal.lastname.style.fontSize = fontSizeUniforme;
                portal.name.style.letterSpacing = letterSpacing;
                portal.lastname.style.letterSpacing = letterSpacing;
                portal.name.textContent = nPart;
                portal.lastname.textContent = lPart || '—';

                portal.dniDisplay.textContent = '';
                const academic=window.MovidaAcademico.summary(data);
                document.getElementById('cred-career-label').textContent=academic.title?'TÍTULO DECLARADO':'CARRERA / ÁREA DECLARADA';
                const carrera=academic.title||academic.career||'No informado';
                portal.carrera.textContent=carrera;
                portal.carrera.style.fontSize=carrera.length>72?'10px':carrera.length>48?'12px':'15px';
                portal.grado.textContent=academic.level;
                portal.grado.style.fontSize=academic.level.length>32?'10px':academic.level.length>23?'12px':'15px';
                document.getElementById('cred-academic-note').textContent=academic.review?'Datos por confirmar · ver perfil':academic.confirmed?'Declaración confirmada por el integrante':'Datos declarados por el integrante';
                document.getElementById('cred-area').textContent=academic.area?'Área: '+academic.area:'';
                const fit=document.getElementById('credential-fit');
                if(fit&&!window.__geoMiMovidaEmbedAllowed){
                    const resize=()=>{const el=document.getElementById('credential');if(!el||el.parentElement!==fit)return;const scale=Math.min(1,fit.clientWidth/600);if(scale>0){el.style.transform='scale('+scale+')';fit.style.height=Math.ceil(380*scale)+'px';}};
                    if(!fit._movidaObserver&&typeof ResizeObserver!=='undefined'){fit._movidaObserver=new ResizeObserver(resize);fit._movidaObserver.observe(fit);}
                    requestAnimationFrame(resize);
                }

                const paisCredencial = (datosCompletos.pais_nombre || nombrePais(datosCompletos.pais_iso2 || 'VE')).toString().trim();
                const ubicacionCredencial = paisCredencial.toUpperCase();

                portal.estado.textContent = ubicacionCredencial;
                portal.estado.style.fontSize =
                    ubicacionCredencial.length > 35 ? '10px' :
                    ubicacionCredencial.length > 28 ? '11px' :
                    ubicacionCredencial.length > 21 ? '12px' :
                    '14px';

                const actividadCredencial = datosActividad(datosCompletos);
                const posicionCredencial = actividadCredencial.posicion ? ` · #${actividadCredencial.posicion}` : '';
                portal.rank.textContent = `${actividadCredencial.icono} ${actividadCredencial.nivel.toUpperCase()} · ${formatearXP(actividadCredencial.puntos)} XP${posicionCredencial}`;
                portal.rank.style.fontSize = portal.rank.textContent.length > 34 ? '5.8px' : portal.rank.textContent.length > 27 ? '6.4px' : '7px';

                portal.codeDisplay.textContent = "QR DE PERFIL";

                const qrUrl = window.MovidaCredentialQR?.urlFor(data) || '';
                portal.qr.replaceChildren();
                try {
                    if (!qrUrl) throw new Error('No se encontró un identificador público.');
                    portal.qr.appendChild(window.MovidaCredentialQR.makeImage(qrUrl));
                } catch (error) {
                    console.warn('No se pudo generar el QR de membresía:', error);
                    portal.qr.textContent = 'QR no disponible';
                }

                const placeholder = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNDAiIGhlaWdodD0iMzEwIiB2aWV3Qm94PSIwIDAgMjQwIDMxMCI+CjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iYiIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiNlZWY1ZjciLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNkYmU4ZWQiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz4KPHJlY3Qgd2lkdGg9IjI0MCIgaGVpZ2h0PSIzMTAiIHJ4PSIxOCIgZmlsbD0idXJsKCNiKSIvPgo8Y2lyY2xlIGN4PSIxMjAiIGN5PSIxMDUiIHI9IjQ0IiBmaWxsPSIjOWJiMWJkIi8+CjxwYXRoIGQ9Ik00NSAyODBjOC02NSA0Mi05OSA3NS05OXM2NyAzNCA3NSA5OSIgZmlsbD0iIzliYjFiZCIvPgo8Y2lyY2xlIGN4PSIxMjAiIGN5PSIxMDUiIHI9IjU1IiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iNiIgb3BhY2l0eT0iLjciLz4KPHRleHQgeD0iMTIwIiB5PSIyOTgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCxzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iNzAwIiBmaWxsPSIjNjA3ODg3IiBsZXR0ZXItc3BhY2luZz0iMiI+Rk9UTzwvdGV4dD4KPC9zdmc+";
                const fotoOriginal = (data.foto_url || '').toString().trim();

                portal.photo.onerror = null;
                portal.photo.onload = null;
                portal.photo.removeAttribute('src');

                if (fotoOriginal.startsWith('http')) {
                    const candidatos = Array.from(
                        new Set([
                            agregarCacheBuster(getCorsDriveUrl(fotoOriginal)),
                            agregarCacheBuster(transformDriveUrl(fotoOriginal)),
                            agregarCacheBuster(fotoOriginal)
                        ].filter(Boolean))
                    );

                    let indiceFoto = 0;

                    const probarSiguienteFoto = () => {
                        if (indiceFoto >= candidatos.length) {
                            portal.photo.onerror = null;
                            portal.photo.removeAttribute('crossorigin');
                            portal.photo.src = placeholder;
                            return;
                        }

                        const candidato = candidatos[indiceFoto];
                        indiceFoto += 1;

                        /*
                         * Los dos primeros candidatos se intentan con CORS
                         * para que html2canvas pueda incluir la fotografía.
                         * El último se intenta sin crossorigin como respaldo
                         * visual para evitar que la pantalla quede vacía.
                         */
                        if (indiceFoto < candidatos.length) {
                            portal.photo.setAttribute('crossorigin', 'anonymous');
                        } else {
                            portal.photo.removeAttribute('crossorigin');
                        }

                        portal.photo.src = candidato;
                    };

                    portal.photo.onerror = probarSiguienteFoto;
                    portal.photo.onload = () => {
                        portal.photo.style.visibility = 'visible';
                    };

                    portal.photo.style.visibility = 'visible';
                    probarSiguienteFoto();
                } else {
                    portal.photo.removeAttribute('crossorigin');
                    portal.photo.src = placeholder;
                    portal.photo.style.visibility = 'visible';
                }

                cargarFormularioDatos(data);
            };

            // Integración opcional. Reutiliza el mismo DOM y renderizador de la credencial GEO.
            // Nunca recibe un JWT, código de integrante ni contraseña desde Mi Movida.
            if (window.__geoMiMovidaEmbedAllowed === true && window.parent !== window) {
                const mmHubOrigin = 'https://www.movidasst.com';
                const mmExpectedId = new URLSearchParams(window.location.search).get('id') || '';
                const mmIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
                if (mmIdPattern.test(mmExpectedId)) {
                    const mmShell = document.createElement('section');
                    mmShell.id = 'mm-credential-shell';
                    mmShell.setAttribute('aria-label', 'Credencial oficial de GEO');
                    mmShell.innerHTML =
                        '<p class="mm-credential-title">Credencial oficial de integrante</p>' +
                        '<p class="mm-credential-note" id="mm-credential-loading" role="status">Preparando tu credencial en GEO…</p>' +
                        '<div id="mm-credential-viewport"><div id="mm-credential-scale"></div></div>' +
                        '<div id="mm-credential-actions"></div>' +
                        '<p class="mm-credential-note">Credencial original de Directorio GEO · QR verificable.</p>';
                    document.body.appendChild(mmShell);
                    const mmViewport = document.getElementById('mm-credential-viewport');
                    const mmScaled = document.getElementById('mm-credential-scale');
                    const mmLoading = document.getElementById('mm-credential-loading');
                    const mmActions = document.getElementById('mm-credential-actions');
                    const mmResize = () => {
                        const width = Math.min(600, Math.max(260, mmViewport.clientWidth));
                        const scale = width / 600;
                        mmScaled.style.transform = 'scale(' + scale.toFixed(5) + ')';
                        mmViewport.style.height = Math.ceil(380 * scale) + 'px';
                    };
                    window.addEventListener('resize', mmResize, {passive: true});
                    if (typeof ResizeObserver !== 'undefined') {
                        new ResizeObserver(mmResize).observe(mmViewport);
                    }
                    window.addEventListener('message', (event) => {
                        if (event.origin !== mmHubOrigin || event.source !== window.parent) return;
                        const packet = event.data;
                        if (!packet || packet.type !== 'movida-geo-credential-data') return;
                        if (String(packet.public_id || '').toLowerCase() !== mmExpectedId.toLowerCase()) return;
                        const d = packet.credential;
                        if (!d || !mmIdPattern.test(String(d.public_id || '')) ||
                            String(d.public_id).toLowerCase() !== mmExpectedId.toLowerCase()) return;
                        try {
                            // Los datos llegan exclusivamente desde la sesión validada de Mi Movida.
                            // GEO conserva su diseño, QR y función original de descarga.
                            renderCredential(d);
                            currentMemberDNI = null;
                            currentMemberCode = null;
                            currentMemberData = null;
                            mmScaled.appendChild(document.getElementById('credential'));
                            mmActions.appendChild(portal.btnDownload);
                            mmActions.appendChild(portal.downloadStatus);
                            mmLoading.hidden = true;
                            mmResize();
                            window.parent.postMessage(
                                {type:'movida-geo-credential-rendered', public_id:mmExpectedId}, mmHubOrigin
                            );
                        } catch (error) {
                            console.error('Vista GEO para Mi Movida:', error);
                            mmLoading.textContent = 'No se pudo presentar la credencial. Ábrela en Directorio GEO.';
                            window.parent.postMessage(
                                {type:'movida-geo-credential-unavailable', public_id:mmExpectedId}, mmHubOrigin
                            );
                        }
                    });
                    window.parent.postMessage(
                        {type:'movida-geo-credential-ready', public_id:mmExpectedId}, mmHubOrigin
                    );
                }
            }

            const guardarDatosPerfil = async (event) => {
                event.preventDefault();
                setEditorStatus('');

                if (!supabaseClient || !currentMemberDNI || !currentMemberCode) {
                    setEditorStatus('La sesión del integrante no está disponible. Ingresa nuevamente.', 'error');
                    return;
                }

                const edad = Number.parseInt(editor.age.value, 10);
                const paisIso2 = editor.country.value.trim().toUpperCase();
                const paisNombre = nombrePais(paisIso2);
                const esVenezuela = paisIso2 === 'VE';
                const estado = esVenezuela ? editor.state.value.trim() : '';
                const municipioIngresado = editor.municipality.value.trim();
                const municipio = esVenezuela ? obtenerMunicipioCanonico(estado, municipioIngresado) : '';
                const laboral = editor.employment?.value.trim() || '';
                const correo = editor.email.value.trim().toLowerCase();
                const telefonoE164 = editorTelefonoIntl?.getNumber() || '';
                const wasap = telefonoE164.replace(/\D/g, '');
                const mostrarWasap = Boolean(editor.whatsappVisibility?.checked);
                const usuarioIngresado = (editor.whatsappUsername?.value || '').trim().replace(/\s+/g, '');
                const whatsappUsername = usuarioIngresado
                    ? (usuarioIngresado.startsWith('@') ? usuarioIngresado : `@${usuarioIngresado}`)
                    : null;
                const mostrarWhatsappUsername = Boolean(editor.whatsappUsernameVisibility?.checked);
                const linkedinIngresado = editor.linkedin.value.trim();
                const linkedin = normalizarLinkedIn(linkedinIngresado);
                const sitioWeb = normalizarSitioWeb(editor.website.value);
                const grado = editor.degree.value.trim();
                const carreraSeleccionada = editor.career.value.trim();
      const carrera = carreraSeleccionada === 'Otra'
          ? (editor.careerOther?.value || '').trim()
          : carreraSeleccionada;
      const postgradoSeleccionado = editor.postgraduate.value.trim();
      const postgrado = postgradoSeleccionado === '__NONE__' ? '' : postgradoSeleccionado;

      if (carreraSeleccionada === 'Otra' && !carrera) {
          setEditorStatus('Especifica tu carrera o profesión.', 'error');
          editor.careerOther?.focus();
          return;
      }
                const doctorado = editor.doctorate.value.trim();

                if (!Number.isInteger(edad) || edad < 18 || edad > 100) {
                    setEditorStatus('Ingresa una edad válida entre 18 y 100 años.', 'error');
                    editor.age.focus();
                    return;
                }
                if (esVenezuela && !estado) {
                    setEditorStatus('Selecciona el estado de residencia.', 'error');
                    editor.state.focus();
                    return;
                }
                if (esVenezuela && !municipio) {
                    setEditorStatus('Selecciona un municipio válido que pertenezca al estado elegido.', 'error');
                    editor.municipality.focus();
                    return;
                }
                if (
                    ![
                        'Dependiente',
                        'Independiente',
                        'Desempleado'
                    ].includes(laboral)
                ) {
                    setEditorStatus('Selecciona tu situación laboral actual.', 'error');
                    editor.employment?.focus();
                    return;
                }
                if (whatsappUsername && !/^@[A-Za-z0-9._]{3,64}$/.test(whatsappUsername)) {
                    setEditorStatus('El usuario de WhatsApp solo puede contener letras, números, punto o guion bajo.', 'error');
                    editor.whatsappUsername?.focus();
                    return;
                }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
                    setEditorStatus('Ingresa un correo electrónico válido.', 'error');
                    editor.email.focus();
                    return;
                }
                if (!editorTelefonoIntl?.isValidNumber() || !/^\+[1-9]\d{6,14}$/.test(telefonoE164)) {
                    editor.whatsapp.setCustomValidity('Ingresa un número internacional válido.');
                    setEditorStatus('El número de WhatsApp no es válido para el prefijo seleccionado.', 'error');
                    editor.whatsapp.focus();
                    editor.whatsapp.reportValidity();
                    return;
                }
                editor.whatsapp.setCustomValidity('');

                editor.linkedin.setCustomValidity('');
                if (linkedinIngresado && linkedin === null) {
                    editor.linkedin.setCustomValidity('Ingresa un enlace válido de LinkedIn, por ejemplo: https://www.linkedin.com/in/tu-perfil');
                    setEditorStatus('El enlace debe pertenecer a LinkedIn.', 'error');
                    editor.linkedin.focus();
                    editor.linkedin.reportValidity();
                    return;
                }

                editor.website.setCustomValidity('');
                if (sitioWeb === null) {
                    editor.website.setCustomValidity('Ingresa una página válida, por ejemplo: www.tusitioweb.com');
                    setEditorStatus('Revisa el enlace de tu sitio web.', 'error');
                    editor.website.focus();
                    editor.website.reportValidity();
                    return;
                }

                if (!grado) {
                    setEditorStatus('Selecciona el grado de instrucción.', 'error');
                    editor.degree.focus();
                    return;
                }
                if (carrera.length < 2) {
                    setEditorStatus('Ingresa la carrera o profesión.', 'error');
                    editor.career.focus();
                    return;
                }

                manageBtnState(editor.btnSave, true);
                setEditorStatus('Guardando cambios en Supabase...');

                try {
                    const cambiosPermitidos = {
                        edad,
                        pais_iso2: paisIso2,
                        pais_nombre: paisNombre,
                        estado: estado || null,
                        municipio: municipio || null,
                        laboral,
                        correo,
                        wasap,
                        telefono_e164: telefonoE164,
                        telefono_pais_iso2: editorTelefonoIntl.getSelectedCountryData().iso2.toUpperCase(),
                        mostrar_wasap: mostrarWasap,
                        whatsapp_username: whatsappUsername,
                        mostrar_whatsapp_username: mostrarWhatsappUsername,
                        linkedin: linkedin || null,
                        sitio_web: sitioWeb || null,
                        grado,
                        carrera,
                        postgrado: postgrado || null,
                        doctorado: doctorado || null,
                        titulo_obtenido: document.getElementById('academic-titulo_obtenido').value.trim() || null,
                        area_desempeno: document.getElementById('academic-area_desempeno').value.trim() || null,
                        formacion_complementaria: document.getElementById('academic-formacion_complementaria').value.trim() || null,
                        estudios_en_curso: document.getElementById('academic-estudios_en_curso').value.trim() || null,
                        academico_confirmado: document.getElementById('academic-confirmed').checked
                    };
                    const { data: rpcData, error } = await supabaseClient
                        .rpc('actualizar_integrante_internacional', {
                            p_pais_iso2: currentMemberData.pais_iso2 || 'VE',
                            p_documento: currentMemberDNI,
                            p_codigo: currentMemberCode,
                            p_datos: cambiosPermitidos
                        });

                    if (error) throw error;

                    const data =
                        obtenerRegistroRpc(
                            rpcData,
                            'La actualización del perfil'
                        );

                    if (!data) {
                        throw new Error(
                            'La sesión no pudo validarse. Ingresa nuevamente.'
                        );
                    }

                    const actualizado =
                        sincronizarRegistroEnInterfaz(data);

                    renderCredential(actualizado);
                    await refrescarDirectorioPublico();

                    setEditorStatus(
                        'Datos actualizados. Mapa, credencial y métricas sincronizados.',
                        'success'
                    );
                    mostrarNotificacion('Datos actualizados correctamente', 'fa-circle-check');
                } catch (error) {
                    console.error('Error actualizando datos del integrante:', error);
                    setEditorStatus(error?.message || 'No fue posible actualizar los datos.', 'error');
                } finally {
                    manageBtnState(editor.btnSave, false);
                }
            };

            const cambiarCodigoIntegrante = async (event) => {
                event.preventDefault();
                setCodeChangeStatus('');

                if (!supabaseClient || !currentMemberDNI || !currentMemberCode) {
                    setCodeChangeStatus(
                        'La sesión del integrante no está disponible. Ingresa nuevamente.',
                        'error'
                    );
                    return;
                }

                const nuevoCodigo = normalizarCodigoPrivado(codeChange.newCode.value);
                const confirmacion = normalizarCodigoPrivado(codeChange.confirmCode.value);

                codeChange.newCode.value = nuevoCodigo;
                codeChange.confirmCode.value = confirmacion;

                if (!/^[A-Z0-9]{5}$/.test(nuevoCodigo)) {
                    setCodeChangeStatus(
                        'El nuevo código debe contener exactamente 5 letras o números.',
                        'error'
                    );
                    codeChange.newCode.focus();
                    return;
                }

                if (nuevoCodigo !== confirmacion) {
                    setCodeChangeStatus(
                        'La confirmación no coincide con el nuevo código.',
                        'error'
                    );
                    codeChange.confirmCode.focus();
                    return;
                }

                if (nuevoCodigo === String(currentMemberCode).toUpperCase()) {
                    setCodeChangeStatus(
                        'El nuevo código debe ser diferente del código actual.',
                        'error'
                    );
                    codeChange.newCode.focus();
                    return;
                }

                manageBtnState(codeChange.btnSave, true);
                setCodeChangeStatus('Actualizando el código privado...');

                try {
                    const codigoAnterior = currentMemberCode;

                    const { data: rpcData, error } = await supabaseClient
                        .rpc('cambiar_codigo_integrante_internacional', {
                            p_pais_iso2: currentMemberData?.pais_iso2 || 'VE',
                            p_documento: currentMemberDNI,
                            p_codigo_actual: codigoAnterior,
                            p_codigo_nuevo: nuevoCodigo
                        });

                    if (error) throw error;

                    const data =
                        obtenerRegistroRpc(
                            rpcData,
                            'El cambio de código'
                        );

                    if (!data) {
                        throw new Error(
                            'El código actual no pudo validarse.'
                        );
                    }

                    currentMemberCode = nuevoCodigo;
                    portal.code.value = nuevoCodigo;

                    const actualizado = sincronizarRegistroEnInterfaz(data);
                    currentMemberData = actualizado;

                    codeChange.form.reset();
                    establecerVisibilidadCampoCodigo(
                        codeChange.newCode,
                        codeChange.newCodeToggle,
                        false
                    );
                    establecerVisibilidadCampoCodigo(
                        codeChange.confirmCode,
                        codeChange.confirmCodeToggle,
                        false
                    );

                    setCodeChangeStatus(
                        'Código actualizado correctamente. El código anterior ya no permite ingresar.',
                        'success'
                    );
                    mostrarNotificacion(
                        'Código privado actualizado',
                        'fa-key'
                    );
                } catch (error) {
                    console.error('Error cambiando el código del integrante:', error);
                    setCodeChangeStatus(
                        error?.message || 'No fue posible cambiar el código.',
                        'error'
                    );
                } finally {
                    manageBtnState(codeChange.btnSave, false);
                }
            };

            const openCropper = (e) => {
                const file = e.target.files[0]; if(!file) return;
                if (file.size > 5 * 1024 * 1024) { portal.uploadStatus.textContent = 'Archivo muy grande (>5MB).'; return; }
                const reader = new FileReader();
                reader.onload = (ev) => {
                    modal.img.src = ev.target.result; modal.container.style.display = 'flex';
                    requestAnimationFrame(() => { modal.container.classList.remove('invisible', 'opacity-0'); modal.container.querySelector('div').classList.remove('scale-95'); });
                    if(typeof Cropper !== 'undefined') {
                        if(hubCropper) hubCropper.destroy();
                        hubCropper = new Cropper(modal.img, { aspectRatio: 3/4, viewMode: 1, background: false, autoCropArea: 0.9 });
                    } else {
                        portal.uploadStatus.textContent = 'No se cargó Cropper.js.';
                        closeCropper();
                    }
                };
                reader.readAsDataURL(file);
            };

            // ACTUALIZAR FOTO: GOOGLE DRIVE + URL EN SUPABASE
            const blobToBase64 = (blob) => {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();

                    reader.onload = () => {
                        const dataUrl =
                            String(reader.result || '');

                        resolve(
                            dataUrl.split(',')[1] || ''
                        );
                    };

                    reader.onerror = () => {
                        reject(
                            new Error(
                                'No fue posible preparar la fotografía.'
                            )
                        );
                    };

                    reader.readAsDataURL(blob);
                });
            };

            const uploadCropped = () => {
                if (!hubCropper) return;

                manageBtnState(
                    modal.btnSave,
                    true
                );

                portal.uploadStatus.style.color = '';
                portal.uploadStatus.textContent =
                    'Preparando fotografía...';

                hubCropper
                    .getCroppedCanvas({
                        width: 300,
                        height: 400,
                        imageSmoothingEnabled: true,
                        imageSmoothingQuality: 'high'
                    })
                    .toBlob(async (blob) => {
                        const controller =
                            new AbortController();

                        const timeoutId =
                            setTimeout(
                                () => controller.abort(),
                                70000
                            );

                        try {
                            if (!blob) {
                                throw new Error(
                                    'No se pudo preparar la fotografía recortada.'
                                );
                            }

                            portal.uploadStatus.textContent =
                                'Subiendo fotografía a Google Drive...';

                            const fotoBase64 =
                                await blobToBase64(blob);

                            const body =
                                new URLSearchParams({
                                    action:
                                        'upload_member_photo',

                                    cedula:
                                        currentMemberDNI,

                                    documento:
                                        currentMemberDNI,

                                    pais_iso2:
                                        currentMemberData?.pais_iso2 || 'VE',

                                    codigo_integrante:
                                        currentMemberCode,

                                    mime_type:
                                        'image/jpeg',

                                    foto_base64:
                                        fotoBase64
                                });

                            const response =
                                await fetch(
                                    PHOTO_API_URL,
                                    {
                                        method:
                                            'POST',

                                        body:
                                            body,

                                        headers: {
                                            'Content-Type':
                                                'application/x-www-form-urlencoded;charset=UTF-8'
                                        },

                                        redirect:
                                            'follow',

                                        signal:
                                            controller.signal
                                    }
                                );

                            const rawText =
                                await response.text();

                            let result;

                            try {
                                result =
                                    JSON.parse(rawText);
                            } catch (parseError) {
                                throw new Error(
                                    'El servidor devolvió una respuesta no válida.'
                                );
                            }

                            if (
                                !response.ok ||
                                result?.result !== 'success' ||
                                !result?.foto_url
                            ) {
                                throw new Error(
                                    result?.message ||
                                    'No fue posible guardar la fotografía.'
                                );
                            }

                            /*
                             * La API ya guardó la fotografía en Drive
                             * y actualizó foto_url en Supabase.
                             */
                            const actualizado =
                                sincronizarRegistroEnInterfaz({
                                    ...(currentMemberData || {}),
                                    foto_url:
                                        result.foto_url
                                });

                            currentMemberData =
                                actualizado;

                            renderCredential(actualizado);
                            await refrescarDirectorioPublico();

                            portal.uploadStatus.innerHTML =
                                '<span style="color:#166534;font-weight:900">' +
                                '¡Foto actualizada correctamente!' +
                                '</span>';

                            closeCropper();

                        } catch (error) {
                            console.error(
                                'Error actualizando la fotografía:',
                                error
                            );

                            const message =
                                error?.name === 'AbortError'
                                    ? 'La carga tardó demasiado. Revisa tu conexión e intenta nuevamente.'
                                    : (
                                        error?.message ||
                                        'No fue posible actualizar la fotografía.'
                                    );

                            portal.uploadStatus.textContent = message;
                            portal.uploadStatus.style.color = '#be123c';

                        } finally {
                            clearTimeout(timeoutId);

                            manageBtnState(
                                modal.btnSave,
                                false
                            );
                        }
                    }, 'image/jpeg', 0.9);
            };

            const closeCropper = () => {
                modal.container.classList.add('opacity-0'); modal.container.querySelector('div').classList.add('scale-95');
                setTimeout(() => { modal.container.style.display = 'none'; modal.container.classList.add('invisible'); if(hubCropper) hubCropper.destroy(); hubCropper = null; portal.uploadPhoto.value = ''; portal.uploadCamera.value = ''; }, 300);
            };

            const esperarCargaImagen = (img, timeoutMs = 15000) => {
                return new Promise(resolve => {
                    if (!img) {
                        resolve();
                        return;
                    }

                    let terminado = false;

                    const finalizar = () => {
                        if (terminado) return;
                        terminado = true;
                        img.removeEventListener('load', finalizar);
                        img.removeEventListener('error', finalizar);
                        resolve();
                    };

                    if (img.complete && img.naturalWidth > 0) {
                        if (typeof img.decode === 'function') {
                            img.decode().then(finalizar).catch(finalizar);
                        } else {
                            finalizar();
                        }
                        return;
                    }

                    img.addEventListener('load', finalizar, { once: true });
                    img.addEventListener('error', finalizar, { once: true });
                    setTimeout(finalizar, timeoutMs);
                });
            };

            const convertirImagenADataUrl = async (img) => {
                if (!img || !img.src || img.src.startsWith('data:')) return;

                try {
                    let imageUrl = img.src;

                    if (img.id === 'cred-photo' || img.closest('#credential-capture')) {
                        const driveUrl = getCorsDriveUrl(imageUrl);
                        if (driveUrl) imageUrl = driveUrl;
                    }

                    const response = await fetch(imageUrl, {
                        mode: 'cors',
                        cache: 'force-cache'
                    });

                    if (!response.ok) return;

                    const blob = await response.blob();
                    const dataUrl = await new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(reader.result);
                        reader.onerror = reject;
                        reader.readAsDataURL(blob);
                    });

                    img.src = dataUrl;
                    await esperarCargaImagen(img);
                } catch (error) {
                    console.warn(
                        'La imagen se conservará desde su URL original:',
                        error
                    );
                }
            };

            const esperarRecursosCredencial = async (root, convertir = false) => {
                if (!root) return;

                if (document.fonts) {
                    try {
                        await Promise.all([
                            document.fonts.ready,
                            document.fonts.load('900 26px Outfit'),
                            document.fonts.load('900 13px Outfit'),
                            document.fonts.load('900 16px "JetBrains Mono"')
                        ]);
                    } catch (error) {
                        console.warn('Se utilizará la fuente de respaldo.', error);
                    }
                }

                const images = Array.from(root.querySelectorAll('img'));
                await Promise.all(images.map(img => esperarCargaImagen(img)));

                if (convertir) {
                    await Promise.all(
                        images.map(img => convertirImagenADataUrl(img))
                    );
                }

                await new Promise(resolve =>
                    requestAnimationFrame(() =>
                        requestAnimationFrame(resolve)
                    )
                );
            };

            const downloadCred = async (mode) => {
                manageBtnState(portal.btnDownload, true);
                portal.downloadStatus.textContent =
                    'Preparando fotografía, QR y tipografías...';

                let captureNode = null;

                try {
                    if (typeof window.html2canvas !== 'function') {
                        throw new Error('No se cargó html2canvas.');
                    }

                    const source = document.getElementById('credential');
                    if (!source) {
                        throw new Error('No existe el elemento de la credencial.');
                    }

                    await esperarRecursosCredencial(source);
                    const qrImage = source.querySelector('#cred-qr img[data-credential-qr="local"]');
                    if (!qrImage || !qrImage.complete || !qrImage.naturalWidth) {
                        throw new Error('El QR no está listo. Recarga la credencial antes de descargarla.');
                    }

                    captureNode = source.cloneNode(true);
                    captureNode.id = 'credential-capture';
                    captureNode.setAttribute('aria-hidden', 'true');

                    Object.assign(captureNode.style, {
                        position: 'fixed',
                        left: '-10000px',
                        top: '0',
                        width: '600px',
                        height: '380px',
                        minWidth: '600px',
                        minHeight: '380px',
                        margin: '0',
                        transform: 'none',
                        boxShadow: 'none',
                        zIndex: '-9999',
                        pointerEvents: 'none'
                    });

                    document.body.appendChild(captureNode);

                    portal.downloadStatus.textContent =
                        'Generando imagen en alta calidad...';

                    await esperarRecursosCredencial(captureNode, true);

                    const canvas = await window.html2canvas(captureNode, {
                        scale: window.matchMedia('(max-width: 820px)').matches ? 2 : 4,
                        useCORS: true,
                        allowTaint: false,
                        backgroundColor: '#fbfdff',
                        width: 600,
                        height: 380,
                        scrollX: 0,
                        scrollY: 0,
                        windowWidth: 1200,
                        windowHeight: 800,
                        imageTimeout: 18000,
                        logging: false,
                        removeContainer: true
                    });

                    const blob = await new Promise((resolve, reject) => {
                        canvas.toBlob(
                            result => result
                                ? resolve(result)
                                : reject(
                                    new Error('No se pudo crear el archivo PNG.')
                                ),
                            'image/png',
                            1
                        );
                    });

                    if(mode==="pdf"){Geo.printDoc("Credencial de integrante",'<img alt="Credencial" src="'+canvas.toDataURL("image/png")+'">');portal.downloadStatus.textContent="Selecciona Guardar como PDF en la impresión.";return}
                    const objectUrl = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.download =
                        'Credencial_MovidaSST.png';
                    link.href = objectUrl;
                    document.body.appendChild(link);
                    link.click();
                    link.remove();

                    setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);

                    portal.downloadStatus.textContent =
                        '¡Credencial descargada en alta calidad!';
                } catch (error) {
                    console.error(error);
                    portal.downloadStatus.textContent =
                        `No se pudo generar la imagen: ${error.message || error}`;
                } finally {
                    if (captureNode && captureNode.isConnected) {
                        captureNode.remove();
                    }
                    manageBtnState(portal.btnDownload, false);
                }
            };

            // BUSCADOR VALIDADOR MEDIANTE FUNCIÓN SEGURA
            const searchValidator = async (
                query,
                opciones = {}
            ) => {
                const cedulaConsulta = String(query || '').trim().toUpperCase();
                const esPublicId = /^[0-9A-F-]{36}$/.test(cedulaConsulta);
                const paisConsulta = new URL(window.location.href).searchParams.get('pais') || validator.country?.value || 'VE';

                const {
                    reintentos = 2,
                    automatico = false
                } = opciones;

                validator.idleState.classList.add(
                    'hidden'
                );

                limpiarErrorVerificador();

                if (!esPublicId && !/^[0-9]{3,32}$/.test(cedulaConsulta)) {
                    establecerErrorVerificador(
                        'Documento inválido',
                        'Ingresa un documento usando solamente números.'
                    );

                    return false;
                }

                if (
                    !supabaseClient ||
                    typeof supabaseClient.rpc !== 'function'
                ) {
                    establecerErrorVerificador(
                        'Servicio no disponible',
                        'No fue posible iniciar la conexión con la base oficial. Recarga la página e intenta nuevamente.'
                    );

                    return false;
                }

                manageBtnState(
                    validator.btnSubmit,
                    true
                );

                try {
                    let ultimoError = null;

                    for (
                        let intento = 0;
                        intento <= reintentos;
                        intento += 1
                    ) {
                        const {
                            data: rpcData,
                            error
                        } = await supabaseClient
                            .rpc(
                                'verificar_credencial_internacional',
                                {
                                    p_consulta: cedulaConsulta,
                                    p_pais_iso2: paisConsulta
                                }
                            );

                        if (!error) {
                            const data =
                                obtenerRegistroRpc(
                                    rpcData,
                                    'El verificador'
                                );

                            if (data) {
                                currentValidatorData =
                                    data;

                                // Un QR antiguo abre el mismo perfil permanente, tras consultar el registro.
                                // El verificador manual y la credencial incrustada conservan su flujo original.
                                const qrSlug = String(data.profile_slug || '').trim();
                                const qrParams = new URL(window.location.href).searchParams;
                                const legacyQr = automatico && esPublicId &&
                                    qrParams.has('id') && qrParams.get('validar') !== '1' &&
                                    !qrParams.has('embed') && window.__geoMiMovidaEmbedAllowed !== true;
                                if (legacyQr && qrSlug.length <= 134 && /^[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+)?$/.test(qrSlug)) {
                                    window.location.replace('https://directorio.movidasst.com/?p=' + encodeURIComponent(qrSlug));
                                    return true;
                                }

                                renderValidator(data);
                                changeView(
                                    views.valResult
                                );

                                return true;
                            }

                            establecerErrorVerificador(
                                'No Encontrado',
                                'La cédula consultada no existe en la base de datos oficial.'
                            );

                            return false;
                        }

                        ultimoError = error;

                        const esReintentable =
                            error.code === 'PGRST202' ||
                            error.code === 'PGRST301' ||
                            /schema cache|fetch|network|timeout/i
                                .test(
                                    String(
                                        error.message || ''
                                    )
                                );

                        if (
                            !esReintentable ||
                            intento === reintentos
                        ) {
                            break;
                        }

                        await esperar(
                            450 * (intento + 1)
                        );
                    }

                    throw ultimoError ||
                        new Error(
                            'No se recibió respuesta del verificador.'
                        );

                } catch (error) {
                    console.error(
                        'Error en la verificación pública:',
                        error
                    );

                    const codigo =
                        error && error.code
                            ? ` (${error.code})`
                            : '';

                    establecerErrorVerificador(
                        'Error de verificación',
                        `No fue posible consultar la base oficial${codigo}. Recarga la página e intenta nuevamente.`
                    );

                    /*
                     * En una apertura automática nunca debe confundirse
                     * un error técnico con una credencial inexistente.
                     */
                    if (automatico) {
                        validator.input.value =
                            cedulaConsulta;
                    }

                    return false;

                } finally {
                    manageBtnState(
                        validator.btnSubmit,
                        false
                    );
                }
            };

            const renderValidator = (d) => {
                validator.nombres.textContent = d.nombres || "N/A";
                validator.apellidos.textContent = d.apellidos || "";
                
                if (validator.cedula) validator.cedula.textContent = (d.documento || d.cedula || '').toString();
                
                validator.grado.textContent = d.grado || '-';
                validator.carrera.textContent = d.carrera || '-';
                validator.ubicacion.textContent = ubicacionIntegrante(d, true);

                let fotoData = d.foto_url || d.foto || '';
                
                if(fotoData && fotoData.includes('http')) {
                    const cacheBuster = `?t=${new Date().getTime()}`;
                    validator.photo.crossOrigin = "anonymous";
                    
                    validator.photo.src = getCorsDriveUrl(fotoData) + cacheBuster;
                    validator.photo.onload = () => { validator.photo.classList.remove('hidden'); validator.photoPlaceholder.classList.add('hidden'); };
                    
                    validator.photo.onerror = () => { 
                        validator.photo.src = transformDriveUrl(fotoData) + cacheBuster;
                        validator.photo.onerror = () => { validator.photo.classList.add('hidden'); validator.photoPlaceholder.classList.remove('hidden'); };
                    };
                } else {
                    validator.photo.classList.add('hidden'); validator.photoPlaceholder.classList.remove('hidden');
                }

                let w = (d.telefono_e164 || d.wasap || d.whatsapp || d.telefono || d.celular || '').toString().replace(/\D/g, '');
                validator.btnChat.href = w ? `https://wa.me/${w}` : '#';
                validator.btnChat.classList.toggle('pointer-events-none', !w);
                validator.btnChat.classList.toggle('opacity-50', !w);

                const coords = coordenadasIntegrante(d) || coordenadasPaises.VE;
                const latLng = [coords.lat, coords.lng];
                
                if(!valMapInstance) {
                    valMapInstance = L.map('valStateMap', { zoomControl: false, attributionControl: true, minZoom:2, maxZoom:19 }).setView(latLng, (d.pais_iso2 || 'VE') === 'VE' ? 7 : 4);
                    geoBaseMap(valMapInstance);
                    valMarkerInstance = L.circleMarker(latLng, { color: '#007b85', fillColor: '#007b85', fillOpacity: 0.4, radius: 12 }).addTo(valMapInstance);
                } else {
                    valMapInstance.setView(latLng, (d.pais_iso2 || 'VE') === 'VE' ? 7 : 4);
                    valMarkerInstance.setLatLng(latLng);
                }
            };

            tabs.btnPortal.addEventListener('click', () => switchHubTab('portal'));
            tabs.btnValidador.addEventListener('click', () => switchHubTab('validator'));

            document.querySelectorAll('.btn-volver').forEach(btn => {
                btn.addEventListener('click', () => {
                    changeView(views.home);
                    portal.dni.value = ''; portal.code.value = ''; portal.error.textContent = ''; portal.uploadStatus.textContent = '';
                    GeoAccount.logout(); currentMemberDNI = null; currentMemberCode = null; currentMemberData = null;
                    servicesEditor?.reset();
                    cvEditor?.reset();
                    if (editor.form) editor.form.reset();
                    setEditorStatus('');
                    if (codeChange.form) codeChange.form.reset();
                    setCodeChangeStatus('');
                    establecerVisibilidadCampoCodigo(codeChange.newCode, codeChange.newCodeToggle, false);
                    establecerVisibilidadCampoCodigo(codeChange.confirmCode, codeChange.confirmCodeToggle, false);
                    establecerVisibilidadCodigo(false);
                    validator.input.value = ''; validator.idleState.classList.remove('hidden'); validator.errorState.classList.add('hidden');
                });
            });

            validator.btnSubmit.addEventListener('click', () => {
                const q = validator.input.value.replace(/\D/g, '');
                validator.input.value = q.slice(0, 32);
                searchValidator(validator.input.value);
            });

            validator.input.addEventListener('keypress', (e) => { if(e.key === 'Enter') validator.btnSubmit.click(); });
            validator.input.addEventListener('input', function() {
                this.value = this.value.replace(/\D/g, '').slice(0, 32);
            });

            validator.btnShare.addEventListener('click', () => {
                if(!currentValidatorData) return;
                const cedulaVerificacion = (currentValidatorData.documento || currentValidatorData.cedula || '')
                    .toString().replace(/\D/g, '');
                const urlVerificacion =
                    construirUrlVerificacion(
                        cedulaVerificacion
                    );

                const text = `*Credencial Auténtica - Movida SST Plus* 🛡️\n👤 ${currentValidatorData.nombres} ${currentValidatorData.apellidos}\n📍 ${currentValidatorData.estado}\n💼 ${currentValidatorData.carrera}\n🔗 Valida aquí: ${urlVerificacion}`;
                window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
            });

            portal.btnSubmit.addEventListener('click', loginPortal);

            recovery.openButton?.addEventListener(
                'click',
                openRecoveryModal
            );

            recovery.closeButton?.addEventListener(
                'click',
                closeRecoveryModal
            );

            recovery.form?.addEventListener(
                'submit',
                enviarRecuperacion
            );

            recovery.dni?.addEventListener(
                'input',
                () => {
                    recovery.dni.value =
                        recovery.dni.value
                            .replace(/\D/g, '')
                            .slice(0, 12);
                }
            );

            recovery.modal?.addEventListener(
                'click',
                event => {
                    if (
                        event.target ===
                        recovery.modal
                    ) {
                        closeRecoveryModal();
                    }
                }
            );

            document.addEventListener(
                'keydown',
                event => {
                    if (
                        event.key === 'Escape' &&
                        recovery.modal &&
                        !recovery.modal.classList.contains(
                            'hidden'
                        )
                    ) {
                        closeRecoveryModal();
                    }
                }
            );
            if (editor.career) {
      editor.career.addEventListener('change', function () {
          if (!editor.careerOther) return;
          const usarOtra = editor.career.value === 'Otra';
          editor.careerOther.hidden = !usarOtra;
          editor.careerOther.required = usarOtra;
          if (!usarOtra) editor.careerOther.value = '';
          if (usarOtra) editor.careerOther.focus();
      });
  }
  editor.website?.addEventListener('input', () => editor.website.setCustomValidity(''));
  if (editor.form) editor.form.addEventListener('submit', guardarDatosPerfil);
            if (codeChange.form) codeChange.form.addEventListener('submit', cambiarCodigoIntegrante);

            [codeChange.newCode, codeChange.confirmCode].forEach(input => {
                if (!input) return;
                input.addEventListener('input', function () {
                    this.value = normalizarCodigoPrivado(this.value);
                    this.setCustomValidity('');
                    setCodeChangeStatus('');
                });
            });

            if (codeChange.newCodeToggle) {
                codeChange.newCodeToggle.addEventListener('click', () => {
                    const mostrar = codeChange.newCode.type === 'password';
                    establecerVisibilidadCampoCodigo(
                        codeChange.newCode,
                        codeChange.newCodeToggle,
                        mostrar
                    );
                    codeChange.newCode.focus();
                    const cursor = codeChange.newCode.value.length;
                    codeChange.newCode.setSelectionRange(cursor, cursor);
                });
            }

            if (codeChange.confirmCodeToggle) {
                codeChange.confirmCodeToggle.addEventListener('click', () => {
                    const mostrar = codeChange.confirmCode.type === 'password';
                    establecerVisibilidadCampoCodigo(
                        codeChange.confirmCode,
                        codeChange.confirmCodeToggle,
                        mostrar
                    );
                    codeChange.confirmCode.focus();
                    const cursor = codeChange.confirmCode.value.length;
                    codeChange.confirmCode.setSelectionRange(cursor, cursor);
                });
            }

            establecerVisibilidadCampoCodigo(
                codeChange.newCode,
                codeChange.newCodeToggle,
                false
            );
            establecerVisibilidadCampoCodigo(
                codeChange.confirmCode,
                codeChange.confirmCodeToggle,
                false
            );
            if (editor.state) editor.state.addEventListener('change', () => {
                // Cambiar de estado siempre reinicia el municipio. Nunca se conserva
                // un municipio de la entidad anterior.
                actualizarSugerenciasMunicipioEditor(editor.state.value, '');
                if (editor.municipality) editor.municipality.setCustomValidity('');
                setEditorStatus('');
            });
            if (editor.country) editor.country.addEventListener('change', () => {
                const esVenezuela = editor.country.value === 'VE';
                document.getElementById('member-state-field')?.classList.toggle('hidden', !esVenezuela);
                document.getElementById('member-municipality-field')?.classList.toggle('hidden', !esVenezuela);
                editor.state.required = esVenezuela;
                editor.municipality.required = esVenezuela;
                if (!esVenezuela) { editor.state.value = ''; actualizarSugerenciasMunicipioEditor('', ''); }
                editorTelefonoIntl?.setCountry(editor.country.value.toLowerCase());
                setEditorStatus('');
            });
            if (editor.whatsappUsernameVisibility) {
                editor.whatsappUsernameVisibility.addEventListener('change', () => {
                    actualizarTextoPrivacidadUsuario();
                    setEditorStatus('');
                });
                actualizarTextoPrivacidadUsuario();
            }
            if (editor.whatsappVisibility) {
                editor.whatsappVisibility.addEventListener('change', () => {
                    actualizarTextoPrivacidadWasap();
                    setEditorStatus('');
                });
                actualizarTextoPrivacidadWasap();
            }

            if (editor.whatsapp) {
                editor.whatsapp.addEventListener('input', function () {
                    this.setCustomValidity('');
                    setEditorStatus('');
                });
                editor.whatsapp.addEventListener('blur', function () {
                    if (this.value && !editorTelefonoIntl?.isValidNumber()) {
                        this.setCustomValidity('Ingresa un número internacional válido.');
                    } else {
                        this.setCustomValidity('');
                    }
                });
            }
            portal.uploadPhoto.addEventListener('change', openCropper);
            portal.uploadCamera.addEventListener('change', openCropper);
            modal.btnSave.addEventListener('click', uploadCropped);
            modal.btnCancel.addEventListener('click', closeCropper);
            document.addEventListener("geo-print-credential",()=>downloadCred("pdf"));
            portal.btnDownload.addEventListener('click', downloadCred);
            portal.btnWaGroup.addEventListener('click', () => window.open("https://whatsapp.com/channel/0029Va0mlH5Jf05mrcCz8r3e", '_blank'));
            portal.dni.addEventListener('keypress', (e) => { if(e.key === 'Enter') loginPortal(); });
            portal.code.addEventListener('keypress', (e) => { if(e.key === 'Enter') loginPortal(); });

            const procesarVerificacionAutomatica = async () => {
                const cedulaVerificacion =
                    obtenerCedulaVerificacionDesdeUrl();

                if (!cedulaVerificacion || cedulaVerificacion.length < 3) {
                    return;
                }

                switchTab('credencial-view');
                switchHubTab('validator');
                validator.input.value = cedulaVerificacion;

                /*
                 * El módulo de credenciales se inicia antes que Supabase.
                 * Esperamos silenciosamente para evitar mostrar un falso
                 * “No encontrado” durante la carga inicial.
                 */
                validator.errorState.classList.add('hidden');
                validator.idleState.classList.add('hidden');
                manageBtnState(validator.btnSubmit, true);

                const supabaseDisponible = await esperarHasta(
                    () => Boolean(
                        supabaseClient &&
                        typeof supabaseClient.rpc === 'function'
                    ),
                    10000,
                    100
                );

                manageBtnState(validator.btnSubmit, false);

                if (!supabaseDisponible) {
                    /*
                     * No se muestra “No encontrado”, porque todavía no hubo
                     * una respuesta válida de la base de datos.
                     */
                    validator.errorState.classList.add('hidden');
                    validator.idleState.classList.remove('hidden');
                    return;
                }

                await searchValidator(
                    cedulaVerificacion,
                    {
                        reintentos: 3,
                        automatico: true
                    }
                );
            };

            procesarVerificacionAutomatica().catch(error => {
                console.error(
                    'No se pudo ejecutar la verificación automática:',
                    error
                );

                validator.errorState.classList.add('hidden');
                validator.idleState.classList.remove('hidden');
                manageBtnState(validator.btnSubmit, false);
            });
        } 

