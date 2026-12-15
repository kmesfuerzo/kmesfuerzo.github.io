/* kmesfuerzo · buscador, filtros, calculadora y clasificación. Sin dependencias ni datos enviados a ningún servidor. */
(function () {
  'use strict';

  function norm(t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function hms(t) {
    t = Math.round(t);
    if (t < 3600) return Math.floor(t / 60) + "' " + dos(t % 60) + '"';
    return Math.floor(t / 3600) + 'h ' + dos(Math.floor(t % 3600 / 60)) + "' " + dos(t % 60) + '"';
  }
  function ritmo(t, km) {
    var q = Math.round(t / km);
    return Math.floor(q / 60) + ':' + dos(q % 60);
  }
  function el(etiqueta, clase, texto) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  window.kme = { norm: norm, hms: hms, ritmo: ritmo, el: el };

  /* --- Búscate ------------------------------------------------------------ */
  var busca = document.querySelector('[data-busca]');
  if (busca) {
    var campo = busca.querySelector('input'), salida = document.getElementById('busca-res');
    var indice = null, cargando = null, MAX = 30;
    var cargar = function () {
      if (!cargando) {
        cargando = fetch(busca.getAttribute('data-busca')).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        }).then(function (d) {
          d.filas.forEach(function (f) { f.push(norm(f[0] + ' ' + (f[6] || ''))); });   /* nombre y club, para buscar */
          indice = d;
        });
      }
      return cargando;
    };
    var pintar = function () {
      var q = norm(campo.value);
      salida.textContent = '';
      if (!q) return;
      if (!indice.filas.length) {
        salida.appendChild(el('p', '', 'Todavía no hay clasificaciones cargadas. Vuelve después de la próxima carrera.'));
        return;
      }
      if (q.length < 3) {
        salida.appendChild(el('p', '', 'Escribe al menos tres letras.'));
        return;
      }
      var partes = q.split(' ');
      var hallados = indice.filas.filter(function (f) {
        return partes.every(function (p) { return f[7].indexOf(p) !== -1; });
      });
      var n = hallados.length;
      salida.appendChild(el('p', '', n === 0 ? 'No hay nadie con ese nombre o club en las carreras analizadas. Prueba solo con un apellido.'
        : n === 1 ? '1 resultado' : n > MAX ? n + ' resultados. Se muestran los ' + MAX + ' primeros: afina la búsqueda.' : n + ' resultados'));
      if (!n) return;
      var lista = el('ul');
      hallados.slice(0, MAX).forEach(function (f) {
        var c = indice.carreras[f[1]], g = f[2], li = el('li');
        var quien = el('div', 'quien');
        quien.appendChild(el('strong', '', f[0]));
        if (f[6]) quien.appendChild(el('span', '', f[6]));
        quien.appendChild(el('span', '', c[1] + ' · ' + c[2] + ' · ' + f[3] + (g === 'm' ? '.ª' : '.º') + ' ' + (g === 'm' ? 'mujeres' : 'hombres') + ' · ' + hms(f[4])));
        li.appendChild(quien);
        if (f[5] !== null) {
          var pts = el('div', 'pts', f[5] + ' ');
          pts.appendChild(el('small', '', 'puntos'));
          li.appendChild(pts);
        }
        var enlaces = el('div', 'enlaces');
        var a = el('a', '', 'Ver en la clasificación');
        a.href = 'carreras/' + c[0] + '/#' + g + '-' + f[3];
        var b = el('a', '', 'Tarjeta para compartir');
        b.href = 'tarjeta/?c=' + encodeURIComponent(c[0]) + '&g=' + g + '&p=' + f[3];
        enlaces.appendChild(a); enlaces.appendChild(b);
        li.appendChild(enlaces);
        lista.appendChild(li);
      });
      salida.appendChild(lista);
    };
    var buscar = function () {
      cargar().then(pintar).catch(function () {
        salida.textContent = '';
        salida.appendChild(el('p', '', 'No se ha podido cargar el buscador. Recarga la página e inténtalo de nuevo.'));
      });
    };
    var espera;
    busca.addEventListener('submit', function (ev) { ev.preventDefault(); buscar(); });
    campo.addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(buscar, 250); });
    campo.addEventListener('focus', cargar, { once: true });
  }

  /* --- Carreras por isla ---------------------------------------------------- */
  var filtro = document.querySelector('[data-filtro-islas]');
  if (filtro) {
    filtro.hidden = false;
    var tarjetas = document.querySelectorAll('.carreras > li');
    filtro.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      filtro.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var isla = b.getAttribute('data-isla');
      tarjetas.forEach(function (li) { li.hidden = !!isla && li.getAttribute('data-isla') !== isla; });
    });
  }

  /* --- Calculadora ------------------------------------------------------------ */
  function leerTiempo(txt) {
    var m = String(txt).trim().match(/^(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}))?\D*$/);
    if (!m) return null;
    var h = +m[1], mi = +m[2], s = m[3] === undefined ? 0 : +m[3];
    if (mi > 59 || s > 59) return null;
    return (h * 3600 + mi * 60 + s) || null;
  }
  var calc = document.querySelector('[data-calc]');
  if (calc) {
    var entrada = calc.querySelector('input[type="text"]'), pts = calc.querySelector('[data-puntos]'), det = calc.querySelector('[data-detalle]');
    var unidad = calc.querySelector('[data-unidad]'), rit = calc.querySelector('[data-ritmo]');
    var calcular = function () {
      var t = leerTiempo(entrada.value);
      entrada.setAttribute('aria-invalid', !t && entrada.value.trim() ? 'true' : 'false');
      var esc = calc.querySelector('input[name="escala"]:checked');
      var escala = esc && esc.value === 'm' ? 'm' : 'h';
      /* La tabla de puntos sigue a la escala elegida. */
      document.querySelectorAll('[data-escala]').forEach(function (b) { b.hidden = b.getAttribute('data-escala') !== escala; });
      var t1000 = parseFloat(calc.getAttribute('data-' + escala));
      if (!t) {
        pts.textContent = '—'; unidad.hidden = true; rit.textContent = '';
        det.textContent = entrada.value.trim() ? 'Usa el formato h:mm:ss, por ejemplo 2:00:15' : 'Escribe tu tiempo, por ejemplo 2:00:15';
        return;
      }
      /* Tres líneas: los puntos, el tiempo y el ritmo. */
      pts.textContent = Math.round(1000 * t1000 / t); unidad.hidden = false;
      det.textContent = hms(t);
      rit.textContent = ritmo(t, parseFloat(calc.getAttribute('data-km'))) + ' min/km';
    };
    calc.addEventListener('input', calcular);
    calc.addEventListener('submit', function (ev) { ev.preventDefault(); calcular(); });
    calcular();
  }

  /* --- Clasificación: género, categoría, nombre y fila enlazada ------------- */
  var clasif = document.querySelector('[data-clasif]');
  if (clasif) {
    var controles = clasif.querySelector('[data-controles]'), cuenta = clasif.querySelector('[data-cuenta]');
    var cat = clasif.querySelector('#f-cat'), nombre = clasif.querySelector('#f-nombre');
    var chips = clasif.querySelectorAll('[data-genero]'), bloques = clasif.querySelectorAll('[data-tabla]');
    var genero = chips.length ? chips[0].getAttribute('data-genero') : null;
    controles.hidden = false;
    var aplicar = function () {
      var q = norm(nombre.value), partes = q ? q.split(' ') : [], visibles = 0, total = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-genero') === genero ? 'true' : 'false'); });
      bloques.forEach(function (b) {
        var activo = b.getAttribute('data-tabla') === genero;
        b.hidden = !activo;
        if (!activo) return;
        b.querySelectorAll('tbody tr').forEach(function (tr) {
          var n = tr.getAttribute('data-nombre');
          var ok = (!cat.value || tr.getAttribute('data-cat') === cat.value) && partes.every(function (p) { return n.indexOf(p) !== -1; });
          tr.hidden = !ok; total++; if (ok) visibles++;
        });
      });
      cuenta.textContent = visibles === total ? total + ' participantes' : 'Se muestran ' + visibles + ' de ' + total;
    };
    chips.forEach(function (c) { c.addEventListener('click', function () { genero = c.getAttribute('data-genero'); aplicar(); }); });
    cat.addEventListener('change', aplicar);
    nombre.addEventListener('input', aplicar);
    var irAFila = function () {
      var m = location.hash.match(/^#([hm])-(\d+)$/), fila = m && document.getElementById(m[1] + '-' + m[2]);
      if (!fila) return;
      genero = m[1]; cat.value = ''; nombre.value = '';
      aplicar();
      clasif.querySelectorAll('tr.marcada').forEach(function (tr) { tr.classList.remove('marcada'); });
      fila.classList.add('marcada');
      fila.scrollIntoView({ block: 'center' });
    };
    aplicar();
    irAFila();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(irAFila);   /* al cargar la tipografía cambia la altura de las filas */
    window.addEventListener('hashchange', irAFila);
  }
})();
