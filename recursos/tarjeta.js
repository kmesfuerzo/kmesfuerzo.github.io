/* kmesfuerzo · tarjeta para compartir (1080 × 1920). Se dibuja en el navegador; no se sube a ningún sitio. */
(function () {
  'use strict';
  var caja = document.querySelector('[data-tarjeta]');
  if (!caja) return;
  var lienzo = caja.querySelector('canvas'), titulo = caja.querySelector('[data-titulo]'), texto = caja.querySelector('[data-texto]');
  var F = "'Fira Sans', system-ui, sans-serif", X = 90, ANCHO = 900;
  var NAVY = '#12284a', AMARILLO = '#ffcc33', CLARO = '#c9d7ea';
  var hms = window.kme.hms, ritmo = window.kme.ritmo;

  var par = new URLSearchParams(location.search);
  var slug = par.get('c') || '', g = par.get('g') === 'm' ? 'm' : 'h', puesto = parseInt(par.get('p'), 10);
  if (!/^[a-z0-9-]+$/.test(slug) || !(puesto > 0)) return;

  function fallo() { texto.textContent = 'No hemos encontrado ese resultado. Búscalo de nuevo desde la portada o desde la clasificación de la carrera.'; }

  function fuente(ctx, peso, tam, espaciado) {
    ctx.font = peso + ' ' + tam + 'px ' + F;
    if ('letterSpacing' in ctx) ctx.letterSpacing = (espaciado || 0) + 'px';
  }

  /* Devuelve las líneas y el tamaño con que el nombre cabe en el ancho de la tarjeta. */
  function encajar(ctx, txt, peso, tamanos, maxLineas) {
    var palabras = txt.split(' ');
    for (var lineas = 1; lineas <= maxLineas; lineas++) {
      for (var i = 0; i < tamanos.length; i++) {
        fuente(ctx, peso, tamanos[i]);
        if (lineas === 1) {
          if (ctx.measureText(txt).width <= ANCHO) return { tam: tamanos[i], lineas: [txt] };
        } else {
          for (var k = 1; k < palabras.length; k++) {
            var a = palabras.slice(0, k).join(' '), b = palabras.slice(k).join(' ');
            if (ctx.measureText(a).width <= ANCHO && ctx.measureText(b).width <= ANCHO) return { tam: tamanos[i], lineas: [a, b] };
          }
        }
      }
    }
    return { tam: tamanos[tamanos.length - 1], lineas: [txt] };
  }

  function dibujar(d, fila) {
    var ctx = lienzo.getContext('2d'), nombre = fila[0], tiempo = fila[1], puntos = fila[2];
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, 1080, 1920);

    /* Perfil al pie */
    var m = new DOMMatrix([1.08, 0, 0, 1.2, 0, 1560]);
    var area = new Path2D(); area.addPath(new Path2D(d.area), m);
    ctx.fillStyle = '#1c3a66'; ctx.fill(area);
    ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    d.lineas.forEach(function (l) {
      var p = new Path2D(); p.addPath(new Path2D(l[1]), m);
      ctx.strokeStyle = l[0] === 'Subida' ? '#e8604c' : l[0] === 'Bajada' ? '#6fb3d4' : '#9aa3ad';
      ctx.stroke(p);
    });

    /* Marca */
    d.islas.forEach(function (i) {
      ctx.beginPath(); ctx.arc(X + i[0] * 130 / 240, 264 + i[1] * 130 / 240, i[2] * 130 / 240, 0, 2 * Math.PI);
      ctx.fillStyle = i[3] ? AMARILLO : '#7fa3c9'; ctx.fill();
    });
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    fuente(ctx, 800, 52);
    ctx.fillStyle = '#fff'; ctx.fillText('km', X + 150, 308);
    ctx.fillStyle = AMARILLO; ctx.fillText('esfuerzo', X + 150 + ctx.measureText('km').width, 308);

    fuente(ctx, 600, 30, 4);
    ctx.fillText('MI RESULTADO', X, 406);

    /* Nombre, carrera y lugar */
    var n = encajar(ctx, nombre, 800, [96, 84, 72, 60], 2), y = 428;
    ctx.fillStyle = '#fff'; fuente(ctx, 800, n.tam);
    n.lineas.forEach(function (l) { ctx.fillText(l, X, y + n.tam * 0.835); y += n.tam; });
    if (fila[3]) {
      var cl = encajar(ctx, fila[3], 400, [32, 28, 24], 1);
      fuente(ctx, 400, cl.tam); ctx.fillStyle = CLARO; y += 10;
      ctx.fillText(cl.lineas[0], X, y + 30); y += 40;
      ctx.fillStyle = '#fff';
    }
    var c = encajar(ctx, d.nombre, 800, [54, 46, 40], 1);
    fuente(ctx, 800, c.tam); y += 22;
    ctx.fillText(c.lineas[0], X, y + 46); y += 57;
    fuente(ctx, 400, 32); ctx.fillStyle = CLARO; y += 10;
    ctx.fillText(d.donde, X, y + 30); y += 38;

    /* La cifra grande: puntos, o el tiempo si esa escala aún no tiene puntos */
    y += 48;
    var base = y + 259;
    ctx.fillStyle = AMARILLO;
    if (puntos !== null) {
      fuente(ctx, 800, 330, -8);
      ctx.fillText(String(puntos), X, base);
      var w = ctx.measureText(String(puntos)).width;
      fuente(ctx, 600, 44); ctx.fillStyle = '#fff';
      ctx.fillText('puntos', X + w + 28, base - 48);
      ctx.fillText('kmesfuerzo', X + w + 28, base);
    } else {
      fuente(ctx, 800, 190, -4);
      ctx.fillText(hms(tiempo), X, base);
    }
    y += 297;

    /* Tiempo, ritmo y puesto */
    y += 52;
    var datos = [[ritmo(tiempo, d.km) , 'min/km'], [puesto + (g === 'm' ? '.ª' : '.º'), 'puesto ' + (g === 'm' ? 'mujeres' : 'hombres')]];
    if (puntos !== null) datos.unshift([hms(tiempo), 'tiempo']);
    var x = X;
    datos.forEach(function (par) {
      fuente(ctx, 800, 56); ctx.fillStyle = '#fff'; ctx.fillText(par[0], x, y + 47);
      var w1 = ctx.measureText(par[0]).width;
      fuente(ctx, 400, 28); ctx.fillStyle = CLARO; ctx.fillText(par[1], x, y + 90);
      x += Math.max(w1, ctx.measureText(par[1]).width) + 64;
    });

    /* Pie */
    fuente(ctx, 800, 34); ctx.fillStyle = '#fff'; ctx.fillText('@kmesfuerzo', X, 1510);
    fuente(ctx, 400, 26); ctx.fillStyle = CLARO; ctx.textAlign = 'right';
    ctx.fillText(d.kmTxt + ' km · +' + d.dpos + ' m', 1080 - X, 1476);
    ctx.fillText('Escala propia de 0 a 1.000', 1080 - X, 1510);
    ctx.textAlign = 'left';
  }

  fetch(caja.getAttribute('data-tarjeta') + slug + '.json').then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (d) {
    var fila = (d[g] || [])[puesto - 1];
    if (!fila) return fallo();
    var listo = document.fonts && document.fonts.load ? Promise.all(['800 96px', '600 44px', '400 32px'].map(function (f) {
      return document.fonts.load(f + ' "Fira Sans"', fila[0] + d.nombre + d.donde + ' 0123456789');
    })).catch(function () {}) : Promise.resolve();
    return listo.then(function () {
      dibujar(d, fila);
      var ord = puesto + (g === 'm' ? '.ª' : '.º') + ' ' + (g === 'm' ? 'mujeres' : 'hombres');
      var resumen = d.nombre + ' · ' + ord + ' · ' + hms(fila[1]) + (fila[2] !== null ? ' · ' + fila[2] + ' puntos kmesfuerzo' : '');
      titulo.textContent = fila[0];
      texto.textContent = resumen;
      lienzo.setAttribute('aria-label', 'Tarjeta de ' + fila[0] + ': ' + resumen);
      lienzo.hidden = false;
      caja.querySelector('[data-nota]').hidden = false;
      var volver = caja.querySelector('[data-volver]');
      volver.href = '../carreras/' + slug + '/#' + g + '-' + puesto;
      volver.textContent = 'Volver a la clasificación';
      document.title = 'Tarjeta de ' + fila[0] + ' · kmesfuerzo';
      lienzo.toBlob(function (blob) {
        if (!blob) return;
        var nombreFichero = 'kmesfuerzo-' + slug + '.png';
        var enlace = caja.querySelector('[data-descargar]');
        enlace.href = URL.createObjectURL(blob);
        enlace.download = nombreFichero;
        caja.querySelector('[data-acciones]').hidden = false;
        var fichero = new File([blob], nombreFichero, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [fichero] })) {
          var boton = caja.querySelector('[data-compartir]');
          boton.hidden = false;
          boton.addEventListener('click', function () {
            navigator.share({ files: [fichero], title: 'Mi resultado en ' + d.nombre }).catch(function () {});
          });
        }
      }, 'image/png');
    });
  }).catch(fallo);
})();
