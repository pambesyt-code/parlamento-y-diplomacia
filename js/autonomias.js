'use strict';

// Los mapas ficticios usan tres distritos geográficos. España conserva sus comunidades históricas.
const DISTRITOS = ['Occidente', 'Centro', 'Oriente'];
function constituirComunidades(s) {
  const orden = provinciasJugador().slice().sort((a,b) => a.x - b.x);
  return Object.fromEntries(orden.map((p,i) => [p.id, p.comunidad || DISTRITOS[Math.floor(i * 3 / orden.length)]]));
}
function regionesConfig(c) {
  return esEuropa(c.semilla) && c.paisEuropa === 'es' ? [...new Set(ESPANA.map(p => p[1]))].sort() : DISTRITOS;
}
function candidatura(s, pid, zona) {
  const lista = s.config.reglas && s.config.ediciones?.[pid]?.territorios;
  return !lista?.length || !lista.some(r => Object.values(s.comunidades).includes(r)) || lista.includes(zona);
}
function cocientes(pesos, total) {
  const ids = Object.keys(pesos).filter(id => pesos[id] > 0);
  const reparto = Object.fromEntries(Object.keys(pesos).map(id => [id,0]));
  if (!ids.length) return reparto;
  for (let i=0; i<total; i++) {
    const gana = ids.reduce((a,b) => pesos[a]/(1+reparto[a]) >= pesos[b]/(1+reparto[b]) ? a : b);
    reparto[gana]++;
  }
  return reparto;
}
function eleccionesTerritoriales(s, azar, autonomicas = false) {
  const resultados = {}, mias = Object.keys(s.comunidades).filter(id => PROV_POR_ID[id]);
  const habitantes = Object.fromEntries(mias.map(id => [id, PROV_POR_ID[id].pob]));
  const cupos = cocientes(habitantes, ESCANOS - mias.length);
  const nacional = Object.fromEntries(s.partidos.map(id => [id,0]));
  for (const id of mias) {
    const zona = s.comunidades[id], votos = votoProvincia(s,id,azar);
    if (autonomicas) {
      const urna = resultados[zona] ||= Object.fromEntries(s.partidos.map(pid => [pid,0]));
      for (const pid of s.partidos) urna[pid] += votos[pid]*habitantes[id] *
        (1 + (s.campanaRegional?.[zona] && pid === ID_JUGADOR ? 0.12 : 0)
          + (s.ejecutivos?.[zona]?.partido === pid ? Math.min(0.12,s.ejecutivos[zona].cumplidos*0.03) : 0));
    } else {
      const reparto = cocientes(votos,1+cupos[id]);
      for (const pid of s.partidos) nacional[pid] += reparto[pid];
    }
  }
  if (!autonomicas) return nacional;
  return Object.fromEntries(Object.entries(resultados).map(([zona,v]) =>
    [zona,cocientes(v, 110)]));
}
function errorEscenario(c) {
  if (!c.reglas || !c.listaPartidos) return '';
  const ids = c.listaPartidos, cifras = ids.map(id => c.ediciones?.[id]?.escanos);
  const total = cifras.reduce((n,v) => n+(v ?? 0),0);
  if (total > ESCANOS || (cifras.every(v => v != null) && total !== ESCANOS)) return 'Los escaños asignados deben sumar 350 o dejar una bancada en reparto automático.';
  const zonas = regionesConfig(c);
  const sin = zonas.find(z => ids.every(id => {
    const lista = c.ediciones?.[id]?.territorios;
    return lista?.some(r => zonas.includes(r)) && !lista.includes(z);
  }));
  return sin ? 'Falta una candidatura en ' + sin : '';
}
function escanosEscenario(s) {
  const ed = s.config.ediciones;
  if (!ed || !s.partidos.some(id => ed[id]?.escanos != null)) return null;
  const libres = {}, fijos = {};
  for (const id of s.partidos) {
    if (ed[id]?.escanos == null) libres[id] = Math.max(1,s.escanos[id]);
    else fijos[id] = ed[id].escanos;
  }
  return {...fijos,...cocientes(libres, ESCANOS-Object.values(fijos).reduce((a,b)=>a+b,0))};
}
const bloqueConfigurado = (s,id) => s.config.ediciones?.[id]?.bloque || 0;
const PLANES_REGIONALES={granja:'Plan agrario',mercado:'Mercado municipal',universidad:'Campus público',becas:'Becas de formación'};
function autonomiaPropia(s,t) {
  return !s.leyes.centralismo && !!(s.leyes.descentralizacion || (t==='granja'?s.leyes.agrario:t==='mercado'?s.leyes.infraestructuras:s.leyes.educacion));
}
function constituirEjecutivos(s) {
  const antes=s.ejecutivos || {};
  s.ejecutivos={};
  for (const [zona,v] of Object.entries(s.asambleas)) {
    const orden=Object.keys(v).filter(id=>v[id]>0).sort((a,b)=>v[b]-v[a] || Number(b===antes[zona]?.partido)-Number(a===antes[zona]?.partido));
    let partido=orden[0], socios=[];
    for (const candidato of orden) {
      let apoyos=v[candidato];
      const aliados=[];
      const afines=orden.filter(id=>id!==candidato && distanciaIdeologica(s,candidato,id)<=DISTANCIA_PACTO)
        .sort((a,b)=>distanciaIdeologica(s,candidato,a)-distanciaIdeologica(s,candidato,b));
      for (const id of afines) {
        if (apoyos>=56) break;
        aliados.push(id); apoyos+=v[id];
      }
      if (apoyos>=56) { partido=candidato; socios=aliados; break; }
    }
    s.ejecutivos[zona]={partido,socios,caja:antes[zona]?.caja ?? 100,cumplidos:0,siguiente:s.mes+1,
      resumen:antes[zona]?(antes[zona].partido===partido?'Revalida la presidencia':'Cambio de gobierno'):'Primera investidura'};
  }
}
function iniciativaRegional(s,zona,t) {
  if (!Object.hasOwn(PLANES_REGIONALES,t)) return null;
  const g=s.ejecutivos[zona];
  if(t==='becas') return g.caja>=35?{tipo:t}:null;
  const prov=Object.keys(s.comunidades).find(id=>s.comunidades[id]===zona && PROV_POR_ID[id]?.pais===s.nacion && s.edificios[id] && puedeConstruir(s,id,t,g.caja).ok);
  return prov?{tipo:t,prov}:null;
}
function resolverRegional(s,zona,aprobar) {
  const g=s.ejecutivos[zona], p=g.pendiente;
  if (!p) return;
  const coste=p.prov?costeEdificio(s,p.tipo):35;
  if (!aprobar) g.resumen='El Estado rechazó el proyecto.';
  else if (g.caja<coste || (p.prov && (PROV_POR_ID[p.prov]?.pais!==s.nacion || !puedeConstruir(s,p.prov,p.tipo,g.caja).ok))) g.resumen='Proyecto retirado por falta de recursos o suelo disponible.';
  else {
    g.caja-=coste; g.cumplidos++;
    if (p.prov) {
      s.obras.push({prov:p.prov,tipo:p.tipo,meses:EDIFICIOS[p.tipo].meses,regional:zona}); s.cuenta.obras++;
      g.resumen='Obra iniciada en '+PROV_POR_ID[p.prov].nombre+': '+EDIFICIOS[p.tipo].nombre;
    } else g.resumen='Becas concedidas a estudiantes de la comunidad.';
  }
  g.pendiente=null; g.siguiente=s.mes+12;
  noticia(s,zona+' · '+g.resumen);
}
function decisionRegional(s,d) {
  const z=d.zona;
  if (!s.comunidades || !Object.values(s.comunidades).includes(z)) return;
  if(d.v==='campana') {
    if(s.proximasAutonomicas-s.mes>3 || s.cp<1 || !candidatura(s,ID_JUGADOR,z) || s.campanaRegional?.[z]) return;
    (s.campanaRegional ||= {})[z]=true; s.cp--; return;
  }
  const g=s.ejecutivos?.[z];
  if (!g) return;
  if (['si','no'].includes(d.v)) {
    if (s.modo==='gobierno' && g.pendiente && !autonomiaPropia(s,g.pendiente.tipo)) resolverRegional(s,z,d.v==='si');
  } else if (g.partido===ID_JUGADOR && !g.pendiente && s.mes>=g.siguiente) {
    g.pendiente=iniciativaRegional(s,z,d.v);
    if (g.pendiente && autonomiaPropia(s,d.v)) resolverRegional(s,z,true);
  }
}
function renovarAutonomias(s) {
  if (!s.comunidades) return;
  if (s.mes===s.proximasAutonomicas-3) noticia(s,'Comienza la campaña autonómica. Organiza actos territoriales desde Parlamento.');
  if (s.mes>=s.proximasAutonomicas) {
    s.asambleas=eleccionesTerritoriales(s,true,true); constituirEjecutivos(s);
    s.campanaRegional={}; s.proximasAutonomicas=s.mes+48;
    noticia(s,'Noche electoral autonómica. Tu partido presidirá '+Object.values(s.ejecutivos).filter(g=>g.partido===ID_JUGADOR).length+' gobiernos territoriales.');
  } else if (s.asambleas && !s.ejecutivos) constituirEjecutivos(s);
  for (const [z,g] of Object.entries(s.ejecutivos || {})) {
    g.caja=Math.min(500,g.caja+(s.leyes.centralismo?4:s.leyes.descentralizacion?12:8));
    if (!g.pendiente && g.partido!==ID_JUGADOR && s.mes>=g.siguiente) {
      const af=afinidadDe(s,g.partido), prioridad=af.agrario>0?'granja':af.mercado>0?'mercado':'universidad';
      g.pendiente=[prioridad,'granja','mercado','becas'].map(t=>iniciativaRegional(s,z,t)).find(Boolean);
    }
    if (g.pendiente && (autonomiaPropia(s,g.pendiente.tipo) || s.modo==='carrera')) resolverRegional(s,z,true);
  }
}
