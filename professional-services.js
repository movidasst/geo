(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modes = {presencial:'Presencial', virtual:'A distancia', ambas:'Presencial y a distancia'};
  let catalogPromise;
  async function catalog(rpc) {
    if (!catalogPromise) catalogPromise = rpc('catalogo_servicios_sst', {}).then(({data,error}) => {
      if (error) throw error;
      if (!Array.isArray(data) || !data.length) throw Error('No se pudo cargar el catálogo de servicios.');
      return data;
    }).catch(error => { catalogPromise = null; throw error; });
    return catalogPromise;
  }
  function profileHTML(item) {
    const s = item?.servicios_profesionales;
    const categories = Array.isArray(s?.categorias) ? s.categorias : [];
    if (!categories.length) return '<section class="sst-services-panel"><h3>Servicios que ofrece</h3><p class="sst-services-muted">Este integrante aún no tiene servicios publicados.</p></section>';
    return '<section class="sst-services-panel"><span class="sst-services-eyebrow">SERVICIOS PROFESIONALES</span><h3>Servicios que ofrece</h3><ul class="sst-services-tags">'+categories.map(c=>'<li>'+esc(c.nombre)+'</li>').join('')+'</ul>'+
      (s.descripcion?'<p class="sst-services-description">'+esc(s.descripcion)+'</p>':'')+
      '<dl class="sst-services-meta">'+(modes[s.modalidad]?'<div><dt>Modalidad</dt><dd>'+esc(modes[s.modalidad])+'</dd></div>':'')+
      (s.zona_atencion?'<div><dt>Zona de atención</dt><dd>'+esc(s.zona_atencion)+'</dd></div>':'')+'</dl><p class="sst-services-muted">Servicios declarados por el integrante.</p></section>';
  }
  function matches(item, code) {
    if (!code || code === 'todos') return true;
    if (code === '__cv') return !!item?.curriculum?.token;
    const categories = item?.servicios_profesionales?.categorias;
    return Array.isArray(categories) && categories.length > 0 && (code === '__ofrece' || categories.some(c=>c.codigo === code));
  }
  async function initFilters(rpc) {
    const select = document.getElementById('filtro-servicio');
    if (!select) return;
    try {
      const rows = await catalog(rpc), previous = select.value;
      select.innerHTML = '<option value="todos">Todos los profesionales</option><option value="__ofrece">Con servicios publicados</option><option value="__cv">Con currículum publicado</option>'+rows.map(c=>'<option value="'+esc(c.codigo)+'">'+esc(c.nombre)+'</option>').join('');
      if ([...select.options].some(o=>o.value===previous)) select.value = previous;
      select.removeAttribute('data-load-error');
    } catch { select.dataset.loadError = 'true'; }
  }
  function createEditor({mount, rpc, onSaved}) {
    if (!mount) return {load(){},reset(){}};
    let generation = 0, version = 0;
    const status = (text, error=false) => {
      const node = mount.querySelector('[data-status]');
      if (node) { node.textContent = text; node.classList.toggle('is-error', error); }
    };
    function reset() { generation++; mount.replaceChildren(); }
    async function load() {
      const request = ++generation;
      mount.innerHTML = '<div class="sst-services-panel" role="status">Cargando tus servicios…</div>';
      try {
        const [categories,result] = await Promise.all([catalog(rpc),rpc('mis_servicios_sst',{})]);
        if (request !== generation) return;
        if (result.error) throw result.error;
        const s = result.data;
        if (!s || typeof s !== 'object') throw Error('No se pudieron consultar tus servicios.');
        version = s.version || 0;
        const selected = new Set(s.servicios || []), pending = s.estado === 'pendiente';
        mount.innerHTML = '<details class="sst-services-panel sst-services-editor" '+(pending?'open':'')+'><summary>Mis servicios profesionales <span>Actualizar servicios</span></summary>'+
          (pending?'<p class="sst-services-invitation">Completa los servicios que ofreces para que otros profesionales puedan encontrarte. Puedes hacerlo ahora o más adelante.</p><button type="button" class="sst-services-later">Ahora no</button>':'')+
          '<form novalidate><label class="sst-services-field">¿Ofreces servicios profesionales?<select name="estado" required><option value="">Selecciona una opción</option><option value="ofrece" '+(s.estado==='ofrece'?'selected':'')+'>Sí, ofrezco servicios</option><option value="no_ofrece" '+(s.estado==='no_ofrece'?'selected':'')+'>Actualmente no ofrezco servicios</option></select></label>'+
          '<fieldset class="sst-services-options"><legend>Selecciona todos los servicios que ofreces</legend><div class="sst-services-checks">'+categories.map(c=>'<label class="sst-services-check"><input type="checkbox" name="servicios" value="'+esc(c.codigo)+'" '+(selected.has(c.codigo)?'checked':'')+'><span><strong>'+esc(c.nombre)+'</strong><small>'+esc(c.descripcion)+'</small></span></label>').join('')+'</div>'+
          '<label class="sst-services-field">Describe brevemente tus servicios<textarea name="descripcion" maxlength="250" rows="3" placeholder="Ej.: elaboración de PSST, evaluación de ruido y capacitación preventiva.">'+esc(s.descripcion||'')+'</textarea><small data-counter></small></label>'+
          '<label class="sst-services-field">Modalidad<select name="modalidad" required><option value="">Selecciona la modalidad</option>'+Object.entries(modes).map(([code,label])=>'<option value="'+code+'" '+(s.modalidad===code?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
          '<label class="sst-services-field">Zona de atención<input name="zona_atencion" maxlength="160" value="'+esc(s.zona_atencion||'')+'" placeholder="Ej.: Caracas y Miranda; atención a distancia en Latinoamérica."><small>Indica dónde prestas tus servicios. Puede ser diferente de tu residencia.</small></label>'+
          '<label class="sst-services-check sst-services-public"><input type="checkbox" name="publicar" '+(s.publicar?'checked':'')+'><span><strong>Mostrar mis servicios en el Directorio</strong><small>Se publicarán las categorías, descripción, modalidad y zona de atención.</small></span></label></fieldset>'+
          '<p class="sst-services-muted">Selecciona los servicios que corresponden a tu actividad y formación profesional.</p><button type="submit" class="sst-services-save">Guardar servicios</button><p data-status role="status" aria-live="polite"></p></form></details>';
        const form = mount.querySelector('form'), fields = form.elements;
        const options = form.querySelector('fieldset');
        const sync = () => { options.disabled = fields.estado.value !== 'ofrece'; options.hidden = options.disabled; };
        const count = () => { form.querySelector('[data-counter]').textContent = fields.descripcion.value.length+'/250 caracteres'; };
        fields.estado.addEventListener('change', sync);
        fields.descripcion.addEventListener('input', count);
        mount.querySelector('.sst-services-later')?.addEventListener('click',()=>{ mount.querySelector('details').open=false; });
        sync(); count();
        form.addEventListener('submit',async event=>{
          event.preventDefault();
          const offering = fields.estado.value === 'ofrece';
          const services = [...form.querySelectorAll('input[name="servicios"]:checked')].map(n=>n.value);
          if (!fields.estado.value) { status('Indica si actualmente ofreces servicios.',true); fields.estado.focus(); return; }
          if (offering && !services.length) { status('Selecciona al menos un servicio.',true); form.querySelector('input[name="servicios"]').focus(); return; }
          if (!form.reportValidity()) return;
          const button = form.querySelector('[type="submit"]');
          button.disabled=true; status('Guardando servicios…');
          try {
            const result = await rpc('guardar_mis_servicios_sst',{p_version:version,p_datos:{estado:fields.estado.value,servicios:offering?services:[],descripcion:offering?fields.descripcion.value.trim():'',modalidad:offering?fields.modalidad.value:null,zona_atencion:offering?fields.zona_atencion.value.trim():'',publicar:offering && fields.publicar.checked}});
            if (request !== generation) return;
            if (result.error) throw result.error;
            version=result.data.version;
            status(result.data.publicar?'Servicios guardados y publicados en tu perfil.':'Servicios guardados. No se muestran públicamente.');
            try { await onSaved?.(); } catch { status('Servicios guardados. Recarga el Directorio para ver la información actualizada.'); }
          } catch(error) {
            if (request !== generation) return;
            status(error?.code==='40001'?'Tus servicios cambiaron en otra pestaña. Vuelve a ingresar para cargar la última versión.':(error?.message||'No se pudieron guardar tus servicios. Inténtalo de nuevo.'),true);
          } finally { if (request===generation) button.disabled=false; }
        });
      } catch(error) {
        if (request !== generation) return;
        mount.innerHTML='<div class="sst-services-panel"><h3>Mis servicios profesionales</h3><p role="alert">No se pudieron cargar tus servicios. Puedes reintentar.</p><button type="button" class="sst-services-save">Reintentar</button></div>';
        mount.querySelector('button').addEventListener('click',load);
      }
    }
    return {load,reset};
  }
  window.MovidaServices = Object.freeze({profileHTML,matches,initFilters,createEditor});
})();
