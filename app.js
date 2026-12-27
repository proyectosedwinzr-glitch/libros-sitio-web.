/* Sitio público multilingüe de libros.
   Lee 3 pestañas de Google Sheets (Idiomas, Catalogo, Textos) o, si no hay hoja,
   los archivos CSV de la carpeta /datos. No necesitas editar este archivo. */
(function () {
  'use strict';
  const C = window.CONFIG || {};
  // Carpeta raíz del sitio (donde está app.js). Permite que las páginas /es/, /en/… usen los mismos datos.
  const RAIZ = (document.currentScript && document.currentScript.src || '').replace(/app\.js(\?.*)?$/, '');
  const IDIOMA_PAGINA = C.IDIOMA_PAGINA || '';      // lo ponen las páginas /es/, /en/, /fr/, /it/
  // @hotmart
  const CON_HOTMART = C.MOSTRAR_HOTMART !== false;  // false = sin la sección de Hotmart (por ejemplo, la página del QR)
  // @fin-hotmart
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const slug = s => norm(s).replace(/_/g, '-') || 'x';
  const lista = s => String(s || '').split(/[,;]/).map(x => x.trim().toLowerCase()).filter(Boolean);
  const siNo = (v, porDefecto) => { const x = norm(v); if (!x) return porDefecto; return !['no', 'n', 'false', '0', 'oculto'].includes(x); };

  // Textos mínimos por si falla todo lo demás (la hoja "Textos" los reemplaza).
  const DEF = {
    titulo_sitio: 'Libros de {autor}', catalogo: 'Catálogo', comprar: 'Comprar en {tienda}',
    no_en_tienda: 'Aún no está en {tienda}.', proximamente: 'Próximamente', otras_tiendas: 'Otras tiendas Amazon',
    tambien_en: 'También en:', edicion_en: 'Edición en {idioma}', ver_mas: 'Ver más', ver_menos: 'Ver menos',
    sin_libros: 'Pronto habrá libros aquí.', pie: '© {anio} {autor}',
    // @colombia
    colombia_titulo: 'Pedidos en Colombia', colombia_boton: 'Hacer mi pedido', colombia_pedir: 'Pedir en Colombia',
    colombia_whatsapp: 'Escribir por WhatsApp', colombia_no_disponible: 'El formulario de pedidos estará disponible muy pronto.',
    aviso_colombia: '¿Estás en Colombia? Pide aquí tus libros y paga por Bre-B.', colombia_seguimiento: 'Consultar mi pedido', aviso_colombia_boton: 'Ir a Colombia'
    // @fin-colombia
  };

  DEF.comprar_desde = 'Compro desde:'; DEF.libros_en = 'Libros en {idioma}'; DEF.destacado = ''; DEF.sec_amazon = 'En Amazon · tapa blanda'; /*@hotmart*/DEF.sec_hotmart = 'En Hotmart · edición digital para tablet'; DEF.hotmart_nota = ''; DEF.hotmart_comprar = 'Ver en Hotmart'; DEF.hotmart_proximamente = 'Próximamente'; DEF.hotmart_hasta = 'Disponible hasta el {fecha}'; /*@fin-hotmart*/DEF.acceso_amazon = '📦 Amazon · tapa blanda'; /*@hotmart*/DEF.acceso_hotmart = '📱 Hotmart · edición digital'; /*@fin-hotmart*/DEF.pais_co_amazon = 'Para Colombia, los botones te llevan a Amazon.com, que envía a Colombia.'; /*@colombia*/DEF.pais_co_pedido = '¿Prefieres pedir con nosotros y pagar en pesos? Ve a la pestaña Colombia.'; /*@fin-colombia*/DEF.pais_nota = '¿Tu país no está en la lista? Elige «{pais}» para comprar en Amazon.com, que envía a muchos países.'; DEF.pais_info = 'Los botones de cada libro te llevan directamente a la página de compra en la tienda Amazon que elijas.'; DEF.libros_idioma = 'Idioma de los libros:'; DEF.tapa_dura = 'También en tapa dura'; DEF.sec_tapa_dura = 'En Amazon · tapa dura'; DEF.acceso_tapa_dura = '📕 Amazon · tapa dura'; DEF.idioma_pagina = 'Idioma de la página';

  // Tiendas de Amazon por país (código ISO). Las 14 primeras son las de libros de tapa blanda en KDP.
  const TIENDAS = {
    US: 'amazon.com', GB: 'amazon.co.uk', DE: 'amazon.de', FR: 'amazon.fr', ES: 'amazon.es', IT: 'amazon.it',
    NL: 'amazon.nl', PL: 'amazon.pl', SE: 'amazon.se', BE: 'amazon.com.be', IE: 'amazon.ie', JP: 'amazon.co.jp',
    CA: 'amazon.ca', AU: 'amazon.com.au', MX: 'amazon.com.mx', BR: 'amazon.com.br', IN: 'amazon.in'
  };
  const TAPA_BLANDA = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'PL', 'SE', 'BE', 'IE', 'JP', 'CA', 'AU'];
  // Tiendas con libros de tapa dura de KDP (Japón no los tiene; las demás de Europa, sin confirmar): si la del país
  // elegido no está aquí, el enlace de tapa dura lleva a Amazon.com, que envía a muchos países.
  const TAPA_DURA = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'CA', 'AU'];
  // Países sin tienda propia → tienda más cercana.
  const CERCANA = { UK: 'GB', AT: 'DE', CH: 'DE', LI: 'DE', LU: 'FR', MC: 'FR', PT: 'ES', AD: 'ES', SM: 'IT', VA: 'IT', NZ: 'AU', DK: 'SE', NO: 'SE', FI: 'SE' };
  // Países que aparecen en la lista sin tener tienda Amazon propia: compran en la tienda indicada.
  const SIN_TIENDA = { CO: 'US' };
  const tiendaDe = c => SIN_TIENDA[c] || c;
  const codigoPais = c => { c = String(c || '').trim().toUpperCase(); c = CERCANA[c] || c; return TIENDAS[c] || SIN_TIENDA[c] ? c : ''; };
  const codigoDeDominio = d => Object.keys(TIENDAS).find(k => TIENDAS[k] === String(d).replace(/^www\./, '')) || '';
  const etiquetaPais = c => (c === 'GB' ? 'UK' : c);
  // Windows no dibuja banderas (muestra letras sueltas): ahí no las usamos.
  const SIN_BANDERAS = /Windows/i.test(navigator.userAgent || '');
  const bandera = c => SIN_BANDERAS ? '' : String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0)));

  // actual = pestaña de libros (idioma en que está escrito el libro, o 'colombia')
  // UI = idioma en que se muestran los textos del sitio (selector 🌐, los 6 idiomas)
  let IDIOMAS = [], VISIBLES = [], LIBROS = [], TEXTOS = {}, /*@hotmart*/HOTMART = [], /*@fin-hotmart*/actual = 'es', UI = 'es', PAIS = 'US';

  // ---------- Lectura de datos ----------
  function parseCSV(t) {
    t = String(t).replace(/^﻿/, '');
    const filas = []; let fila = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) {
        if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { fila.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && t[i + 1] === '\n') i++;
        fila.push(f); filas.push(fila); fila = []; f = '';
      } else f += ch;
    }
    if (f !== '' || fila.length) { fila.push(f); filas.push(fila); }
    return filas.filter(r => r.some(c => c.trim() !== ''));
  }

  function aObjetos(filas) {
    const [cab, ...resto] = filas;
    if (!cab) return [];
    const claves = cab.map(h => { const x = h.trim().toLowerCase(); return x.startsWith('amazon.') ? x : norm(x); });
    return resto.map(r => {
      const o = { tiendas_col: {} };
      claves.forEach((k, i) => {
        const v = (r[i] || '').trim();
        if (k.startsWith('amazon.')) { if (v) o.tiendas_col[k] = v; } else if (k) o[k] = v;
      });
      return o;
    });
  }

  function idHoja() {
    const s = String(C.GOOGLE_SHEET || '').trim();
    const m = s.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
    return m ? m[1] : (/^[a-zA-Z0-9_-]{20,}$/.test(s) ? s : '');
  }

  // Lee una pestaña de Google Sheets; si falla, usa el CSV local. "campo" sirve para comprobar que es la pestaña correcta.
  async function leer(pestana, local, campo) {
    const id = idHoja();
    if (id) {
      try {
        const u = 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:csv&headers=1&sheet=' + encodeURIComponent(pestana);
        const r = await fetch(u, { cache: 'no-store' });
        const t = await r.text();
        if (r.ok && !/^\s*</.test(t)) {
          const o = aObjetos(parseCSV(t));
          if (o.length && campo in o[0]) return o;
        }
        console.warn('No pude leer la pestaña "' + pestana + '" de Google Sheets. Uso ' + local);
      } catch (e) { console.warn('Error leyendo Google Sheets (' + pestana + '):', e); }
    }
    try { const r = await fetch(RAIZ + local, { cache: 'no-cache' }); return aObjetos(parseCSV(await r.text())); }
    catch (e) { console.warn('No pude leer ' + local, e); return []; }
  }

  async function cargar() {
    const [idi, cat, tex/*@hotmart*/, hot/*@fin-hotmart*/] = await Promise.all([
      leer('Idiomas', 'datos/idiomas.csv', 'codigo'),
      leer('Catalogo', 'datos/catalogo.csv', 'titulo'),
      leer('Textos', 'datos/textos.csv', 'clave'),
      // @hotmart
      CON_HOTMART ? leer('Hotmart', 'datos/hotmart.csv', 'titulo') : Promise.resolve([])
      // @fin-hotmart
    ]);
    // @hotmart
    HOTMART = hot.filter(h => h.titulo && siNo(h.visible, true) && vigente(h))
      .map((h, n) => ({ ...h, n, orden: isNaN(parseFloat(h.orden)) ? 9999 : parseFloat(h.orden) }))
      .sort((a, b) => a.orden - b.orden || a.n - b.n);
    // @fin-hotmart
    IDIOMAS = idi.filter(i => i.codigo && siNo(i.activo, true)).map(i => ({
      codigo: i.codigo.toLowerCase(),
      nombre: i.nombre || i.codigo,
      respaldoIdiomas: lista(i.mostrar_libros_de)/*@hotmart*/, siempre: !!String(i.sitio || '').trim()/*@fin-hotmart*/
    }));
    if (!IDIOMAS.length) IDIOMAS = [{ codigo: 'es', nombre: 'Español', respaldoIdiomas: [] }];

    const codigoDe = v => {
      const x = String(v || '').trim().toLowerCase();
      const i = IDIOMAS.find(i => i.codigo === x || norm(i.nombre) === norm(x));
      return i ? i.codigo : x;
    };
    LIBROS = cat.filter(b => b.titulo && siNo(b.visible, true)).map((b, n) => ({
      ...b, n, idioma: codigoDe(b.idioma), grupo: b.grupo || ('_fila' + n),
      orden: isNaN(parseFloat(b.orden)) ? 9999 : parseFloat(b.orden),
      enlaces: enlacesLibro(b),
      asinLimpio: (String(b.asin || '').match(/([A-Z0-9]{10})(?![A-Z0-9])/i) || [])[1] || ''
    }));
    // Solo se muestran las pestañas de idiomas que tienen libros (salvo que config.js diga lo contrario).
    VISIBLES = C.MOSTRAR_PESTANAS_VACIAS ? IDIOMAS : IDIOMAS.filter(L => librosPara(L).length/*@hotmart*/ || L.siempre/*@fin-hotmart*/);
    if (!VISIBLES.length) VISIBLES = IDIOMAS.slice(0, 1);

    TEXTOS = {};
    tex.forEach(r => { if (r.clave) TEXTOS[r.clave.trim()] = r; });
  }

  // ---------- Utilidades de presentación ----------
  function t(k, vars, lang) {
    const fila = TEXTOS[k] || {};
    const s = fila[norm(lang || (/*@colombia*/actual === 'colombia' ? 'es' : /*@fin-colombia*/UI))] || fila.es || DEF[k] || '';
    const v = Object.assign({ autor: C.AUTOR || '', anio: new Date().getFullYear() }, vars || {});
    return s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? v[x] : m));
  }
  const nombreTienda = d => 'Amazon' + String(d).replace(/^amazon/i, '');
  function nombreIdioma(cod, en) {
    try { const n = new Intl.DisplayNames([en], { type: 'language' }).of(cod); if (n && n !== cod) return n; } catch (e) { /* navegador antiguo */ }
    const i = IDIOMAS.find(i => i.codigo === cod); return i ? i.nombre : cod;
  }
  function urlSegura(u) {
    u = String(u || '').trim();
    return /^https?:\/\//i.test(u) || /^[\w][\w./%-]*$/.test(u) ? u : '';
  }
  // Convierte enlaces de Google Drive en imágenes que sí se pueden mostrar.
  function urlPortada(u) {
    u = String(u || '').trim();
    const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800';
    u = urlSegura(u);
    return u && !/^https?:/i.test(u) ? RAIZ + u : u;   // ruta relativa → desde la raíz del sitio
  }
  // Convierte el texto en párrafos; las líneas que empiezan con •, * o - se muestran como lista.
  function parrafos(s) {
    let html = '', enLista = false;
    String(s || '').split(/\n+/).map(p => p.trim()).filter(Boolean).forEach(p => {
      const m = p.match(/^[•*\-–]\s*(.*)$/);
      if (m && !enLista) { html += '<ul>'; enLista = true; }
      if (!m && enLista) { html += '</ul>'; enLista = false; }
      html += m ? '<li>' + esc(m[1]) + '</li>' : '<p>' + esc(p) + '</p>';
    });
    return html + (enLista ? '</ul>' : '');
  }

  // ---------- Qué libro y qué enlace mostrar en cada idioma ----------
  function librosPara(L) {
    const grupos = new Map();
    LIBROS.forEach(b => { if (!grupos.has(b.grupo)) grupos.set(b.grupo, []); grupos.get(b.grupo).push(b); });
    const res = [];
    grupos.forEach(eds => {
      let ed = eds.find(e => e.idioma === L.codigo), traducido = true;
      if (!ed) {
        traducido = false;
        for (const r of L.respaldoIdiomas) { ed = eds.find(e => e.idioma === r); if (ed) break; }
      }
      if (ed) res.push({ ed, eds, traducido });
    });
    return res.sort((a, b) => a.ed.orden - b.ed.orden || a.ed.n - b.ed.n);
  }

  // Enlaces de un libro: { 'US': url, 'DE': url, ... }.
  // Con el ASIN se arman solos los de todas las tiendas (o solo las de la columna "Tiendas").
  // Una columna "amazon.xx" con un enlace pegado tiene prioridad sobre el enlace armado.
  function enlacesLibro(b) {
    const m = {};
    const am = String(b.asin || '').match(/(?:\/dp\/|\/gp\/product\/)?([A-Z0-9]{10})(?![A-Z0-9])/i);
    if (am) {
      const asin = am[1].toUpperCase();
      const lst = lista(b.tiendas).map(codigoPais).filter(c => TIENDAS[c]);
      (lst.length ? lst : TAPA_BLANDA).forEach(c => { m[c] = 'https://www.' + TIENDAS[c] + '/dp/' + asin; });
    }
    Object.entries(b.tiendas_col || {}).forEach(([d, u]) => { const c = codigoDeDominio(d); if (c && urlSegura(u)) m[c] = u; });
    return m;
  }

  // Ficha de la sección «tapa dura» (columna "ASIN tapa dura"): el mismo libro, con las tiendas de TAPA_DURA.
  function edTapaDura(ed) {
    const am = String(ed.asin_tapa_dura || '').match(/([A-Z0-9]{10})(?![A-Z0-9])/i);
    if (!am) return null;
    const asin = am[1].toUpperCase(), m = {};
    TAPA_DURA.forEach(c => { m[c] = 'https://www.' + TIENDAS[c] + '/dp/' + asin; });
    return { ...ed, asin, asin_tapa_dura: '', enlaces: m, tapaDura: true };
  }

  // Tapa dura (columna "ASIN tapa dura"): en la tienda del país elegido, si la tiene; si no, en Amazon.com.
  function tapaDura(ed) {
    const am = String(ed.asin_tapa_dura || '').match(/([A-Z0-9]{10})(?![A-Z0-9])/i);
    if (!am) return '';
    const st = tiendaDe(PAIS), c = TAPA_DURA.includes(st) ? st : 'US';
    return `<a class="btn td" href="https://www.${TIENDAS[c]}/dp/${am[1].toUpperCase()}" target="_blank" rel="noopener" title="${esc(nombreTienda(TIENDAS[c]))}">${esc(t('tapa_dura'))}</a>`;
  }

  function enlaces(ed) {
    const m = ed.enlaces, codigos = Object.keys(m);
    if (!codigos.length) return { principal: null, todas: [] };
    const st = tiendaDe(PAIS);
    const principal = m[st] ? st : (m.US ? 'US' : codigos[0]);
    const todas = TAPA_BLANDA.concat(Object.keys(TIENDAS).filter(c => !TAPA_BLANDA.includes(c))).filter(c => m[c]);
    return { principal, url: m[principal], todas, enSuPais: principal === st };
  }

  function nombrePais(c, en) {
    try { const n = new Intl.DisplayNames([en], { type: 'region' }).of(c); if (n) return n; } catch (e) { /* nada */ }
    return etiquetaPais(c);
  }

  // País de compra: 1) el que eligió antes, 2) la zona horaria del equipo (dice mejor dónde está la persona),
  // 3) la región del idioma del navegador, 4) el idioma, 5) Estados Unidos.
  function detectarPais() {
    try { const g = codigoPais(localStorage.getItem('pais')); if (g) return g; } catch (e) { /* nada */ }
    let zona = ''; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* nada */ }
    const porZona = { 'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Vienna': 'DE', 'Europe/Zurich': 'DE',
      'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Lisbon': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL',
      'Europe/Brussels': 'BE', 'Europe/Warsaw': 'PL', 'Europe/Stockholm': 'SE', 'Asia/Tokyo': 'JP', 'America/Bogota': 'CO' };
    if (porZona[zona]) return porZona[zona];
    if (/^Australia\//.test(zona)) return 'AU';
    if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina)/.test(zona)) return 'CA';
    if (/^America\//.test(zona)) return 'US';   // resto de América: Amazon.com
    for (const l of (navigator.languages || [navigator.language || ''])) {
      const r = codigoPais(String(l).split('-')[1]);
      if (r) return r;
    }
    const base = String(navigator.language || '').split('-')[0];
    return { ja: 'JP', de: 'DE', fr: 'FR', it: 'IT', nl: 'NL', pl: 'PL', sv: 'SE' }[base] || 'US';
  }

  function selectorPais() {
    const usados = new Set(); LIBROS.forEach(b => Object.keys(b.enlaces).forEach(c => usados.add(c)));
    TAPA_BLANDA.forEach(c => usados.add(c)); Object.keys(SIN_TIENDA).forEach(c => usados.add(c)); usados.add(PAIS);
    const ops = [...usados].map(c => [c, nombrePais(c, UI)]).sort((a, b) => a[1].localeCompare(b[1], UI));
    return `<div class="pais"><label><span>🌍 ${esc(t('comprar_desde'))}</span>
      <select id="pais">${ops.map(([c, n]) => `<option value="${c}"${c === PAIS ? ' selected' : ''}>${bandera(c)} ${esc(n)}</option>`).join('')}</select></label>
      <p class="pais-info">🛒 ${esc(t('pais_info'))}</p>
      ${PAIS === 'CO' ? `<p class="pais-co">🇨🇴 ${esc(t('pais_co_amazon'))}${/*@colombia*/CON_COLOMBIA ? ` <a href="#colombia">${esc(t('pais_co_pedido'))}</a>` : /*@fin-colombia*/''}</p>` : ''}
      <p class="pais-nota">${esc(t('pais_nota', { pais: nombrePais('US', UI) }))}</p></div>`;
  }

  // ---------- Dibujo ----------
  function portadaHTML(ed) {
    const p = urlPortada(ed.portada);
    return p ? `<img class="portada" src="${esc(p)}" alt="${esc(ed.titulo)}" loading="lazy">`
             : `<div class="portada">${esc(ed.titulo)}</div>`;
  }

  function tarjeta({ ed, eds, traducido }, L) {
    const e = enlaces(ed), dura = !!ed.tapaDura;   // dura: ficha de la sección «tapa dura»
    const etq = [];
    if (ed.etiqueta) etq.push(`<span class="etq nuevo">${esc(ed.etiqueta)}</span>`);
    if (!traducido) etq.push(`<span class="etq">${esc(t('edicion_en', { idioma: nombreIdioma(ed.idioma, UI) }))}</span>`);
    const larga = (ed.descripcion || '').length > 260;
    let compra;
    if (e.principal) {
      compra = (e.enSuPais || dura ? '' : `<p class="nota">${esc(t('no_en_tienda', { tienda: nombreTienda(TIENDAS[tiendaDe(PAIS)]) }))}</p>`) +
        `<a class="btn amz" href="${esc(urlSegura(e.url))}" target="_blank" rel="noopener">${esc(t('comprar', { tienda: nombreTienda(TIENDAS[e.principal]) }))}</a>` + tapaDura(ed) +
        (e.todas.length > 1 ? `<details><summary>${esc(t('otras_tiendas'))}</summary><div class="chips">${e.todas.map(c =>
          `<a href="${esc(urlSegura(ed.enlaces[c]))}" target="_blank" rel="noopener" title="${esc(nombrePais(c, UI))} · ${esc(nombreTienda(TIENDAS[c]))}"${c === e.principal ? ' class="on"' : ''}>${bandera(c)} ${etiquetaPais(c)}</a>`).join('')}</div></details>` : '');
    } else compra = `<span class="prox">${esc(t('proximamente'))}</span>` + tapaDura(ed);
    const otras = dura ? [] : eds.filter(x => x !== ed && x.idioma !== ed.idioma && VISIBLES.some(i => i.codigo === x.idioma));
    const tambien = otras.length ? `<div class="tambien">${esc(t('tambien_en'))} ${otras.map(x => {
      const i = VISIBLES.find(i => i.codigo === x.idioma);
      return `<a href="#${esc(x.idioma)}/${esc(slug(ed.grupo))}" title="${esc(x.titulo)}" lang="${esc(x.idioma)}">${esc(i.nombre)}</a>`;
    }).join('')}</div>` : '';
    return `<article class="card" id="l-${esc(slug(ed.grupo))}${dura ? '-tapa-dura' : ''}" lang="${esc(ed.idioma)}">
      ${portadaHTML(ed)}
      <h3>${esc(ed.titulo)}</h3>
      ${ed.subtitulo ? `<p class="sub">${esc(ed.subtitulo)}</p>` : ''}
      ${ed.autor ? `<p class="autor">${esc(ed.autor)}</p>` : ''}
      ${etq.length ? `<div class="etiquetas">${etq.join('')}</div>` : ''}
      ${ed.descripcion ? `<div class="desc${larga ? ' corta' : ''}">${parrafos(ed.descripcion)}</div>` +
        (larga ? `<button class="mas" type="button">${esc(t('ver_mas'))}</button>` : '') : ''}
      ${tambien}
      <div class="compra">${compra}</div>
    </article>`;
  }

  // Sección aparte para la tapa dura: una ficha por cada libro con "ASIN tapa dura".
  function seccionTapaDura(items, L) {
    const duras = items.map(x => ({ ...x, ed: edTapaDura(x.ed) })).filter(x => x.ed);
    return duras.length ? `<section class="seccion" id="tapa-dura"><h2 class="sec-titulo">${esc(t('sec_tapa_dura'))}</h2>
      <div class="grid">${duras.map(x => tarjeta(x, L)).join('')}</div></section>` : '';
  }

  // Botones de acceso rápido a las secciones de la página (solo si hay más de una).
  function accesos(items) {
    const b = [`<a href="#amazon" data-ir-a="amazon">${esc(t('acceso_amazon'))}</a>`];
    if (items.some(x => edTapaDura(x.ed))) b.push(`<a href="#tapa-dura" data-ir-a="tapa-dura" class="a-td">${esc(t('acceso_tapa_dura'))}</a>`);
    // @hotmart
    if (CON_HOTMART && HOTMART.length) b.push(`<a href="#hotmart" data-ir-a="hotmart" class="a-hot">${esc(t('acceso_hotmart'))}</a>`);
    // @fin-hotmart
    return b.length > 1 ? `<nav class="accesos" aria-label="Secciones">${b.join('\n      ')}</nav>` : '';
  }

  // @hotmart
  // ---------- Hotmart (edición digital) ----------
  // Un producto se muestra mientras no haya pasado su fecha "Mostrar hasta" (incluido ese día).
  function vigente(h) {
    const hoy = new Date(), f = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
    const desde = f(h.mostrar_desde), hasta = f(h.mostrar_hasta);
    if (desde && hoy < desde) return false;
    if (hasta) { hasta.setDate(hasta.getDate() + 1); if (hoy >= hasta) return false; }
    return true;
  }
  function fechaLarga(s) {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return '';
    try { return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(UI, { day: 'numeric', month: 'long' }); } catch (e) { return s; }
  }
  function seccionHotmart() {
    if (!CON_HOTMART || !HOTMART.length) return '';
    return `<section class="seccion hotmart" id="hotmart"><h2 class="sec-titulo">${esc(t('sec_hotmart'))}</h2>
      <p class="sec-nota">${esc(t('hotmart_nota'))}</p>
      <div class="grid">${HOTMART.map(h => {
        const url = urlSegura(h.enlace_hotmart);
        const etq = [h.etiqueta ? `<span class="etq nuevo">${esc(h.etiqueta)}</span>` : '',
          h.idioma ? `<span class="etq">${esc(t('edicion_en', { idioma: nombreIdioma(h.idioma, UI) }))}</span>` : '',
          h.mostrar_hasta ? `<span class="etq">${esc(t('hotmart_hasta', { fecha: fechaLarga(h.mostrar_hasta) }))}</span>` : ''].join('');
        return `<article class="card" lang="${esc(h.idioma || 'es')}">
          ${urlPortada(h.portada) ? `<img class="portada" src="${esc(urlPortada(h.portada))}" alt="${esc(h.titulo)}" loading="lazy">` : `<div class="portada">${esc(h.titulo)}</div>`}
          <h3>${esc(h.titulo)}</h3>${h.subtitulo ? `<p class="sub">${esc(h.subtitulo)}</p>` : ''}
          ${h.autor ? `<p class="autor">${esc(h.autor)}</p>` : ''}
          <div class="etiquetas">${etq}</div>
          ${h.descripcion ? `<div class="desc">${parrafos(h.descripcion)}</div>` : ''}
          <div class="compra">${url ? `<a class="btn hot" href="${esc(url)}" target="_blank" rel="noopener">${esc(t('hotmart_comprar'))}</a>`
                                    : `<span class="prox">${esc(t('hotmart_proximamente'))}</span>`}</div></article>`;
      }).join('')}</div></section>`;
  }

  // Página de un idioma sin libros (portugués): la colección y los catálogos de los otros idiomas. Sin promesas.
  function presentacion(L) {
    const pags = C.PAGINAS_IDIOMA || [];
    const otros = VISIBLES.filter(i => i.codigo !== L.codigo && librosPara(i).length).map(i =>
      `<a href="${pags.includes(i.codigo) ? esc(RAIZ + i.codigo + '/') : '#' + esc(i.codigo)}" lang="${esc(i.codigo)}">${esc(i.nombre)}</a>`).join('');
    return `<section class="seccion" id="coleccion"><h2 class="sec-titulo">${esc(t('presentacion_titulo'))}</h2>
      <p class="sec-nota">${esc(t('presentacion_texto'))}</p>
      <h3 class="titulo-libros">${esc(t('presentacion_otros'))}</h3>
      <nav class="accesos" aria-label="${esc(t('presentacion_otros'))}">${otros}</nav></section>`;
  }
  // @fin-hotmart

  // Portada principal: fila de portadas; cada una abre su libro en su pestaña de idioma.
  function vitrina() {
    const el = $('#vitrina'); if (!el) return;
    const libros = LIBROS.filter(b => urlPortada(b.portada) && VISIBLES.some(i => i.codigo === b.idioma))
      .sort((a, b) => a.orden - b.orden || a.n - b.n);
    el.innerHTML = libros.map(b => `<a href="#${esc(b.idioma)}/${esc(slug(b.grupo))}" title="${esc(b.titulo)}">
      <img src="${esc(urlPortada(b.portada))}" alt="${esc(b.titulo)}" loading="lazy"></a>`).join('');
    el.hidden = !libros.length;
  }

  function cabecera() {
    document.documentElement.lang = /*@colombia*/actual === 'colombia' ? 'es-CO' : /*@fin-colombia*/UI;
    const sel = $('#idioma'); if (sel) { sel.value = UI; /*@colombia*/sel.disabled = actual === 'colombia'; /*@fin-colombia*/}
    $('#titulo').textContent = t('titulo_sitio');
    $('#subtitulo').textContent = t('subtitulo_sitio'); $('#subtitulo').hidden = !t('subtitulo_sitio');
    $('#lema').textContent = t('lema');
    $('#destacado').textContent = t('destacado');
    document.title = t('titulo_sitio')/*@colombia*/ + (actual === 'colombia' ? ' · Colombia' : '')/*@fin-colombia*/;
    const m = document.querySelector('meta[name=description]'); if (m && t('lema')) m.content = t('lema');
    $('#pie').textContent = t('pie');
    const ep = $('#etqPest'); if (ep) ep.textContent = '📚 ' + t('libros_idioma');
    const ip = $('#etqIdioma'); if (ip) ip.textContent = t('idioma_pagina');
    document.querySelectorAll('#pestanas a').forEach(a => {
      const on = a.dataset.p === actual;
      a.classList.toggle('activa', on); a.setAttribute('aria-current', on ? 'page' : 'false');
      if (on) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  function pintarIdioma(L) {
    const items = librosPara(L);
    // @hotmart
    // «siempre»: columna «Sitio» de idiomas.csv (portugués): su pestaña sale aunque no tenga libros.
    if (!items.length && L.siempre) { $('#contenido').innerHTML = presentacion(L) + seccionHotmart(); return; }
    // @fin-hotmart
    $('#contenido').innerHTML = accesos(items) + `<section class="seccion" id="amazon"><h2 class="sec-titulo">${esc(t('sec_amazon'))}</h2>
      ${selectorPais()}<h3 class="titulo-libros">${esc(t('libros_en', { idioma: nombreIdioma(L.codigo, UI) }))}</h3>` + (items.length
      ? `<div class="grid">${items.map(x => tarjeta(x, L)).join('')}</div>`
      : `<p class="vacio">${esc(t('sin_libros'))}</p>`) + `</section>` + seccionTapaDura(items, L)/*@hotmart*/ + seccionHotmart()/*@fin-hotmart*/;
  }

  // @colombia
  // Pestaña Colombia: muestra los libros (de todos los idiomas) que vende la app de pedidos, con el botón "Pedir en Colombia".
  // El libro se identifica en la app de pedidos por su ASIN (o por "ID Colombia" si lo llenas).
  function pintarColombia() {
    // Versión "contra entrega": la app de pedidos abre sin datos de pago (parámetro pago=ce).
    const ce = CONTRA_ENTREGA, sufijo = ce ? '_ce' : '';
    const base = urlSegura(C.URL_COLOMBIA);
    const url = base && ce ? base + (base.includes('?') ? '&' : '?') + 'pago=ce' : base;
    const wa = String(C.WHATSAPP || '').replace(/\D/g, '');
    const pasos = t('colombia_pasos' + sufijo).split(/\n+/).map(s => s.trim()).filter(Boolean);
    // construir.py pone en LIBROS_COLOMBIA los ID de apps-script/libros-colombia.csv; sin esa lista (el repositorio
    // sin construir), salen todos.
    const ids = Array.isArray(C.LIBROS_COLOMBIA) ? C.LIBROS_COLOMBIA : null;
    const items = LIBROS.filter(ed => !ids || ids.includes(ed.id_colombia || ed.asinLimpio)).sort((a, b) => a.orden - b.orden || a.n - b.n);
    const pedido = id => url + (url.includes('?') ? '&' : '?') + 'libro=' + encodeURIComponent(id);
    const boton = ed => {
      const id = ed.id_colombia || ed.asinLimpio;
      if (url && id) return `<a class="btn" style="width:100%" href="${esc(pedido(id))}" target="_blank" rel="noopener">${esc(t('colombia_pedir'))}</a>`;
      if (wa) return `<a class="btn wa" style="width:100%" href="https://wa.me/${wa}?text=${encodeURIComponent('Hola, quiero pedir en Colombia el libro "' + ed.titulo + '".')}" target="_blank" rel="noopener">💬 ${esc(t('colombia_pedir'))}</a>`;
      return `<span class="prox">${esc(t('proximamente'))}</span>`;
    };
    $('#contenido').innerHTML = `
      <section class="box colombia">
        <h2>🇨🇴 ${esc(t('colombia_titulo'))}</h2>
        ${parrafos(t('colombia_texto' + sufijo))}
        ${pasos.length ? `<ol>${pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}
        <div class="acciones">
          ${url ? `<a class="btn grande" href="${esc(url)}" target="_blank" rel="noopener">${esc(t('colombia_boton'))}</a>`
                : `<p class="nota">${esc(t('colombia_no_disponible'))}</p>`}
          ${url ? `<a class="btn grande gr" href="${esc(base + (base.includes('?') ? '&' : '?') + 'seguimiento=1')}" target="_blank" rel="noopener">🔎 ${esc(t('colombia_seguimiento'))}</a>` : ''}
          ${wa ? `<a class="btn grande wa" href="https://wa.me/${wa}?text=${encodeURIComponent('Hola, quiero pedir un libro en Colombia.')}" target="_blank" rel="noopener">💬 ${esc(t('colombia_whatsapp'))}</a>` : ''}
        </div>
      </section>
      ${items.length ? `<h2>${esc(t('catalogo'))}</h2><div class="grid">${items.map(ed => `
        <article class="card" lang="${esc(ed.idioma)}">
          ${portadaHTML(ed)}<h3>${esc(ed.titulo)}</h3>
          ${ed.subtitulo ? `<p class="sub">${esc(ed.subtitulo)}</p>` : ''}
          ${ed.autor ? `<p class="autor">${esc(ed.autor)}</p>` : ''}
          <div class="etiquetas"><span class="etq">${esc(t('edicion_en', { idioma: nombreIdioma(ed.idioma, 'es') }, 'es'))}</span></div>
          <div class="compra">${boton(ed)}</div>
        </article>`).join('')}</div>` : ''}`;
  }

  function aviso() {
    const el = $('#aviso');
    // El aviso solo aparece si config.js tiene AVISO_COLOMBIA: true (por defecto está apagado:
    // quien está en Colombia usa el botón "Colombia" de las pestañas).
    if (!CON_COLOMBIA || C.AVISO_COLOMBIA !== true) { el.hidden = true; return; }
    let enCol = false;
    try { enCol = Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Bogota'; } catch (e) { /* nada */ }
    let cerrado = false; try { cerrado = sessionStorage.getItem('avisoCol') === '1'; } catch (e) { /* nada */ }
    if (!enCol || cerrado || actual === 'colombia') { el.hidden = true; return; }
    el.innerHTML = `${esc(t(CONTRA_ENTREGA ? 'aviso_colombia_ce' : 'aviso_colombia', null, 'es'))} <button type="button" data-ir>${esc(t('aviso_colombia_boton', null, 'es'))}</button><button type="button" class="x" aria-label="Cerrar">×</button>`;
    el.hidden = false;
  }
  // @fin-colombia

  // ---------- Navegación ----------
  // @colombia
  const CON_COLOMBIA = C.MOSTRAR_COLOMBIA !== false;            // false = versión del sitio sin la pestaña Colombia
  const CONTRA_ENTREGA = C.PAGO_COLOMBIA === 'contraentrega';  // true = versión con pago al recibir
  // @fin-colombia
  const valida = p => /*@colombia*/(p === 'colombia' && CON_COLOMBIA) || /*@fin-colombia*/VISIBLES.some(i => i.codigo === p);

  // Idioma de los textos: el que eligió el visitante, o el de su navegador (entre los 6 idiomas).
  function detectarUI() {
    const ok = c => IDIOMAS.some(i => i.codigo === c);
    if (ok(IDIOMA_PAGINA)) return IDIOMA_PAGINA;   // en /fr/ la página está en francés
    try { const g = localStorage.getItem('idioma'); if (ok(g)) return g; } catch (e) { /* nada */ }
    for (const l of (navigator.languages || [navigator.language || ''])) {
      const x = String(l).toLowerCase();
      if (ok(x)) return x;
      if (ok(x.split('-')[0])) return x.split('-')[0];
    }
    return ok(C.IDIOMA_POR_DEFECTO) ? C.IDIOMA_POR_DEFECTO : IDIOMAS[0].codigo;
  }

  // Pestaña de libros al entrar: la del enlace, la última visitada, la del idioma del visitante, o inglés.
  function inicial() {
    const h = decodeURIComponent(location.hash.slice(1)).split('/')[0].toLowerCase();
    if (valida(h)) return h;
    if (valida(IDIOMA_PAGINA)) return IDIOMA_PAGINA;
    // @colombia
    if (valida(C.PESTANA_INICIAL)) return C.PESTANA_INICIAL;   // la página /colombia abre en la pestaña Colombia
    // @fin-colombia
    try { const g = localStorage.getItem('pestana'); if (valida(g)) return g; } catch (e) { /* nada */ }
    for (const c of [UI, 'en', C.IDIOMA_POR_DEFECTO]) if (valida(c)/*@colombia*/ && c !== 'colombia'/*@fin-colombia*/) return c;
    return VISIBLES[0].codigo;
  }

  function mostrar(p, libro) {
    actual = p;
    try { localStorage.setItem('pestana', p); } catch (e) { /* nada */ }
    /*@colombia*/if (p === 'colombia') pintarColombia(); else /*@fin-colombia*/pintarIdioma(IDIOMAS.find(i => i.codigo === p));
    cabecera();/*@colombia*/ aviso();/*@fin-colombia*/
    if (libro) {
      const c = document.getElementById('l-' + libro);
      if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('resalta'); }
    } else window.scrollTo(0, 0);
  }

  function ruta() {
    const [p, libro] = decodeURIComponent(location.hash.slice(1)).split('/');
    mostrar(valida((p || '').toLowerCase()) ? p.toLowerCase() : inicial(), libro);
  }

  document.addEventListener('change', ev => {
    if (ev.target.id === 'idioma') {
      UI = ev.target.value;
      try { localStorage.setItem('idioma', UI); } catch (e) { /* nada */ }
      // En las páginas por idioma (/es/, /en/…) cambiar de idioma lleva a la página de ese idioma, si existe.
      if (IDIOMA_PAGINA && C.PAGINAS_IDIOMA && C.PAGINAS_IDIOMA.includes(UI)) { location.href = RAIZ + UI + '/'; return; }
      // Si hay libros escritos en ese idioma, mostramos esa pestaña; si no, se queda en la actual.
      if (/*@colombia*/actual !== 'colombia' && /*@fin-colombia*/valida(UI) && UI !== actual) { location.hash = UI; return; }
      const y = window.scrollY; mostrar(actual); window.scrollTo(0, y); return;
    }
    if (ev.target.id !== 'pais') return;
    PAIS = codigoPais(ev.target.value) || 'US';
    try { localStorage.setItem('pais', PAIS); } catch (e) { /* nada */ }
    const y = window.scrollY; mostrar(actual); window.scrollTo(0, y);
  });

  document.addEventListener('click', ev => {
    const ir = ev.target.closest('[data-ir-a]');
    if (ir) { ev.preventDefault(); const d = document.getElementById(ir.dataset.irA); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const mas = ev.target.closest('.mas');
    if (mas) {
      const d = mas.previousElementSibling, abierta = d.classList.toggle('corta');
      mas.textContent = t(abierta ? 'ver_mas' : 'ver_menos');
    }
    // @colombia
    if (ev.target.closest('[data-ir]')) location.hash = 'colombia';
    if (ev.target.closest('.aviso .x')) { try { sessionStorage.setItem('avisoCol', '1'); } catch (e) { /* nada */ } $('#aviso').hidden = true; }
    // @fin-colombia
  });

  cargar().then(() => {
    PAIS = detectarPais();
    UI = detectarUI();
    $('#idioma').innerHTML = IDIOMAS.map(i => `<option value="${esc(i.codigo)}" lang="${esc(i.codigo)}">${esc(i.nombre)}</option>`).join('');
    vitrina();
    $('#pestanas').innerHTML = `<span class="etq-pest" id="etqPest"></span>` + VISIBLES.map(i =>
      `<a href="#${esc(i.codigo)}" data-p="${esc(i.codigo)}" lang="${esc(i.codigo)}">${esc(i.nombre)}</a>`).join('') +
      (/*@colombia*/CON_COLOMBIA ? `<a href="#colombia" data-p="colombia" class="col">${bandera('CO')} Colombia</a>` : /*@fin-colombia*/'');
    window.addEventListener('hashchange', ruta);
    ruta();
  });
})();
