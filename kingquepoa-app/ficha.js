/* Ficha de producto de King Quepoa: MISMO texto e imagen en la PC y en el celular.
   Archivo compartido. Se copia igual a public/ficha.js y app-celular/web/ficha.js. */
(function(){
  const FUENTE = "'Segoe UI', Roboto, Arial, sans-serif";
  const EMOJI = [
    [/c[íi]tric|lim[óo]n|mandarin|naranj|bergamot|toronj|pomelo/i, "🍋"],
    [/frut/i, "🍓"],
    [/floral|flor|rosa|jazm|peon/i, "🌸"],
    [/gourmand|dulce|vainilla|caramelo|miel|chocolat/i, "🍯"],
    [/[áa]mbar|oriental|tonka|inciens/i, "🔥"],
    [/especiad|pimienta|canela|cardamom|jengibre|nuez|flame/i, "🌶️"],
    [/amaderad|madera|oud|s[áa]ndalo|cedro|vetiver|pachul/i, "🪵"],
    [/acu[áa]tic|aquatic|fresc|marin|oz[óo]nic/i, "💧"],
    [/foug|arom[áa]tic|verde|hierba|lavanda|romero|salvia/i, "🌿"],
    [/cuero|leather|tabaco/i, "🧥"],
  ];
  const money = n => "₡" + Math.round(Number(n) || 0).toLocaleString("de-DE");
  const redondearMil = n => { const v = Number(n) || 0; return Math.round(v / 1000 + (v >= 0 ? 1e-9 : -1e-9)) * 1000; };
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const emoji = fam => { const f = String(fam || ""); for (const [re, e] of EMOJI) if (re.test(f)) return e; return "🔥"; };
  const nombreSinTamano = nombre => String(nombre || "").replace(/\s*\b\d+\s*ml\b/gi, " ").replace(/\s{2,}/g, " ").trim();
  const generoTxt = cat => cat === "Hombre" ? "Fragancia de hombre" : cat === "Mujer" ? "Fragancia de mujer" : cat === "Unisex" ? "Perfume unisex" : "";

  // Precios: contado y a 2 pagos (usa los del servidor si vienen; si no, los calcula)
  function precios(p, recargo){
    const contado = Math.round(Number(p.precio_venta_crc ?? p.precio_crc) || 0);
    const pagos = Number(p.precio_pagos_crc) || redondearMil(contado * (1 + (Number(recargo) || 0) / 100));
    return { contado, pagos };
  }

  function texto(p, opciones){
    const o = opciones || {};
    const { contado, pagos } = precios(p, o.recargo);
    const em = emoji(p.familia);
    const nombre = nombreSinTamano(p.nombre);
    const simplificar = s => norm(s).replace(/\b(?:y|and|e|the)\b/g, "").replace(/[^a-z0-9]+/g, "");
    const marca = (p.marca && !simplificar(nombre).includes(simplificar(p.marca))) ? ` DE ${String(p.marca).toUpperCase()}` : "";
    const med = p.ml ? ` (${p.ml} ML)` : "";
    const gen = generoTxt(p.categoria);
    const genEmoji = p.categoria === "Hombre" ? "👨 " : p.categoria === "Mujer" ? "👩 " : p.categoria === "Unisex" ? "⚥ " : "";
    const l = [];
    l.push(`${em} ${nombre}${marca}${med} ${em}`);
    if (gen) l.push(genEmoji + gen);
    l.push("");
    if (p.descripcion) l.push(String(p.descripcion).trim());
    l.push("");
    if (p.ml) l.push(`📦 Presentación: ${p.ml} ML`);
    if (contado) l.push(`💸 Precio: ${money(contado)}`);
    if (pagos) l.push(`💳 A 2 pagos: ${money(pagos)}`);
    if (o.envios) l.push(`🚚 Envíos: ${o.envios}`);
    l.push("");
    l.push("💬 Escribinos si querés asesoría para elegir tu perfume.");
    const pago = String(o.datosPago || "").trim();
    if (pago) l.push("", "💳 Formas de pago:", pago);
    return l.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function envolver(ctx, t, ancho){
    const palabras = String(t || "").split(/\s+/).filter(Boolean);
    const lineas = []; let actual = "";
    for (const w of palabras){
      const prueba = actual ? actual + " " + w : w;
      if (ctx.measureText(prueba).width <= ancho || !actual) actual = prueba;
      else { lineas.push(actual); actual = w; }
    }
    if (actual) lineas.push(actual);
    return lineas;
  }
  function rrect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Logo de King Quepoa (arriba, centrado). Se carga una sola vez.
  let LOGO_PROM = null;
  function cargarLogo(){
    if (!LOGO_PROM){
      LOGO_PROM = new Promise(res => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = "logo.png";
      });
    }
    return LOGO_PROM;
  }

  // Imagen: logo arriba, foto (si hay), nombre, género, tamaño, precio y "A pagos", descripción.
  // opciones.bmp = ImageBitmap de la foto o null (sin foto: la ficha empieza con el logo).
  async function imagen(p, opciones){
    const o = opciones || {};
    const bmp = o.bmp || null;
    const logo = (o.logo === false) ? null : await cargarLogo();
    const { contado, pagos } = precios(p, o.recargo);
    const W = 1080, M = 60, maxLado = 980;
    const esc = bmp ? Math.min(maxLado / bmp.width, maxLado / bmp.height, 1) : 1;
    const iw = bmp ? Math.round(bmp.width * esc) : 0, ih = bmp ? Math.round(bmp.height * esc) : 0;
    const anchoTexto = W - M * 2;
    const nombre = p.nombre || "";
    const precio = money(contado);
    const pagosTxt = money(pagos);
    const desc = String(p.descripcion || "").trim();
    const pago = String(o.datosPago || "").trim();
    const genImg = generoTxt(p.categoria);
    const mlTxt = p.ml ? `${p.ml} ML` : "";

    const cm = document.createElement("canvas"); cm.width = W; cm.height = 10;
    const mc = cm.getContext("2d");
    mc.font = "bold 50px " + FUENTE;
    const lNombre = envolver(mc, nombre, anchoTexto);
    mc.font = "bold 46px " + FUENTE;
    const wMl = mlTxt ? Math.ceil(mc.measureText(mlTxt).width) + 64 : 0;
    mc.font = "30px " + FUENTE;
    const lDesc = [];
    if (desc){
      for (const parrafo of desc.split("\n")){
        const t = parrafo.trim();
        if (!t){ lDesc.push(""); continue; }
        lDesc.push(...envolver(mc, t, anchoTexto));
      }
    }
    mc.font = "30px " + FUENTE;
    const lPago = pago ? pago.split("\n").flatMap(ln => envolver(mc, ln, anchoTexto)) : [];

    const hLogo = logo ? 150 : 0;
    const hFoto = bmp ? ih + 34 : 0;
    const hNombre = lNombre.length * 60;
    const hGen = genImg ? 48 : 0;
    const hMl = mlTxt ? 88 : 0;
    const hPrecio = 92, hPagos = 52;
    const DESC_LH = 42, DESC_GAP = 16;
    const hDesc = lDesc.length ? 30 + lDesc.reduce((s, ln) => s + (ln ? DESC_LH : DESC_GAP), 0) : 0;
    const hPago = lPago.length ? 30 + 48 + lPago.length * 42 : 0;
    const H = M + hLogo + hFoto + hNombre + hGen + hMl + 24 + hPrecio + hPagos + hDesc + hPago + M;

    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    let y = M;
    if (logo){
      const lh = 104, lw = Math.round(logo.width * (lh / logo.height));
      ctx.drawImage(logo, Math.round((W - lw) / 2), y, lw, lh);
      y += hLogo;
    }
    if (bmp) ctx.drawImage(bmp, (W - iw) / 2, y, iw, ih);

    y += hFoto;
    ctx.textBaseline = "top";
    ctx.fillStyle = "#171a21"; ctx.font = "bold 50px " + FUENTE;
    for (const ln of lNombre){ ctx.fillText(ln, M, y); y += 60; }
    if (genImg){
      ctx.fillStyle = "#8a6b1e"; ctx.font = "bold 36px " + FUENTE;
      ctx.fillText(genImg, M, y); y += 48;
    }
    if (mlTxt){
      const bh = 74, by = y + 2;
      ctx.fillStyle = "#c9a24b";
      rrect(ctx, M, by, wMl, bh, 20); ctx.fill();
      ctx.fillStyle = "#171a21"; ctx.font = "bold 46px " + FUENTE;
      ctx.fillText(mlTxt, M + 32, by + 13);
      y = by + bh + 12;
    }
    y += 24;
    ctx.fillStyle = "#c9a24b"; ctx.font = "bold 72px " + FUENTE;
    ctx.fillText(precio, M, y); y += 92;
    ctx.fillStyle = "#1f7a48"; ctx.font = "bold 34px " + FUENTE;
    ctx.fillText("A pagos: " + pagosTxt, M, y); y += 52;
    if (lDesc.length){
      y += 30; ctx.fillStyle = "#333a45"; ctx.font = "30px " + FUENTE;
      for (const ln of lDesc){
        if (!ln){ y += DESC_GAP; continue; }
        ctx.fillText(ln, M, y); y += DESC_LH;
      }
    }
    if (lPago.length){
      y += 24;
      ctx.fillStyle = "#8a6b1e"; ctx.font = "bold 34px " + FUENTE;
      ctx.fillText("Formas de pago:", M, y); y += 48;
      ctx.fillStyle = "#333a45"; ctx.font = "30px " + FUENTE;
      for (const ln of lPago){ ctx.fillText(ln, M, y); y += 42; }
    }
    return await new Promise(res => cv.toBlob(res, "image/png"));
  }

  // Datos mínimos para que la ficha se vea IGUAL en Stock y en Canva.
  function faltantes(p){
    const f = [];
    if (!p || !String(p.nombre || "").trim()) f.push("nombre");
    if (!p || !p.categoria) f.push("género");
    if (!p || !p.ml) f.push("ml");
    if (!p || !p.concentracion) f.push("concentración");
    if (!p || !p.familia) f.push("familia");
    if (!p || !String(p.descripcion || "").trim()) f.push("descripción");
    return f;
  }
  function completa(p){ return faltantes(p).length === 0; }

  window.FichaKQ = { texto, imagen, precios, money, emoji, faltantes, completa };
})();
