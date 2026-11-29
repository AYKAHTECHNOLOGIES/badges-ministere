/* Dessin des badges (format carte CR80, 85,6 x 54 mm) sur un canvas à 300 dpi.
   Coordonnées en « unités maquette » : 324 x 204, comme le modèle validé. */
(function () {
  var BW = 324, BH = 204;
  var VERT = '#5b1fc4', LILAS = '#c4a5f5', FONCE = '#1f0a5e', NUIT = '#0d0529', OR = '#d4af37', OR_CLAIR = '#f3e2a4', OR_FONCE = '#9c7418', GRIS = '#5b6068', ENCRE = '#1b1830';
  var SERIF = 'Cinzel, Georgia, "Times New Roman", serif';
  var POLICE = 'Arial, Helvetica, sans-serif';
  var cache = {};

  function img(src) {
    if (!src) return Promise.resolve(null);
    if (cache[src]) return cache[src];
    cache[src] = new Promise(function (ok) {
      var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src;
    });
    return cache[src];
  }

  var policesPretes = (async function () {
    try {
      var f7 = new FontFace('Cinzel', 'url(fonts/cinzel-latin-700-normal.woff2)', { weight: '700' });
      var f6 = new FontFace('Cinzel', 'url(fonts/cinzel-latin-600-normal.woff2)', { weight: '600' });
      await Promise.all([f7.load(), f6.load()]); document.fonts.add(f7); document.fonts.add(f6);
    } catch (e) { }
  })();

  function police(cx, taille, gras, italique, serif) {
    if (serif) cx.font = (gras ? '700 ' : '600 ') + taille + 'px ' + SERIF;
    else cx.font = (italique ? 'italic ' : '') + (gras ? 'bold ' : '') + taille + 'px ' + POLICE;
  }
  function espace(cx, em, taille) { if ('letterSpacing' in cx) cx.letterSpacing = (em * taille) + 'px'; }

  function texte(cx, t, x, y, taille, maxW, opts) {
    opts = opts || {};
    var s = taille;
    police(cx, s, opts.gras, opts.italique, opts.serif); espace(cx, opts.esp || 0, s);
    while (s > 4 && cx.measureText(t).width > maxW) { s -= 0.25; police(cx, s, opts.gras, opts.italique, opts.serif); espace(cx, opts.esp || 0, s); }
    cx.fillStyle = opts.couleur || ENCRE; cx.textAlign = opts.align || 'left'; cx.textBaseline = 'middle';
    cx.fillText(t, x, y);
    espace(cx, 0, s);
  }

  function lignes(cx, t, x, y, maxW, taille, inter, couleur) {
    police(cx, taille, false, false); cx.fillStyle = couleur || ENCRE; cx.textAlign = 'left'; cx.textBaseline = 'top';
    var mots = t.split(' '), l = '', n = 0;
    for (var i = 0; i < mots.length; i++) {
      var essai = l ? l + ' ' + mots[i] : mots[i];
      if (cx.measureText(essai).width > maxW && l) { cx.fillText(l, x, y + n * inter); n++; l = mots[i]; } else l = essai;
    }
    if (l) { cx.fillText(l, x, y + n * inter); n++; }
    return y + n * inter;
  }

  function contenir(cx, im, x, y, w, h) {
    var k = Math.min(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k;
    cx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  function couvrir(cx, im, x, y, w, h) {
    var k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
    cx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
  }

  function or(cx, x0, y0, x1, y1) {
    var g = cx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, OR_FONCE); g.addColorStop(0.3, OR_CLAIR); g.addColorStop(0.55, OR); g.addColorStop(0.8, OR_CLAIR); g.addColorStop(1, OR_FONCE);
    return g;
  }
  function arrondi(cx, x, y, w, h, r) {
    cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
  }
  /* motif de sécurité : ondes fines (guilloche) */
  function guilloche(cx, couleur, alpha, nb, ecart) {
    cx.save(); cx.globalAlpha = alpha; cx.strokeStyle = couleur; cx.lineWidth = 0.22;
    for (var i = 0; i < nb; i++) {
      cx.beginPath();
      for (var x = -4; x <= BW + 4; x += 2) {
        var y = -10 + i * ecart + 5 * Math.sin(x / 16 + i * 0.45) + 2.2 * Math.sin(x / 5.3 - i * 0.8);
        if (x === -4) cx.moveTo(x, y); else cx.lineTo(x, y);
      }
      cx.stroke();
    }
    cx.restore();
  }
  /* rosace (hypotrochoïde) comme sur les billets */
  function rosace(cx, ox, oy, R, couleur, alpha) {
    cx.save(); cx.globalAlpha = alpha; cx.strokeStyle = couleur; cx.lineWidth = 0.25;
    for (var j = 0; j < 3; j++) {
      var a = R * (0.55 + j * 0.2), b = a / 7, d = a * 0.55;
      cx.beginPath();
      for (var t = 0; t <= Math.PI * 14; t += 0.04) {
        var x = ox + (a - b) * Math.cos(t) + d * Math.cos((a - b) / b * t);
        var y = oy + (a - b) * Math.sin(t) - d * Math.sin((a - b) / b * t);
        if (t === 0) cx.moveTo(x, y); else cx.lineTo(x, y);
      }
      cx.stroke();
    }
    cx.restore();
  }
  function flou(im, taille) {
    var w = Math.max(8, Math.round(taille)), h = Math.max(8, Math.round(taille * im.height / im.width));
    var a = document.createElement('canvas'); a.width = w; a.height = h;
    var x = a.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
    var b = document.createElement('canvas'); b.width = w * 2; b.height = h * 2;
    var y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height);
    return b;
  }
  function filetOr(cx, y, x0, x1) {
    cx.fillStyle = or(cx, x0, 0, x1, 0); cx.fillRect(x0, y, x1 - x0, 0.6);
    cx.save(); cx.translate((x0 + x1) / 2, y + 0.3); cx.rotate(Math.PI / 4); cx.fillStyle = OR; cx.fillRect(-1.8, -1.8, 3.6, 3.6); cx.restore();
  }

  function qrCanvas(txt) {
    var q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(txt))); q.make();
    var n = q.getModuleCount(), m = 1, s = 8, c = document.createElement('canvas');
    c.width = c.height = (n + 2 * m) * s;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * s, (r + m) * s, s, s);
    return c;
  }

  function valeur(e, c) { return c.std ? (e[c.id] || '') : ((e.extra || {})[c.id] || ''); }
  function champs(p) { return p.champs || [{ id: 'fonction', libelle: 'Fonction', std: true }, { id: 'numero', libelle: 'Carte N°', std: true }]; }
  function texteQR(e, p) {
    var l = [p.ministere + ' - CARTE PROFESSIONNELLE', 'Carte N: ' + (e.numero || ''), ((e.nom || '').toUpperCase() + ' ' + (e.prenom || '')).trim()];
    champs(p).forEach(function (c) { if (c.id !== 'numero' && valeur(e, c)) l.push(c.libelle + ': ' + valeur(e, c)); });
    l.push('Valable jusqu\'au: ' + dateFr(e.validite));
    return l.join('\n');
  }

  function dateFr(d) { if (!d) return ''; var p = String(d).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : d; }

  async function recto(e, p, echelle) {
    await policesPretes;
    var k = echelle || (1011 / BW);
    var c = document.createElement('canvas'); c.width = Math.round(BW * k); c.height = Math.round(BH * k);
    var cx = c.getContext('2d'); cx.scale(k, k);
    var fond = cx.createLinearGradient(0, 0, BW, BH);
    fond.addColorStop(0, '#1c0b52'); fond.addColorStop(0.5, '#2a0e78'); fond.addColorStop(1, NUIT);
    cx.fillStyle = fond; cx.fillRect(0, 0, BW, BH);
    var lueur = cx.createRadialGradient(270, 20, 5, 270, 20, 170);
    lueur.addColorStop(0, 'rgba(150,90,240,0.35)'); lueur.addColorStop(1, 'rgba(150,90,240,0)');
    cx.fillStyle = lueur; cx.fillRect(0, 0, BW, BH);
    guilloche(cx, LILAS, 0.13, 46, 5);
    var logo = await img('img/logo-mark.png');
    if (logo) {
      cx.save(); cx.globalCompositeOperation = 'screen'; cx.globalAlpha = 0.55; contenir(cx, flou(logo, 46), 120, 30, 230, 190); cx.restore();
      cx.save(); cx.globalCompositeOperation = 'screen'; cx.globalAlpha = 0.14; contenir(cx, logo, 140, 48, 190, 150); cx.restore();
    }

    arrondi(cx, 11, 8, 42, 40, 7); cx.fillStyle = '#ffffff'; cx.fill();
    cx.lineWidth = 1.1; cx.strokeStyle = or(cx, 11, 8, 53, 48); cx.stroke();
    if (logo) contenir(cx, logo, 15, 11, 34, 34);
    texte(cx, p.ministere, 62, 22, 14, 252, { serif: true, gras: true, couleur: '#ffffff', esp: 0.05 });
    texte(cx, 'CARTE PROFESSIONNELLE', 62, 35, 6.6, 252, { serif: true, couleur: OR, esp: 0.32 });
    texte(cx, p.ville, 62, 44, 5.4, 252, { couleur: LILAS, esp: 0.18 });
    filetOr(cx, 55, 11, 313);

    var xg = 14;
    if (p.photo !== false) {
      arrondi(cx, 13, 63, 62, 78, 4); cx.fillStyle = '#efeaf8'; cx.fill();
      cx.save(); arrondi(cx, 14.5, 64.5, 59, 75, 3); cx.clip();
      var ph = await img(e.photo);
      if (ph) couvrir(cx, ph, 14.5, 64.5, 59, 75);
      else texte(cx, 'PHOTO', 44, 102, 7, 56, { serif: true, align: 'center', couleur: GRIS });
      cx.restore();
      arrondi(cx, 13, 63, 62, 78, 4); cx.lineWidth = 1.2; cx.strokeStyle = or(cx, 13, 63, 75, 141); cx.stroke();
      xg = 86;
    }
    var maxW = 254 - xg;
    var rangs = [['NOM', (e.nom || '').toUpperCase(), 10.5, '#ffffff'], ['PRÉNOM', e.prenom || '', 9.5, '#ffffff']];
    champs(p).forEach(function (c) { rangs.push([c.libelle.toUpperCase(), valeur(e, c), c.id === 'numero' ? 9.5 : 8.5, c.id === 'numero' ? OR_CLAIR : '#f1ecfb']); });
    var haut = 62, dispo = 112, pas = Math.min(18.5, dispo / rangs.length), q = pas / 18.5, y0 = haut + (dispo - pas * rangs.length) / 2 + 4 * q;
    rangs.forEach(function (ch, i) {
      var y = y0 + i * pas;
      texte(cx, ch[0], xg, y, Math.max(4.4, 5.6 * q), maxW, { serif: true, couleur: OR, esp: 0.22 });
      texte(cx, ch[1], xg, y + 8.6 * q, Math.max(5.5, ch[2] * q), maxW, { gras: true, couleur: ch[3], esp: 0.02 });
    });

    arrondi(cx, 259, 104, 54, 54, 5); cx.fillStyle = '#ffffff'; cx.fill();
    cx.lineWidth = 1; cx.strokeStyle = or(cx, 259, 104, 313, 158); cx.stroke();
    cx.imageSmoothingEnabled = false; cx.drawImage(qrCanvas(texteQR(e, p)), 263, 108, 46, 46); cx.imageSmoothingEnabled = true;
    texte(cx, 'VÉRIFICATION', 286, 165, 5, 54, { serif: true, align: 'center', couleur: OR, esp: 0.25 });

    filetOr(cx, 181, 11, 313);
    texte(cx, "BADGE D'ACCÈS · PERSONNEL AUTORISÉ", BW / 2, 192, 6, 290, { serif: true, align: 'center', couleur: OR_CLAIR, esp: 0.28 });
    var bas = cx.createLinearGradient(0, 0, BW, 0);
    bas.addColorStop(0, LILAS); bas.addColorStop(0.5, OR); bas.addColorStop(1, VERT);
    cx.fillStyle = bas; cx.fillRect(0, 202, BW, 2);
    return c;
  }

  async function verso(e, p, echelle) {
    await policesPretes;
    var k = echelle || (1011 / BW);
    var c = document.createElement('canvas'); c.width = Math.round(BW * k); c.height = Math.round(BH * k);
    var cx = c.getContext('2d'); cx.scale(k, k);
    cx.fillStyle = '#fbf8f1'; cx.fillRect(0, 0, BW, BH);
    guilloche(cx, VERT, 0.07, 46, 5);
    var logo = await img('img/logo-mark.png');
    if (logo) {
      cx.save(); cx.globalAlpha = 0.16; contenir(cx, flou(logo, 46), 62, 22, 200, 176); cx.restore();
      cx.save(); cx.globalAlpha = 0.05; contenir(cx, logo, 82, 40, 160, 140); cx.restore();
    }
    var bande = cx.createLinearGradient(0, 0, BW, 0);
    bande.addColorStop(0, '#1c0b52'); bande.addColorStop(1, NUIT);
    cx.fillStyle = bande; cx.fillRect(0, 0, BW, 18);
    texte(cx, p.ministere + '  ·  ' + p.ville, BW / 2, 9.5, 6.6, 300, { serif: true, gras: true, align: 'center', couleur: OR_CLAIR, esp: 0.18 });
    cx.fillStyle = or(cx, 0, 0, BW, 0); cx.fillRect(0, 18, BW, 0.8);

    var y = lignes(cx, "Cette carte est strictement personnelle. Elle doit être portée de façon visible dans les locaux et sur les chantiers de l'entreprise, et présentée à toute réquisition.", 14, 25, 296, 6.8, 9.2, ENCRE);
    y = lignes(cx, "En cas de perte, prévenir immédiatement le service du personnel. Toute personne qui trouve cette carte est priée de la remettre à " + p.ministere + ".", 14, y + 3, 296, 6.8, 9.2, ENCRE);
    var y0 = Math.max(y + 7, 92);
    texte(cx, 'DÉLIVRÉE LE', 14, y0, 5.4, 70, { serif: true, couleur: VERT, esp: 0.2 });
    texte(cx, dateFr(e.delivrance), 14, y0 + 9, 8, 70, { gras: true });
    texte(cx, "VALABLE JUSQU'AU", 90, y0, 5.4, 84, { serif: true, couleur: VERT, esp: 0.2 });
    texte(cx, dateFr(e.validite), 90, y0 + 9, 8, 80, { gras: true });
    texte(cx, 'SIGNATURE DU TITULAIRE', 14, y0 + 22, 5.4, 150, { serif: true, couleur: VERT, esp: 0.2 });
    var sig = await img(e.signature);
    var sy = y0 + 27, sh = 188 - sy;
    if (sig) contenir(cx, sig, 14, sy, 150, sh);
    cx.fillStyle = or(cx, 14, 0, 164, 0); cx.fillRect(14, 189, 150, 0.6);

    var bx = 180, by = y0 - 5, bw = 130, bh = 194 - y0;
    cx.lineWidth = 0.9; cx.strokeStyle = or(cx, bx, by, bx + bw, by + bh); arrondi(cx, bx, by, bw, bh, 4); cx.stroke();
    cx.lineWidth = 0.3; cx.strokeStyle = OR; arrondi(cx, bx + 2.2, by + 2.2, bw - 4.4, bh - 4.4, 3); cx.stroke();
    var A = p.autorite || {};
    texte(cx, A.titre || "Signature et cachet", bx + bw / 2, by + 9, 6.4, bw - 12, { serif: true, gras: true, align: 'center', couleur: FONCE, esp: 0.06 });
    var basA = A.nom ? by + bh - 11 : by + bh - 4, hautA = by + 15;
    var cachet = await img(A.cachet), sa = await img(A.signature);
    if (cachet) { cx.save(); cx.globalAlpha = 0.85; contenir(cx, cachet, bx + 16, hautA, bw - 32, basA - hautA); cx.restore(); }
    if (sa) contenir(cx, sa, bx + 6, hautA + 3, bw - 12, basA - hautA - 4);
    if (A.nom) texte(cx, A.nom, bx + bw / 2, by + bh - 6.5, 6.4, bw - 12, { gras: true, align: 'center', couleur: ENCRE });

    cx.fillStyle = bande; cx.fillRect(0, 199, BW, 5);
    cx.fillStyle = or(cx, 0, 0, BW, 0); cx.fillRect(0, 198.4, BW, 0.6);
    return c;
  }

  window.Badge = { recto: recto, verso: verso, BW: BW, BH: BH, dateFr: dateFr };
})();
