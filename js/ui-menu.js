'use strict';
// Menú principal, creación de partida y ventanas comunes (opciones, ayuda, multijugador).

// Hemiciclo grande del menú: los escaños se van ocupando de izquierda a derecha al cargar.
function heroHemiciclo(colorCentro) {
  const filas = [17, 21, 25, 29, 33], asientos = [];
  filas.forEach((n, i) => {
    const radio = 92 + i * 27;
    for (let k = 0; k < n; k++) {
      const a = Math.PI - (Math.PI * k) / (n - 1);
      asientos.push({ a, x: 240 + radio * Math.cos(a), y: 232 - radio * Math.sin(a) });
    }
  });
  asientos.sort((p, q) => q.a - p.a);
  const bloques = [[CATALOGO_PARTIDOS.fo.color, 0.28], [CATALOGO_PARTIDOS.va.color, 0.1], [colorCentro, 0.34], [CATALOGO_PARTIDOS.ac.color, 0.28]];
  let hasta = 0, i = 0, html = '';
  for (const [color, parte] of bloques) {
    hasta += parte * asientos.length;
    for (; i < Math.round(hasta); i++) {
      const p = asientos[i];
      html += `<circle class="hero-esc" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" style="--c:${color};animation-delay:${200 + i * 9}ms"/>`;
    }
  }
  return `<svg class="hero" viewBox="0 0 480 252" aria-hidden="true">${html}
    <path class="hero-tribuna" d="M214 232v-22h52v22z"/><path class="hero-suelo" d="M20 246h440"/></svg>`;
}

// Vista previa del mundo que saldrá con la semilla y el tamaño elegidos.
function vistaMundo() {
  const c = ui.cfg, clave = `${c.semilla}|${c.tamano}|${c.colorPais}|${c.paisEuropa}`;
  if (ui.vistaClave !== clave) {
    PAIS_JUGADOR.colores = tonosPais(c.colorPais);
    generarMundo(c.semilla, c.tamano, 1, c.paisEuropa);
    ui.vistaClave = clave;
    ui.salaMundo = null;
  }
  const [x, y, w, h] = GEO.viewBox;
  let formas = '', rotulos = '';
  PROVINCIAS.forEach((p, i) => {
    const col = p.pais === PAIS_JUGADOR.id ? PAIS_JUGADOR.colores[i % 3] : PAISES[p.pais].color;
    formas += `<path d="${GEO.provs[p.id].d}" fill="${col}" stroke="${col}" stroke-width=".9"/>`;
  });
  for (const pid in GEO.paises) {
    const g = GEO.paises[pid], nombre = pid === PAIS_JUGADOR.id ? (c.pais.trim() || 'Tu país') : PAISES[pid].nombre;
    rotulos += `<text class="lbl-pais ${pid === PAIS_JUGADOR.id ? 'propio' : ''}" x="${g.cx}" y="${g.cy + 5}">${esc(nombre.toUpperCase())}</text>`;
  }
  const ids = Object.keys(PAISES), islas = ids.filter(pid => PAISES[pid].isla).length;
  const tocan = ids.filter(pid => provinciasJugador().some(p => GEO.vecinos[p.id].some(v => PROV_POR_ID[v].pais === pid))).length;
  return `<svg class="vista-mundo" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="Vista previa del mapa">
      <rect class="vm-mar" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>${fondoCartografico()}${formas}
      <path class="f-prov" d="${GEO.fronteraProv}"/><path class="f-costa" d="${GEO.costa}"/><path class="f-pais" d="${GEO.fronteraPais}"/>${rotulos}</svg>
    <p class="vista-pie">${provinciasJugador().length} provincias tuyas, ${provinciasJugador().filter(p => GEO.provs[p.id].costera).length} con costa.
      ${ids.length} países más: ${tocan} hacen frontera contigo y ${islas} ${islas === 1 ? 'vive' : 'viven'} en islas.</p>`;
}

function botonMenu(datos, icono, titulo, sub, cls = '') {
  const attrs = Object.entries(datos).map(([k, v]) => `data-${k}="${v}"`).join(' ');
  return `<button class="menu-btn ${cls}" ${attrs}>${ico(icono)}<span class="menu-btn-txt"><b>${titulo}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
}

function htmlMenuPrincipal() {
  const g = cargar();
  const continuar = g && !g.fin
    ? botonMenu({ a: 'continuar' }, 'play', 'Continuar partida', `${esc(g.config.partido)} en ${esc(g.config.pais)}, ${fecha(g.mes)}`, 'destacado') : '';
  // A quien llega por primera vez se le señala el tutorial; después, la partida.
  const novato = !continuar && !tutorialVisto();
  return `<div class="menu-titulo">
      <h1>Parlamento y&nbsp;Diplomacia</h1>
      <p class="menu-lema">Gobierna tu país, negocia cada ley, defiende tus fronteras y sobrevive a las urnas.</p>
    </div>
    <nav class="menu-lista" aria-label="Menú principal">
      ${continuar}
      ${botonMenu({ a: 'abrir', v: 'guardados' }, 'libro', 'Cargar partida', 'Abre una partida guardada en una ranura')}
      ${novato ? botonMenu({ a: 'tutorial' }, 'birrete', 'Tutorial', 'Aprende a jugar paso a paso: versión rápida o completa', 'destacado') : ''}
      ${botonMenu({ a: 'menuNueva' }, 'usuario', 'Un jugador', 'Partida nueva contra la IA', continuar || novato ? '' : 'destacado')}
      ${botonMenu({ a: 'menuMulti' }, 'gente', 'Multijugador', 'En directo con amigos, con un código de sala')}
      ${novato ? '' : botonMenu({ a: 'tutorial' }, 'birrete', 'Tutorial', 'Partida de práctica guiada: simple o completa')}
      ${botonMenu({ a: 'abrir', v: 'ayuda' }, 'ayuda', 'Cómo se juega')}
      ${botonMenu({ a: 'abrir', v: 'novedades' }, 'periodico', 'Novedades', 'Lo nuevo de cada versión')}
      ${botonMenu({ a: 'abrir', v: 'opciones' }, 'engranaje', 'Opciones')}
    </nav>
    ${htmlIdiomas()}
    <p class="menu-pie">Versión ${VERSION}</p>`;
}

// Botones para cambiar de idioma. Los nombres van en su propio idioma: no se traducen.
function htmlIdiomas() {
  return `<div class="idiomas" role="group" aria-label="Idioma" translate="no">${ORDEN_IDIOMAS.map(id =>
    `<button class="${opciones.idioma === id ? 'activa' : ''}" data-a="opcion" data-k="idioma" data-v="${id}" aria-pressed="${opciones.idioma === id}" lang="${id}">${IDIOMAS[id]}</button>`).join('')}</div>`;
}

// ---------- Partida nueva, en tres pasos ----------

const PASOS_NUEVA = ['Tú', 'Tu partido', 'Tu país'];

// Tarjetas para elegir una opción entre varias. valor actual → tarjeta marcada.
function tarjetasOpcion(k, opciones, actual, cls = '') {
  return `<div class="dificultades ${cls}">${Object.keys(opciones).map(v => `<button class="dificultad ${String(actual) === v ? 'activa' : ''}"
    data-a="cfg" data-k="${k}" data-v="${v}" aria-pressed="${String(actual) === v}"><b>${opciones[v].nombre}</b><small>${opciones[v].desc}</small></button>`).join('')}</div>`;
}

function editorLeyesIniciales(c) {
  const elegidas = c.leyesIniciales || [];
  const categoria = ui.categoriaInicial || 'social';
  const leyes = categoria === 'vigentes' ? elegidas.map(id => LEY_POR_ID[id]) : LEYES.filter(l => l.cat === categoria);
  const filtros = { vigentes: `En vigor (${elegidas.length})`, ...CATEGORIAS_LEY };
  return `<section class="editor-escenario"><h3>${ico('libro')} Leyes en vigor al empezar</h3>
    <div class="filtros-escenario" aria-label="Categorías de leyes">${Object.entries(filtros).map(([id, texto]) =>
      `<button data-a="categoriaInicial" data-v="${id}" aria-pressed="${categoria === id}">${texto}</button>`).join('')}</div>
    <div class="lista-escenario">${leyes.map(l => {
      const activa = elegidas.includes(l.id), choque = elegidas.find(id => INCOMPATIBLES[l.id].includes(id));
      return `<button class="fila-escenario" data-a="leyInicial" data-v="${l.id}" aria-pressed="${activa}" ${choque ? 'disabled' : ''}>
        <span class="marca-ley">${ico(activa ? 'check' : choque ? 'candado' : 'libro')}</span>
        <span><b>${l.nombre}</b><small>${choque ? 'Incompatible con ' + LEY_POR_ID[choque].nombre : l.desc}</small></span>
        <span class="estado-ley">${activa ? 'En vigor' : choque ? '' : '+'}</span></button>`;
    }).join('') || '<p class="campo-nota">Elige una ley en las categorías para que esté en vigor al empezar.</p>'}</div></section>`;
}

function editorReglas(c) {
  const valores = { ...reglasBase(c), ...c.reglas };
  return `<div class="campo"><span>Tipo de partida</span><div class="segmento oscuro">
    ${[false, true].map((v, i) => `<button data-a="tipoPartida" data-v="${i}" class="${!!c.reglas === v ? 'activa' : ''}" aria-pressed="${!!c.reglas === v}">${v ? 'Personalizar partida' : 'Estándar'}</button>`).join('')}
    </div></div>${c.reglas ? `<fieldset class="reglas-partida"><legend>Reglas de la partida</legend>
    ${Object.entries(REGLAS_PARTIDA).map(([k, [nombre, min, max, paso]]) => {
      const factor = k === 'eventoProb' ? 100 : 1;
      const valor = +(valores[k] * factor).toFixed(2);
      return `<label class="campo"><span>${nombre}${factor === 100 ? ' (%)' : ''} · <output>${valor}</output></span>
        <input type="range" data-regla="${k}" min="${min * factor}" max="${max * factor}" step="${paso * factor}" value="${valor}"></label>`;
    }).join('')}</fieldset>${editorLeyesIniciales(c)}` : ''}`;
}

function pasoTu(c) {
  return `<div class="campo"><span>Cómo empiezas</span>${tarjetasOpcion('modo', MODOS_JUEGO, c.modo)}</div>
    <label class="campo"><span>Tu nombre</span><input id="cfg-lider" maxlength="24" value="${esc(c.lider)}" autocomplete="off"></label>
    <div class="campo"><span>Dificultad</span>${tarjetasOpcion('dificultad', DIFICULTADES, c.dificultad)}</div>
    ${tutorialCompleto() ? '' : editorReglas(c)}
    <div class="campo"><span>Cada cuánto hay elecciones</span><div class="segmento oscuro">
      ${Object.keys(LEGISLATURAS).map(n => `<button class="${c.legislatura === +n ? 'activa' : ''}" data-a="cfg" data-k="legislatura" data-v="${n}" aria-pressed="${c.legislatura === +n}">${LEGISLATURAS[n]}</button>`).join('')}
    </div></div>`;
}

function pasoPartido(c) {
  const eleccion = `<div class="campo"><span>Tu partido</span><div class="dificultades dos">
      <button class="dificultad ${c.propio ? 'activa' : ''}" data-a="cfg" data-k="propio" data-v="1" aria-pressed="${c.propio}"><b>Crear el tuyo</b><small>Eliges nombre, símbolos e ideología.</small></button>
      <button class="dificultad ${c.propio ? '' : 'activa'}" data-a="cfg" data-k="propio" data-v="0" aria-pressed="${!c.propio}"><b>Unirte a uno que ya existe</b><small>Heredas sus votantes y sus ideas.</small></button>
    </div></div>`;
  // Un partido provincial siempre es nuevo: no hay nada que elegir.
  if (c.modo === 'provincial') {
    return `<p class="campo-nota">Vas a fundar un partido nuevo en una sola provincia. Dale nombre, símbolos e ideas.</p>${htmlPartidoPropio(c)}`;
  }
  if (!c.propio) {
    return `${eleccion}<div class="campo"><span>A cuál te unes</span><div class="lista-partidos">
      ${Object.keys(CATALOGO_PARTIDOS).map(pid => {
        const P = partidoEscenario(ui.pantalla === 'sala' ? null : c, pid), ideas = Object.keys(P.afinidad).filter(t => P.afinidad[t] > 0).map(t => ETIQUETAS[t]).join(', ') || 'Centro';
        return `<button class="partido-op ${c.partidoId === pid ? 'activa' : ''}" data-a="cfg" data-k="partidoId" data-v="${pid}" aria-pressed="${c.partidoId === pid}">
          ${logoPartido(P)}<span><b>${P.nombre}</b><small>${etiquetaDoctrina(P)}. ${P.lema}</small><small>Le gustan las leyes de: ${ideas}</small></span></button>`;
      }).join('')}</div></div>`;
  }
  return `${eleccion}${htmlPartidoPropio(c)}`;
}

// Nombre, color, emblema e ideas del partido que creas.
function htmlPartidoPropio(c) {
  return `
    <div class="vista-partido">${logoPartido(c, 'grande')}
      <div><b id="vp-partido">${esc(c.partido)}</b><span id="vp-lider">Lo lidera ${esc(c.lider)}</span></div></div>
    <label class="campo"><span>Nombre del partido</span><input id="cfg-partido" maxlength="40" value="${esc(c.partido)}" autocomplete="off"></label>
    <div class="campo"><span>Color</span><div class="opciones-fila">
      ${COLORES_PARTIDO.map(col => `<button class="muestra ${col === c.color ? 'activa' : ''}" data-a="cfg" data-k="color" data-v="${col}" style="background:${col}" aria-label="Color ${col}" aria-pressed="${col === c.color}"></button>`).join('')}
      <label class="muestra libre ${COLORES_PARTIDO.includes(c.color) ? '' : 'activa'}" title="Cualquier color" style="background:${COLORES_PARTIDO.includes(c.color) ? 'conic-gradient(#e44,#ee4,#4e4,#4ee,#44e,#e4e,#e44)' : c.color}">
        <input type="color" id="cfg-color" value="${c.color}" aria-label="Elegir cualquier color"></label>
    </div><p class="campo-nota">El último cuadro abre la paleta para elegir el color que quieras.</p></div>
    ${htmlDisenoInsignia(c)}
    ${htmlIdeario(c)}`;
}

// Un cuadro de la paleta que abre el selector de color del navegador.
function muestraLibre(id, color, fijos, nombre) {
  const libre = !fijos.includes(color);
  return `<label class="muestra libre ${libre ? 'activa' : ''}" title="Cualquier color" style="background:${libre ? color : 'conic-gradient(#e44,#ee4,#4e4,#4ee,#44e,#e4e,#e44)'}">
    <input type="color" id="${id}" value="${color}" aria-label="${nombre}"></label>`;
}

// La insignia del partido: forma, reparto de colores, símbolo (o letras) y su color.
function editorAvanzado(c, partido = '') {
  if (!ui.logoAvanzado || (ui.partidoLogo || '') !== partido) return `<button class="btn claro" data-a="logoAvanzado" data-v="${partido}">Personalización avanzada</button>`;
  const capas = c.capas || [];
  return `<section class="editor-escenario"><h3>Personalización avanzada</h3><div class="lienzo-insignia">${logoPartido(c)}</div>
    ${capas.map((capa,i) => `<fieldset class="ficha-bancada" data-capa="${i}"><legend>${capa.tipo==='imagen'?'Imagen':capa.tipo==='texto'?'Texto':'Símbolo'} ${i+1}</legend>
      ${capa.tipo==='texto' ? `<label class="campo">Texto libre<input data-atributo="texto" maxlength="100" value="${esc(capa.texto)}"></label>`
      : capa.tipo === 'imagen' ? '' : `<label class="campo">Símbolo<select data-atributo="simbolo"><option value="ninguno" ${capa.simbolo==='ninguno'?'selected':''}>Ningún símbolo</option>${[...EMBLEMAS,...Object.keys(SIMBOLOS_HISTORICOS)].map(k=>`<option value="${k}" ${k===capa.simbolo?'selected':''}>${SIMBOLOS_HISTORICOS[k]||k}</option>`).join('')}</select></label>`}
      <label class="campo">Rotación (grados)<input type="range" min="0" max="360" data-atributo="rotacion" value="${capa.rotacion || 0}"></label>
      <label>Color de la capa <input type="color" data-atributo="color" value="${ES_COLOR.test(capa.color)?capa.color:c.colorSimbolo || '#ffffff'}"></label>
      ${[['x','Horizontal'],['y','Vertical'],['tam','Tamaño']].map(([k,n])=>`<label class="campo">${n}<input type="range" min="${k==='tam'?1:0}" max="100" data-atributo="${k}" value="${capa[k]}"></label>`).join('')}
      ${capa.color ? `<button class="enlace" data-a="colorOriginal" data-v="${i}">Restaurar color original</button>` : ''}
      <button class="enlace" data-a="quitarCapa" data-v="${i}">Quitar capa</button></fieldset>`).join('')}
    <div class="opciones-fila">${['texto','simbolo'].map(k=>`<button class="btn claro" data-a="anadirCapa" data-v="${k}" ${capas.length>=12?'disabled':''}>Añadir ${k==='texto'?'texto':'símbolo'}</button>`).join('')}
    <label class="btn claro">Subir imagen<input class="archivo-logo" type="file" accept="image/png,image/jpeg,image/webp" ${capas.length>=12?'disabled':''}></label>
    <button class="btn claro" data-a="logoAvanzado" data-v="${partido}">Cerrar editor</button></div></section>`;
}
function htmlDisenoInsignia(c) {
  const muestras = (k, lista, actual) => lista.map(col => `<button class="muestra ${col === actual ? 'activa' : ''}" data-a="cfg" data-k="${k}" data-v="${col}" style="background:${col}" aria-label="Color ${col}" aria-pressed="${col === actual}"></button>`).join('');
  return `<div class="campo"><span>Forma de la insignia</span><div class="opciones-fila">
      ${Object.keys(FORMAS_INSIGNIA).map(f => `<button class="muestra emblema ${f === c.insignia ? 'activa' : ''}" data-a="cfg" data-k="insignia" data-v="${f}" title="${FORMAS_INSIGNIA[f]}" aria-label="${FORMAS_INSIGNIA[f]}" aria-pressed="${f === c.insignia}"><i class="forma-muestra f-${f}"></i></button>`).join('')}
    </div></div>
    <div class="campo"><span>Fondo</span><div class="opciones-fila">
      ${Object.keys(FONDOS_INSIGNIA).map(f => `<button class="muestra ${f === c.fondo ? 'activa' : ''}" data-a="cfg" data-k="fondo" data-v="${f}" style="background:${FONDOS_CSS[f](c.color, c.color2)}" title="${FONDOS_INSIGNIA[f]}" aria-label="${FONDOS_INSIGNIA[f]}" aria-pressed="${f === c.fondo}"></button>`).join('')}
    </div></div>
    ${c.fondo === 'liso' ? '' : `<div class="campo"><span>Segundo color</span><div class="opciones-fila">
      ${muestras('color2', COLORES_SEGUNDO, c.color2)}${muestraLibre('cfg-color2', c.color2, COLORES_SEGUNDO, 'Elegir el segundo color')}</div></div>`}
    <div class="campo"><span>Símbolo</span><button class="btn claro" data-a="cfgEmblema" data-v="ninguno" aria-pressed="${c.emblema==='ninguno' && !c.letras && !c.capas?.length}">Ningún símbolo</button><div class="opciones-fila emblemas">
      ${EMBLEMAS.map(e => `<button class="muestra emblema ${e === c.emblema && !c.letras ? 'activa' : ''}" data-a="cfgEmblema" data-v="${e}" title="${e}" aria-label="${e}" aria-pressed="${e === c.emblema && !c.letras}">${ico(e)}</button>`).join('')}
    </div></div>
    <div class="campo"><span>Símbolos históricos de ideologías</span><div class="opciones-fila">
      ${Object.entries(SIMBOLOS_HISTORICOS).map(([id, nombre]) => `<button class="btn claro" data-a="cfgEmblema" data-v="${id}" aria-pressed="${id === c.emblema && !c.letras}">${ico(id)} ${nombre}${id === c.emblema && !c.letras ? ico('check') : ''}</button>`).join('')}
    </div></div>
    <label class="campo"><span>O escribe letras en la insignia</span><input id="cfg-letras" maxlength="${MAX_LETRAS_EMBLEMA}" value="${esc(c.letras || '')}" placeholder="ABC" autocomplete="off" autocapitalize="characters" translate="no">
      <p class="campo-nota">Hasta ${MAX_LETRAS_EMBLEMA} letras o números. Si escribes algo, sustituye al símbolo; bórralo para volver a él.</p></label>
    ${editorAvanzado(c)}
    <div class="campo"><span>Color del símbolo</span><div class="opciones-fila">
      ${muestras('colorSimbolo', COLORES_SIMBOLO, c.colorSimbolo)}${muestraLibre('cfg-color3', c.colorSimbolo, COLORES_SIMBOLO, 'Elegir el color del símbolo')}</div></div>`;
}

// En el mapa secreto de Europa eliges qué país llevas.
function htmlPaisesEuropa(c) {
  return `<div class="campo"><span>Tu país en Europa</span><div class="paises-europa">
      ${paisesEuropa().map(P => `<button class="pais-eu ${P.id === c.paisEuropa ? 'activa' : ''}" data-a="cfgEuropa" data-v="${P.id}" aria-pressed="${P.id === c.paisEuropa}">
        <svg class="bandera" viewBox="0 0 21 14" aria-hidden="true">${P.bandera}</svg><span>${P.nombre}</span><small>${P.provincias}</small></button>`).join('')}
    </div><p class="campo-nota">Has encontrado el mapa secreto. El número de cada país son sus provincias: con muy pocas, la partida es mucho más difícil.</p></div>`;
}

// Las ideas del partido que creas: su doctrina, cuánto Estado defiende y hasta dos causas más.
function selectorTerritorial(p, rival = false) {
  return `<label class="campo"><span>Postura territorial del partido</span>
    <select ${rival ? 'data-bancada="territorial"' : 'data-territorial'}>${Object.entries(POSTURAS_TERRITORIALES).map(([id,nombre]) =>
      `<option value="${id}" ${posturaTerritorial(p) === id ? 'selected' : ''}>${nombre}</option>`).join('')}</select></label>`;
}
function htmlIdeario(c) {
  const D = DOCTRINAS[c.doctrina] || DOCTRINAS[DOCTRINA_BASE], nivel = nivelIntervencion(c), social = nivelSocial(c), forma = posturaForma(c);
  const familias = Object.keys(FAMILIAS_DOCTRINA).map(f => `<div class="doc-familia"><span>${FAMILIAS_DOCTRINA[f]}</span><div class="doc-lista">
    ${Object.keys(DOCTRINAS).filter(id => DOCTRINAS[id].familia === f && id !== 'independentismo').map(id => `<button class="doc ${D === DOCTRINAS[id] ? 'activa' : ''}" data-a="cfg" data-k="doctrina" data-v="${id}" aria-pressed="${D === DOCTRINAS[id]}">${DOCTRINAS[id].nombre}</button>`).join('')}
    </div></div>`).join('');
  const causas = Object.keys(PRINCIPIOS).filter(t => !PRINCIPIOS[t].oculto);
  // Resumen de lo que sale de todo lo elegido: qué leyes le gustan y entre quién tiene tirón.
  const a = afinidadPerfil(c), tiron = tironPerfil(c);
  const gusta = Object.keys(a).filter(t => a[t] > 0).map(t => ETIQUETAS[t]).join(', ');
  const rechaza = Object.keys(a).filter(t => a[t] < 0).map(t => ETIQUETAS[t]).join(', ');
  const chipsTiron = Object.keys(GRUPOS).map(g => (tiron[g] >= 1.12 ? chip(`${GRUPOS[g].nombre}: más tirón`, 'pos') : tiron[g] <= 0.88 ? chip(`${GRUPOS[g].nombre}: menos tirón`, 'neg') : '')).join('');
  return `<div class="campo"><span>Doctrina: las ideas de fondo de tu partido</span>
      <div class="doctrinas">${familias}</div>
      ${selectorTerritorial(c)}
      <div class="doc-ficha"><b>${D.nombre}</b><p>${D.desc}</p>
        <p class="doc-rasgo">${ico('estrella')}<span>Cuando gobiernes: ${D.rasgo.texto}</span></p></div></div>
    <div class="campo"><span>Cuánto debe intervenir el Estado en la economía</span>
      <div class="segmento oscuro cinco">${ORDEN_MODELOS.map((m, i) => `<button class="${nivel === i ? 'activa' : ''}" data-a="cfg" data-k="intervencion" data-v="${i}" aria-pressed="${nivel === i}">${MODELOS[m].nombre}</button>`).join('')}</div>
      <p class="campo-nota">${MODELOS[ORDEN_MODELOS[nivel]].desc} ${nivel === D.intervencion ? 'Es lo que suele defender esta doctrina.' : 'Te apartas de lo que suele defender esta doctrina.'}
        Si llegas al gobierno, tus votantes esperarán que apliques este modelo.</p></div>
    <div class="campo"><span>Costumbres: de progresista a conservador</span>
      <div class="segmento oscuro cinco">${NIVELES_SOCIAL.map((n, i) => `<button class="${social === i ? 'activa' : ''}" data-a="cfg" data-k="social" data-v="${i}" aria-pressed="${social === i}">${n}</button>`).join('')}</div>
      <p class="campo-nota">${DESC_SOCIAL[social]} ${social === D.social ? 'Es lo que suele defender esta doctrina.' : 'Te apartas de lo que suele defender esta doctrina.'}
        Los conservadores gustan más en el campo y los progresistas entre los jóvenes. Solo pactan entre sí los partidos que se parecen.</p></div>
    <div class="campo"><span>Monarquía o república</span>
      <div class="segmento oscuro">${Object.keys(POSTURAS_FORMA).map(f => `<button class="${forma === f ? 'activa' : ''}" data-a="cfg" data-k="forma" data-v="${f}" aria-pressed="${forma === f}">${POSTURAS_FORMA[f]}</button>`).join('')}</div>
      <p class="campo-nota">${forma === 'neutral' ? 'Tu partido no se moja: un referéndum ni le da ni le quita.' : 'Si gobiernas podrás convocar un referéndum: ganarlo te da apoyo y perderlo te lo quita.'}</p></div>
    <div class="campo"><span>Causas: hasta ${MAX_PRINCIPIOS} banderas más, o ninguna</span><div class="principios">
      ${causas.map(t => {
        const activo = c.principios.includes(t), opuesto = PRINCIPIOS[t].opuesto;
        const bloqueado = !activo && (c.principios.length >= MAX_PRINCIPIOS || c.principios.includes(opuesto));
        return `<button class="principio ${activo ? 'activa' : ''}" data-a="cfgPrincipio" data-v="${t}" aria-pressed="${activo}" ${bloqueado ? 'disabled' : ''}>
          <b>${ETIQUETAS[t]}</b><small>${PRINCIPIOS[t].desc}</small></button>`;
      }).join('')}</div></div>
    <div class="campo resumen-ideario"><span>Así queda tu partido</span>
      <div class="chips">${gusta ? chip(`Le gustan las leyes de: ${gusta}`, 'pos') : chip('Sin leyes favoritas')}${rechaza ? chip(`Rechaza las de: ${rechaza}`, 'neg') : ''}</div>
      <div class="chips">${chipsTiron || chip('El mismo tirón en todos los grupos')}</div>
      <p class="campo-nota">Las leyes que encajan con tus ideas gustan a tu partido. Las que las contradicen cuestan 1 de capital político más.</p></div>`;
}

function editorParlamento(c) {
  if (!c.listaPartidos || !c.reglas) return `<button class="btn claro" data-a="editarParlamento">${ico('parlamento')} Elegir y editar partidos</button>`;
  const mio = huecoDe(c), ids = c.listaPartidos, editables = ids;
  const id = editables.includes(ui.partidoEditor) ? ui.partidoEditor : editables[0];
  const p = partidoEscenario(c, id), ed = c.ediciones?.[id] || {}, zonas = regionesConfig(c);
  return `<section class="editor-escenario"><h3>${ico('parlamento')} Composición del parlamento</h3>
    <div class="bancadas">${ids.map(pid => {
      const propio = pid === mio && c.propio, perfil = propio ? c : partidoEscenario(c, pid);
      return `<button class="bancada" data-a="partidoEditor" data-v="${pid}" aria-pressed="${pid === id}">
        ${logoPartido(perfil)}<span><b>${esc(propio ? c.partido : perfil.nombre)}</b><small>${pid === mio ? 'Tu partido · ' : ''}${etiquetaDoctrina(perfil)}</small></span></button>`;
    }).join('')}</div>
    <div class="ficha-bancada" data-editor="${id}">
      ${id === mio ? '' : `<label class="campo"><span>Partido que ocupa esta plaza</span><select data-bancada="plaza">${Object.entries(CATALOGO_PARTIDOS).filter(([pid]) => pid === id || !ids.includes(pid)).map(([pid, P]) => `<option value="${pid}" ${id === pid ? 'selected' : ''}>${P.nombre}</option>`).join('')}</select></label>`}
      ${id === mio && c.propio ? '<button class="btn claro" data-a="paso" data-v="2">Editar identidad de tu partido</button>' : `
      <label class="campo"><span>Nombre del partido</span><input data-bancada="nombre" maxlength="40" value="${esc(p.nombre)}"></label>
      <label class="campo"><span>Ideología</span><select data-bancada="doctrina">${Object.entries(FAMILIAS_DOCTRINA).map(([f, nombre]) =>
        `<optgroup label="${nombre}">${Object.entries(DOCTRINAS).filter(([k, D]) => D.familia === f && k !== 'independentismo').map(([k, D]) => `<option value="${k}" ${k === p.doctrina ? 'selected' : ''}>${D.nombre}</option>`).join('')}</optgroup>`).join('')}</select></label>
      ${selectorTerritorial(p,true)}
      <p class="campo-nota">${DOCTRINAS[p.doctrina].desc}</p>
      <label class="color-bancada">Color del partido <input data-bancada="color" type="color" value="${p.color}"></label>
      <label class="campo"><span>Símbolo</span><select data-bancada="emblema"><option value="ninguno" ${p.emblema==='ninguno'?'selected':''}>Ningún símbolo</option>${[...EMBLEMAS,...Object.keys(SIMBOLOS_HISTORICOS)].map(k=>`<option value="${k}" ${p.emblema===k?'selected':''}>${SIMBOLOS_HISTORICOS[k]||k}</option>`).join('')}</select></label>${editorAvanzado(p,id)}`}
      <label class="campo"><span>Representante</span><input data-bancada="representante" maxlength="40" placeholder="Al azar" value="${esc(id === mio ? c.lider : ed.representante || '')}"></label>
      <label class="campo"><span>Escaños iniciales · ${ESCANOS} en total</span><input type="number" data-bancada="escanos" min="0" max="${ESCANOS}" placeholder="Reparto automático" value="${ed.escanos ?? ''}"></label>
      <label class="campo"><span>Bloque de pacto</span><select data-bancada="bloque">${[0,1,2,3,4,5].map(n=>`<option value="${n}" ${+ed.bloque===n?'selected':''}>${n?'Bloque '+n:'Según afinidad'}</option>`).join('')}</select></label>
      <p class="campo-nota">Los partidos del mismo bloque son socios. Para pactar con una bancada de otro bloque, cambia su asignación.</p>
      <h4>Candidaturas por comunidad</h4><div class="filtros-escenario">${zonas.map(z=>`<button data-a="candidatura" data-k="${id}" data-v="${z}" aria-pressed="${!ed.territorios?.some(r=>zonas.includes(r)) || ed.territorios.includes(z)}">${z}</button>`).join('')}</div>
    </div><button class="enlace" data-a="parlamentoAzar">Volver al sorteo de partidos</button></section>`;
}

function pasoPais(c) {
  return `<label class="campo"><span>Nombre de tu país</span><input id="cfg-pais" maxlength="18" value="${esc(c.pais)}" autocomplete="off"></label>
    <div class="campo"><span>Su color en el mapa</span><div class="opciones-fila">
      ${COLORES_PAIS.map(col => `<button class="muestra ${col === c.colorPais ? 'activa' : ''}" data-a="cfg" data-k="colorPais" data-v="${col}" style="background:${col}" aria-label="Color ${col}" aria-pressed="${col === c.colorPais}"></button>`).join('')}
    </div></div>
    <div class="campo"><span>Forma del Estado</span>${tarjetasOpcion('estado', FORMAS_ESTADO, c.estado, 'dos')}</div>
    ${esEuropa(c.semilla) ? htmlPaisesEuropa(c) : `<div class="campo"><span>Tamaño del mundo</span>${tarjetasOpcion('tamano', TAMANOS, c.tamano)}</div>`}
    <div class="campo"><span>Partidos en el parlamento</span><div class="segmento oscuro">
      ${Object.keys(NUM_PARTIDOS).map(n => `<button class="${+c.nPartidos === +n ? 'activa' : ''}" data-a="cfg" data-k="nPartidos" data-v="${n}" aria-pressed="${+c.nPartidos === +n}">${n} · ${NUM_PARTIDOS[n]}</button>`).join('')}
    </div><p class="campo-nota">${c.reglas && c.listaPartidos ? 'Elige una bancada para editarla.' : 'Los partidos se sortean al empezar. Puedes elegir tú la composición.'}</p></div>
    ${tutorialCompleto() ? '' : editorParlamento(c)}
    <div class="campo"><button class="btn claro" data-a="mapaEuropa">${ico('globo')} ${esEuropa(c.semilla) ? 'Volver al mapa ficticio' : 'Jugar en el mapa de Europa'}</button></div>
    <div class="campo"><span>Mapa: cada número da un mundo distinto</span><div class="semilla">
      <input id="cfg-semilla" maxlength="7" value="${c.semilla}" aria-label="Número del mapa" autocomplete="off" autocapitalize="characters" translate="no">
      <button class="btn claro" data-a="otroMapa">${ico('mapa')} Generar otro</button></div></div>`;
}

function htmlNuevaPartida() {
  const c = ui.cfg, paso = ui.paso;
  const pasos = PASOS_NUEVA.map((nombre, i) => `<li class="${i + 1 < paso ? 'hecho' : ''} ${i + 1 === paso ? 'actual' : ''}">
    <button data-a="paso" data-v="${i + 1}" aria-current="${i + 1 === paso ? 'step' : 'false'}"><i>${i + 1 < paso ? ico('check') : ''}</i><span>${nombre}</span></button></li>`).join('');
  const cuerpo = paso === 1 ? pasoTu(c) : paso === 2 ? pasoPartido(c) : pasoPais(c);
  const final = paso === PASOS_NUEVA.length;
  return `<button class="enlace" data-a="menuPrincipal">${ico('atras')} Volver al menú</button>
    <h2 class="menu-h2">Partida nueva</h2>
    <ol class="pasos sobre-sala">${pasos}</ol>
    ${cuerpo}
    ${final && errorEscenario(c) ? `<p role="alert">${errorEscenario(c)}</p>` : ''}
    <div class="botones-paso">
      ${paso > 1 ? `<button class="btn claro" data-a="paso" data-v="${paso - 1}">${ico('atras')} Atrás</button>` : ''}
      ${final ? `<button class="btn laton grande" data-a="empezar" ${errorEscenario(c) ? 'disabled' : ''}>${c.modo === 'carrera' ? 'Empezar la carrera' : c.modo === 'provincial' ? 'Fundar el partido' : 'Empezar a gobernar'}</button>`
        : `<button class="btn laton grande" data-a="paso" data-v="${paso + 1}">Siguiente: ${PASOS_NUEVA[paso].toLowerCase()}</button>`}
    </div>`;
}

function renderMenu() {
  const nueva = ui.menu === 'nueva', c = ui.cfg;
  const caja = $('#menu-caja');
  ponerHTML(caja, ui.menu === 'multi' ? htmlMenuMulti() : nueva ? htmlNuevaPartida() : htmlMenuPrincipal());
  caja.classList.toggle('formulario', ui.menu === 'multi' || nueva);
  if (ui.menuAnim) {
    caja.classList.remove('entra');
    void caja.offsetWidth;
    caja.classList.add('entra');
    ui.menuAnim = false;
  }
  // A la derecha: el mapa en el paso del país y el hemiciclo en todo lo demás.
  const colorCentro = nueva && c.propio ? c.color : CATALOGO_PARTIDOS.uc.color;
  ponerHTML($('#menu-hero'), nueva && ui.paso === 3 ? vistaMundo() : heroHemiciclo(colorCentro));
}

// ---------- Ventanas comunes ----------

function interruptor(k, etiqueta) {
  return `<div class="op-fila"><span>${etiqueta}</span>
    <button class="interruptor" role="switch" aria-checked="${opciones[k]}" aria-label="${etiqueta}" data-a="alternar" data-k="${k}"><i></i></button></div>`;
}

function segmento(k, etiqueta, valores) {
  return `<div class="op-fila"><span>${etiqueta}</span><div class="segmento">
    ${Object.keys(valores).map(v => `<button class="${opciones[k] === v ? 'activa' : ''}" data-a="opcion" data-k="${k}" data-v="${v}" aria-pressed="${opciones[k] === v}">${valores[v]}</button>`).join('')}
  </div></div>`;
}

function htmlGuardados() {
  const enJuego = ui.pantalla === 'juego';
  const puedeGuardar = enJuego && !enRed() && !enTutorial();
  return `<h2>${ico('libro')} Partidas guardadas</h2>
    ${ui.mensajeGuardado ? `<p role="status">${esc(ui.mensajeGuardado)}</p>` : ''}
    ${RANURAS_GUARDADO.map(id => {
      const partida = cargar(id);
      const resumen = partida ? `${esc(partida.config.partido)} · ${esc(partida.config.pais)} · ${fecha(partida.mes)}` : 'Vacía';
      const confirmar = ui.operacionGuardado?.id === id && ui.operacionGuardado;
      return `<section class="tarjeta"><b>Ranura ${id}</b><p>${resumen}</p><div class="opciones-fila">
        ${confirmar ? `<button class="btn laton" data-a="confirmarGuardado">Confirmar ${confirmar.tipo === 'guardar' ? 'sobrescritura' : 'carga'}</button>
          <button class="btn" data-a="cancelarGuardado">Cancelar</button>` : `
          ${puedeGuardar ? `<button class="btn" data-a="ranuraGuardado" data-v="${id}" data-k="guardar">${partida ? 'Sobrescribir' : 'Guardar aquí'}</button>` : ''}
          <button class="btn" data-a="ranuraGuardado" data-v="${id}" data-k="cargar" ${partida ? '' : 'disabled'}>Cargar</button>`}</div></section>`;
    }).join('')}
    <button class="btn principal" data-a="abrir" data-v="${enJuego ? 'pausa' : ''}">Volver</button>`;
}

function htmlMenuPartida() {
  const salida = enRed() ? (soyAnfitrion() ? 'Cerrar la sala y volver al menú' : 'Salir de la sala') : 'Volver al menú principal';
  return `<h2>${ico('casa')} Menú de partida</h2>
    <div class="op-partida">
      <button class="btn principal" data-a="cerrar">${ico('play')} Seguir jugando</button>
      <button class="btn" data-a="abrir" data-v="opciones">${ico('engranaje')} Ajustes</button>
      ${!enRed() && !enTutorial() ? `<button class="btn" data-a="abrir" data-v="guardados">${ico('libro')} Guardar o cargar partida</button>` : ''}
      <button class="btn" data-a="abrir" data-v="ayuda">${ico('ayuda')} Cómo se juega</button>
      <button class="btn" data-a="${enTutorial() && !enRed() ? 'tutSalir' : 'salirMenu'}">${ico('casa')} ${salida}</button>
    </div>`;
}

function htmlOpciones() {
  const enJuego = ui.pantalla === 'juego';
  return `<h2>${ico('engranaje')} Opciones</h2>
    <div class="op-fila"><span>Idioma</span>${htmlIdiomas().replace('class="idiomas"', 'class="segmento idioma"')}</div>
    ${segmento('tema', 'Aspecto', { claro: `${ico('sol')} Sala`, oscuro: `${ico('luna')} Noche` })}
    ${segmento('texto', 'Tamaño del texto', { normal: 'Normal', grande: 'Grande' })}
    ${interruptor('animaciones', 'Animaciones')}
    ${interruptor('sonido', 'Sonido')}
    <div class="op-fila ${opciones.sonido ? '' : 'apagada'}"><span>Volumen</span>
      <input type="range" id="op-volumen" min="0" max="100" step="5" value="${Math.round(opciones.volumen * 100)}" aria-label="Volumen" ${opciones.sonido ? '' : 'disabled'}></div>
    ${interruptor('asesora', 'Consejos de la asesora')}
    ${interruptor('avisos', 'Avisos emergentes')}
    ${interruptor('rotulos', 'Nombres de provincias en el mapa')}
    <div class="op-partida">
      <button class="btn" data-a="abrir" data-v="privacidad">${ico('periodico')} Política de privacidad</button>
      ${EN_APP ? `<button class="btn" data-a="preferenciasAnuncios">${ico('megafono')} Preferencias de anuncios</button>` : ''}
      ${enJuego && enRed() ? `<button class="btn" data-a="salirMenu">${ico('casa')} ${soyAnfitrion() ? 'Cerrar la sala y salir (se guarda para reanudarla)' : 'Salir de la partida'}</button>`
      : enJuego && enTutorial() ? `<button class="btn" data-a="tutSalir">${ico('casa')} Salir del tutorial</button>`
      : enJuego ? `<button class="btn" data-a="salirMenu">${ico('casa')} Guardar y salir al menú</button>
        <button class="btn" data-a="abrir" data-v="confirmar">${ico('usuario')} Empezar otra partida</button>`
      : cargar() ? `<button class="btn" data-a="borrarPartida">${ico('papelera')} Borrar la partida guardada</button>` : ''}
    </div>
    <button class="btn principal" data-a="cerrar">Cerrar</button>`;
}

function htmlAyuda(esIntro) {
  const punto = (icono, titulo, texto) => `<li>${ico(icono)}<div><b>${titulo}</b><span>${texto}</span></div></li>`;
  if (esIntro && estado.modo === 'carrera' && !esProvincial(estado)) {
    return `<h2>Tu primer día en el Parlamento</h2>
      <p>${esc(estado.config.lider)}, acabas de salir elegido diputado por ${esc(estado.config.partido)}. Gobierna ${PARTIDOS[estado.gobiernoIA].nombre}
        y tu partido lo dirige ${LIDER_INICIAL}. Cada turno es un mes.</p>
      <ul class="ayuda">
        ${punto('megafono', 'Hazte un nombre', 'Interviene en el pleno y sal en televisión para ganar prestigio.')}
        ${punto('gente', 'Gánate al partido', `Dentro de ${MES_CONGRESO} meses hay congreso. Para dirigirlo necesitas más apoyo que ${LIDER_INICIAL}.`)}
        ${punto('parlamento', 'Toma postura', 'Presenta tus propias leyes y decide qué dices de las del gobierno.')}
        ${punto('urna', 'Gana las elecciones', usaPactos(estado) ? `Ya como líder, haz promesas y campaña. Gobiernas con ${MAYORIA} escaños, tú solo o pactando con partidos afines.` : 'Ya como líder, haz promesas y campaña. Si tu partido es el más votado, gobiernas.')}
        ${punto('estrella', 'Capital político', 'Se gasta en casi todo lo que haces. Recuperas 2 cada mes.')}
      </ul>
      <p class="nota">Si pierdes el congreso o el liderazgo no se acaba la partida, pero el partido te marcará una directiva. Si no la cumples, te expulsa.</p>
      <button class="btn principal" data-a="cerrar">Empezar la carrera</button>`;
  }
  const promesas = esIntro && estado.promesas.length ? ` Tienes 12 meses para cumplir tus ${estado.promesas.length} promesas: las verás en Parlamento.` : '';
  return `<h2>${esIntro ? `Bienvenido al gobierno, ${esc(estado.config.lider)}` : 'Cómo se juega'}</h2>
    <p>${esIntro ? `${esc(estado.config.partido)} ha ganado las elecciones en ${esc(estado.config.pais)}.${promesas}`
      : 'En la carrera política empiezas como diputado: gana prestigio, hazte con el partido y vence en las elecciones. Con un partido provincial empiezas sin escaños y creces abriendo sedes. Después, o si eliges gobierno directo, diriges el país así:'}
      Cada turno es un mes y las elecciones llegan cada ${esIntro ? MESES_LEGISLATURA + ' meses' : 'legislatura'}.</p>
    <ul class="ayuda">
      ${punto('martillo', 'Construye', 'Pulsa una provincia y levanta granjas, minas, fábricas, puertos y más.')}
      ${punto('parlamento', 'Aprueba leyes', 'Necesitas más votos a favor que en contra. Negocia con los otros partidos.')}
      ${punto('estrella', 'Pacta para gobernar', `Sin ${MAYORIA} de los ${ESCANOS} escaños necesitas socios de ideas cercanas. Cada uno pide una ley a cambio.`)}
      ${punto('balanza', 'Elige tu modelo económico', 'En Economía decides cuánto interviene el Estado. Tus votantes esperan el que defiende tu partido.')}
      ${punto('maletin', 'Forma gobierno', 'Cada ministro da una ventaja. Uno de otro partido te acerca a ese partido.')}
      ${punto('gente', 'Cuida a la gente', 'El apoyo de obreros, empresarios, campesinos y jóvenes decide tus escaños.')}
      ${punto('bandera', 'Haz diplomacia', 'Tratados y alianzas con los vecinos dan dinero, estabilidad e influencia.')}
      ${punto('espadas', 'Defiéndete o conquista', 'Recluta regimientos, declara guerras y ocupa provincias. Los vecinos también pelean entre sí.')}
    </ul>
    <p class="nota">Si pierdes las elecciones, la deuda pasa de −400 o la estabilidad baja de 25, caes del gobierno y pasas a la oposición con una
      directiva de tu partido: incumplirla acaba la partida. También la acaba que ocupen todo tu país o que te pillen en un caso de corrupción.
      Atajos: espacio pasa de mes, los números cambian de pestaña y «?» abre esta ayuda.</p>
    <div class="botones"><button class="btn principal" data-a="cerrar">${esIntro ? 'Empezar a gobernar' : 'Entendido'}</button>
      ${!esIntro && ui.pantalla === 'menu' ? '<button class="btn" data-a="tutorial">Hacer el tutorial</button>' : ''}</div>`;
}

function htmlConfirmar() {
  return `<h2>¿Empezar otra partida?</h2>
    <p>La partida actual se sustituirá por la nueva en cuanto empieces a jugar.</p>
    <div class="botones"><button class="btn principal" data-a="irNueva">Crear partida nueva</button>
    <button class="btn" data-a="cerrar">Seguir con esta</button></div>`;
}
