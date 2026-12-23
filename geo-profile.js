        function abrirPerfil(itemStr) {
            const item = JSON.parse(decodeURIComponent(itemStr));
if(!item.__full)return Geo.open(item.profile_slug);
            const paisPerfilIso2 = String(item.pais_iso2 || 'VE').trim().toUpperCase();
            const banderaPerfil = banderaPais(paisPerfilIso2);
            const imgUrl=Geo.photo(item.foto_url||item.foto||item.Foto||item.FOTO,480);
            const initial=Geo.initials(item._nombre_completo);
            let email = item.correo || item.Correo || item.CORREO || '';
            const actividadPerfil = datosActividad(item);

            const limpiarDetalleAcademico = valor => {
                const texto = String(valor || '').trim();
                const normalizado = normalizarTextoMetrica(texto);

                if (
                    !normalizado ||
                    [
                        'ninguno',
                        'ninguno / no aplica',
                        'no aplica',
                        'n/a',
                        'na',
                        'sin especificar',
                        'no informado'
                    ].includes(normalizado)
                ) {
                    return '';
                }

                return texto;
            };

            const postgradoDetalle = limpiarDetalleAcademico(
                item.postgrado ||
                item.Postgrado ||
                item.POSTGRADO
            );

            const doctoradoDetalle = limpiarDetalleAcademico(
                item.doctorado ||
                item.Doctorado ||
                item.DOCTORADO
            );

            const formacionAvanzadaHTML = [
                postgradoDetalle
                    ? `
                        <div class="flex items-start gap-2.5 rounded-xl border border-teal-100 bg-teal-50/70 px-3 py-2.5">
                            <i class="fa-solid fa-award mt-0.5 w-4 shrink-0 text-center text-movida-teal"></i>
                            <div class="min-w-0">
                                <span class="block text-[9px] font-black uppercase tracking-[0.12em] text-movida-teal">
                                    Postgrado
                                </span>
                                <span class="mt-0.5 block text-[11px] font-bold leading-snug text-slate-700">
                                    ${escapeHTML(postgradoDetalle)}
                                </span>
                            </div>
                        </div>
                    `
                    : '',

                doctoradoDetalle
                    ? `
                        <div class="flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50/80 px-3 py-2.5">
                            <i class="fa-solid fa-microscope mt-0.5 w-4 shrink-0 text-center text-amber-600"></i>
                            <div class="min-w-0">
                                <span class="block text-[9px] font-black uppercase tracking-[0.12em] text-amber-700">
                                    Doctorado / postdoctorado
                                </span>
                                <span class="mt-0.5 block text-[11px] font-bold leading-snug text-slate-700">
                                    ${escapeHTML(doctoradoDetalle)}
                                </span>
                            </div>
                        </div>
                    `
                    : ''
            ].filter(Boolean).join('');

            let html = `
                <div class="px-6 pt-4 pb-2 relative participant-profile">
                    <div class="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-4"></div>
                    <button onclick="cerrarTodosLosPaneles()" class="absolute top-4 right-6 w-8 h-8 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center active:scale-95 profile-close-btn"><i class="fa-solid fa-times"></i></button>
                    <div class="h-1.5 w-full rounded-full overflow-hidden mb-4 bg-gradient-to-r from-movida-navy via-movida-teal to-movida-green"></div>
                    <div class="geo-identity">
                        <div class="participant-avatar">
                            <span aria-hidden="true">${escapeHTML(initial)}</span>
                            ${imgUrl ? `<img src="${escapeHTML(imgUrl)}" alt="Foto de ${escapeHTML(item._nombre_completo)}" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
                        </div>
                        <div class="geo-name">
                            <h2 class="text-lg font-black text-movida-navy truncate leading-tight flex items-center gap-1.5">${escapeHTML(item._nombre_completo)} <span class="text-sm" title="${escapeHTML(nombrePais(paisPerfilIso2))}">${banderaPerfil}</span></h2>
                            <p class="text-xs font-bold text-slate-500 truncate mt-0.5">${escapeHTML(item._profesion_clean)}</p>
                            <p class="text-[10px] font-black text-movida-teal uppercase tracking-wide mt-0.5">${item._nivel_acad}</p>
                        </div>
                    </div>
                    <div class="space-y-2 mb-4">
                        <p class="text-xs text-slate-600 font-medium flex items-center"><i class="fa-solid fa-location-dot text-slate-400 w-5 text-center mr-2 text-sm"></i> ${escapeHTML(ubicacionIntegrante(item, true))}</p>
                        <p class="text-xs text-slate-600 font-medium flex items-center"><i class="fa-solid fa-briefcase text-slate-400 w-5 text-center mr-2 text-sm"></i> ${item._laboral_clean === 'Buscando' ? 'Buscando Oportunidades' : escapeHTML(item._laboral_clean || '')}</p>
                    </div>
<div id="geo-detail" class="geo"></div>
                    <div data-geo-profile-section="servicios">${window.MovidaServices?.profileHTML(item) || ''}</div>
                    <div data-geo-profile-section="cv">${window.MovidaCV?.profileHTML(item) || ''}</div>
                    <div data-geo-profile-section="formacion">${(()=>{const a=window.MovidaAcademico.summary(item);return '<section class="mb-4 rounded-xl border border-teal-100 bg-teal-50/50 p-3"><h3 class="font-bold text-sm text-movida-teal">Formación declarada</h3>'+[['Carrera o área de formación',a.career],['Título principal',a.title],['Otros títulos',item.titulos_declarados?.slice(1).join(' · ')],['Declaración',a.confirmed?'Confirmada por el integrante · Sin verificación documental':'Pendiente de confirmación'],['Nivel académico',a.level],['Postgrado',a.posts.join(' · ')||a.postgrado],['Doctorado / postdoctorado',a.doctorado],['Área de desempeño',a.area],['Formación complementaria',a.complementaria],['Estudios en curso',a.enCurso]].filter(x=>x[1]).map(x=>'<p class="text-xs mt-1"><strong>'+escapeHTML(x[0])+':</strong> '+escapeHTML(x[1])+'</p>').join('')+'</section>';})()}
                    ${formacionAvanzadaHTML
                        ? `
                            <div class="mb-5 grid grid-cols-1 gap-2">
                                ${formacionAvanzadaHTML}
                            </div>
                        `
                        : ''
                    }

                    </div>
                    <section class="member-contact-panel member-contact-feature" aria-labelledby="member-contact-title">
                        <div class="member-contact-heading">
                            <span class="member-contact-icon"><i class="fa-solid fa-comments" aria-hidden="true"></i></span>
                            <div><span class="member-contact-overline">Contacto profesional</span><h3 id="member-contact-title">Contáctame</h3><p>Elige cómo quieres comunicarte conmigo.</p></div>
                        </div>

                    ${item.whatsapp_username
                        ? `<button id="profile-whatsapp-username" type="button" data-username="${escapeHTML(item.whatsapp_username)}" class="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-black text-emerald-800 transition-colors active:scale-[.99]" title="Toca para copiar el usuario de WhatsApp" aria-label="Copiar usuario de WhatsApp ${item.whatsapp_username}"><i class="fa-brands fa-whatsapp"></i><span>${item.whatsapp_username}</span><i class="fa-regular fa-copy text-xs opacity-70"></i></button>`
                        : ''
                    }

                    <div class="w-full flex gap-2 profile-contact-grid">
                        ${(() => {
                            let phone = item.telefono_e164 || item.wasap || item.Wasap || item.WASAP || item.whatsapp || item.WhatsApp || item.telefono || item.Telefono || item.celular || item.Celular || '';
                            let linkLd = item.linkedin || item.Linkedin || item.LINKEDIN || item.LinkedIn || '';
                            const sitioWeb = normalizarSitioWeb(item.sitio_web);
                            let btns = '';
                            if (email) btns += `<a href="mailto:${escapeHTML(email)}" class="flex-1 flex items-center justify-center gap-1.5 bg-movida-navy hover:bg-movida-teal text-white font-bold py-3 rounded-xl shadow-md transition-colors active:scale-95 text-[11px] sm:text-xs profile-contact-btn profile-contact-email"><i class="fa-solid fa-envelope text-base"></i> Correo</a>`;
                            if (phone) {
                                let num = phone.toString().replace(/\D/g, ''); 
                                btns += `<a href="https://wa.me/${num}" target="_blank" rel="noopener noreferrer" class="flex-1 flex items-center justify-center gap-1.5 bg-[#25D366] text-white font-bold py-3 rounded-xl shadow-md transition-colors active:scale-95 text-[11px] sm:text-xs profile-contact-btn profile-contact-whatsapp"><i class="fa-brands fa-whatsapp text-base"></i> WhatsApp</a>`;
                            }
                            if (linkLd && linkLd.trim() !== '') {
                                let href = linkLd.trim().startsWith('http') ? linkLd.trim() : 'https://' + linkLd.trim();
                                btns += `<a href="${escapeHTML(Geo.link(href))}" target="_blank" rel="noopener noreferrer" class="flex-1 flex items-center justify-center gap-1.5 bg-[#0A66C2] text-white font-bold py-3 rounded-xl shadow-md transition-colors active:scale-95 text-[11px] sm:text-xs profile-contact-btn profile-contact-linkedin"><i class="fa-brands fa-linkedin-in text-base"></i> LinkedIn</a>`;
                            } else {
                                btns += `<div class="flex-1 flex items-center justify-center gap-1.5 bg-slate-50 text-slate-400 font-bold py-3 rounded-xl border border-slate-200 text-[11px] sm:text-xs shadow-sm cursor-not-allowed profile-contact-btn profile-contact-disabled"><i class="fa-brands fa-linkedin-in text-base text-slate-300"></i> LinkedIn</div>`;
                            }
                            if (sitioWeb) btns += `<a href="${escapeHTML(sitioWeb)}" target="_blank" rel="noopener noreferrer nofollow" class="flex-1 flex items-center justify-center gap-1.5 font-bold py-3 rounded-xl text-[11px] sm:text-xs profile-contact-btn profile-contact-website"><i class="fa-solid fa-globe text-base" aria-hidden="true"></i> Sitio web</a>`;
                            return btns;
                        })()}
                    </div>
                    </section>
                    <div id="public-profile-share"></div>
<div class="geo-activity" ${item.actividad_oculta?"hidden":""}>                    <div class="mb-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-teal-50 p-4 shadow-sm">
                        <div class="flex items-start justify-between gap-3">
                            <div>
                                <p class="text-[9px] font-black uppercase tracking-[0.16em] text-amber-700">Actividad en La Movida SST</p>
                                <div class="mt-1 flex items-center gap-2">
                                    <span class="text-2xl leading-none">${escapeHTML(actividadPerfil.icono)}</span>
                                    <div>
                                        <p class="text-sm font-black text-movida-navy leading-tight">${escapeHTML(actividadPerfil.nivel)}</p>
                                        <p class="text-[10px] font-bold text-slate-500">Participación acumulada</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="mt-3 grid grid-cols-3 gap-2">
                            <div class="rounded-xl border border-white bg-white/85 px-2 py-2.5 text-center shadow-sm">
                                <p class="text-[9px] font-black uppercase tracking-wide text-slate-400">XP acumulados</p>
                                <p class="mt-0.5 text-sm font-black text-movida-navy">${formatearXP(actividadPerfil.puntos)} <span class="text-[9px] text-movida-teal">XP</span></p>
                            </div>
                            <div class="rounded-xl border border-white bg-white/85 px-2 py-2.5 text-center shadow-sm">
                                <p class="text-[9px] font-black uppercase tracking-wide text-slate-400">Posición</p>
                                <p class="mt-0.5 text-sm font-black text-movida-navy">${actividadPerfil.posicion ? `#${actividadPerfil.posicion}` : '—'}</p>
                            </div>
                            <div class="rounded-xl border border-white bg-white/85 px-2 py-2.5 text-center shadow-sm">
                                <p class="text-[9px] font-black uppercase tracking-wide text-slate-400">Estudios</p>
                                <p class="mt-0.5 text-sm font-black text-movida-navy">${actividadPerfil.estudios}</p>
                            </div>
                        </div>

                        <p class="mt-3 text-[9px] leading-relaxed text-slate-500">
                            Refleja participación acumulada en estudios, actividades y aportes dentro de La Movida SST. Los nuevos XP se suman automáticamente; no existe un techo de puntos. No constituye una evaluación de competencia profesional.
                        </p>
                        <a href="https://estudia.movidasst.com/#/mispuntos" target="_blank" rel="noopener noreferrer" class="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-movida-navy px-3 py-2.5 text-[10px] font-black text-white shadow-sm active:scale-[.99]">
                            <i class="fa-solid fa-ranking-star text-amber-300"></i> Ver ranking y consultar mis puntos
                        </a>
                    </div>
</div>                </div>`;
            
            document.getElementById('profile-sheet-content').innerHTML = html;
            window.MovidaProfileShare?.mount(document.getElementById('public-profile-share'),item);
Geo.detail(item);

            const usernameButton = document.getElementById('profile-whatsapp-username');
            if (usernameButton) {
                usernameButton.addEventListener('click', async () => {
                    const username = usernameButton.dataset.username || '';
                    if (!username) return;

                    try {
                        await navigator.clipboard.writeText(username);
                        const originalHTML = usernameButton.innerHTML;
                        usernameButton.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>Usuario copiado</span>';
                        usernameButton.setAttribute('aria-label', 'Usuario de WhatsApp copiado');
                        setTimeout(() => {
                            usernameButton.innerHTML = originalHTML;
                            usernameButton.setAttribute('aria-label', `Copiar usuario de WhatsApp ${username}`);
                        }, 1800);
                    } catch (error) {
                        console.warn('No se pudo copiar el usuario de WhatsApp:', error);
                    }
                });
            }

            document.getElementById('ui-backdrop').classList.remove('hidden');
            window.geoProfileTimer=setTimeout(() => { document.getElementById('ui-backdrop').classList.remove('opacity-0'); document.getElementById('profile-sheet').classList.remove('translate-y-full'); }, 10);
            
            const baseCoords = coordenadasIntegrante(item);
            if (baseCoords && map && location.hash==='#/mapa') {
                const zoom = String(item.pais_iso2 || 'VE').toUpperCase() === 'VE' ? 8 : 5;
                map.setView([baseCoords.lat, baseCoords.lng], zoom, {animate: true, duration: 0.8});
            }
        }

