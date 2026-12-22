// =====================================================================
//  UTAZÁSAINK (🗺️) – térkép és idővonal: merre jártunk együtt, sorban
//  Az alap lista a beallitasok.js "utazasok" része; az appban hozzáadott helyek
//  és jegyzetek a telefonon tárolódnak (kekcica.utazas.v1).
// =====================================================================
(() => {
    'use strict';

    const FO = window.KekCica, T = window.TERKEP, Cica = window.RajzoltCica;
    const gyoker = document.getElementById("utazasNezet"), nyito = document.getElementById("utazasGomb");
    if (!FO || !T || !gyoker) return;

    const ALAP = (window.BEALLITASOK || {}).utazasok || [];
    const JELEK = ["❤️", "🏖️", "🏛️", "⛷️", "🏙️", "🎉"];     // csak gyors választék, a mezőbe bármilyen emoji írható
    // Az utoljára beírt emoji (összetett is: zászló, bőrszín, család). Ha nincs benne emoji: null
    function emojiBol(szoveg) {
        const emoji = (g) => /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3/u.test(g);
        const reszek = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter("hu", { granularity: "grapheme" }).segment(szoveg)].map((x) => x.segment)
            : szoveg.match(/\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|[\u{E0020}-\u{E007F}]|\u200D\p{Extended_Pictographic})*/gu) || [];
        return reszek.filter(emoji).pop() || null;
    }
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const zaszlo = (iso) => /^[A-Z]{2}$/.test(iso || "") ? String.fromCodePoint(...[...iso].map((c) => 127397 + c.charCodeAt(0))) : "📍";
    const orszagNev = (iso) => T.nevek[iso] || "";
    const keves = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ======================= ADATOK =======================
    const KULCS = "kekcica.utazas.v1";
    let M = { sajat: [], mod: {} };
    try { M = Object.assign(M, JSON.parse(localStorage.getItem(KULCS) || "{}")); } catch (e) { /* sérült mentés */ }
    const ment = () => { try { localStorage.setItem(KULCS, JSON.stringify(M)); return true; } catch (e) { return false; } };
    const helyek = () => ALAP.map((h) => Object.assign({ id: "alap-" + h.hely }, h, M.mod["alap-" + h.hely])).concat(M.sajat.map((h) => Object.assign({ sajat: true }, h)));

    function tavolsag(a, b) {   // km, légvonalban
        const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
        return 12742 * Math.asin(Math.sqrt(s));
    }
    function osszegzes() {
        const h = helyek();
        return { hely: h.length, orszag: new Set(h.map((x) => x.orszag).filter(Boolean)).size, km: Math.round(h.slice(1).reduce((s, x, i) => s + tavolsag(h[i], x), 0) / 10) * 10 };
    }
    function datumSzoveg(d) {
        if (!d) return "";
        const [e, h, n] = d.split("-").map(Number);
        return new Date(e, h - 1, n).toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric" });
    }

    // ======================= TÉRKÉP =======================
    // Mercator-vetület, 1 egység = 0,01 fok hosszúság (ugyanaz, mint a terkep_adat.js-ben)
    const vet = (h) => ({ x: (h.lon + 180) * 100, y: 18000 - Math.log(Math.tan(Math.PI / 4 + h.lat * Math.PI / 360)) * 18000 / Math.PI });
    const vissza = (x, y) => ({ lon: x / 100 - 180, lat: Math.atan(Math.exp((18000 - y) * Math.PI / 18000)) * 360 / Math.PI - 90 });

    gyoker.innerHTML = `
        <header class="ut-fej"><button type="button" class="ut-kerek" data-ki aria-label="Vissza a főoldalra">‹</button><h1>Utazásaink</h1><button type="button" class="ut-lejatszas" data-jatsz>▶ Végigjárjuk</button></header>
        <div class="ut-terkep"><svg class="ut-foldek" aria-hidden="true"></svg><svg class="ut-vonalak" aria-hidden="true"></svg><div class="ut-tuk"></div><div class="ut-cicak" aria-hidden="true"></div>
            <div class="ut-zoom"><button type="button" class="ut-kerek" data-zoom="1.7" aria-label="Nagyítás">+</button><button type="button" class="ut-kerek" data-zoom=".59" aria-label="Kicsinyítés">−</button><button type="button" class="ut-kerek" data-mind aria-label="Az összes hely mutatása">⤢</button></div>
            <div class="ut-sugo" hidden><span>Koppints a térképen a helyre!</span><button type="button" data-megse>Mégse</button></div></div>
        <div class="ut-also"><p class="ut-ossz"></p><ol class="ut-lista"></ol></div>`;
    const q = (s) => gyoker.querySelector(s);
    const terkep = q(".ut-terkep"), foldek = q(".ut-foldek"), vonalak = q(".ut-vonalak"), tuk = q(".ut-tuk"), cicak = q(".ut-cicak"), lista = q(".ut-lista");

    let nezet = { x: 19500, y: 13500, k: .1 }, W = 0, H = 0, aktiv = null, utak = [], kesz = false;

    function foldRajz() {
        if (kesz) return; kesz = true;
        for (const [iso, [, d]] of Object.entries(T.orszagok)) {
            const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
            p.setAttribute("d", d); p.dataset.iso = iso; foldek.appendChild(p);
        }
        // a képernyőn kívüli országokat nem rajzoljuk, így telefonon is folyamatos a mozgás
        utak = [...foldek.children].map((p) => { const b = p.getBBox(); return { p, x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height, lat: true }; });
    }
    function szinezes() {
        const jart = new Set(helyek().map((h) => h.orszag));
        utak.forEach((u) => u.p.classList.toggle("jart", jart.has(u.p.dataset.iso)));
    }

    const kepre = (p) => ({ x: (p.x - nezet.x) * nezet.k + W / 2, y: (p.y - nezet.y) * nezet.k + H / 2 });
    let tuHely = [];
    function rajzol() {
        if (!W) return;
        nezet.k = Math.max(.02, Math.min(6, nezet.k));
        nezet.x = Math.max(0, Math.min(36000, nezet.x)); nezet.y = Math.max(3000, Math.min(26000, nezet.y));
        const w = W / nezet.k, h = H / nezet.k, x0 = nezet.x - w / 2, y0 = nezet.y - h / 2;
        foldek.setAttribute("viewBox", `${x0} ${y0} ${w} ${h}`);
        utak.forEach((u) => {
            const l = u.x1 > x0 && u.x0 < x0 + w && u.y1 > y0 && u.y0 < y0 + h;
            if (l !== u.lat) { u.lat = l; u.p.style.display = l ? "" : "none"; }
        });
        // A közeli helyek jelölőit széttoljuk, hogy ne takarják egymást; vékony vonal mutatja a valódi pontot
        const hh = helyek(), igazi = hh.map((x) => kepre(vet(x))), p = igazi.map((a) => ({ x: a.x, y: a.y }));
        for (let kor = 0; kor < 24; kor++) for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
            let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, d = Math.hypot(dx, dy);
            if (d >= 36) continue;
            if (d < .5) { dx = 1; dy = j - i; d = Math.hypot(dx, dy); }
            const t = (36 - d) / 2 / d;
            p[i].x -= dx * t; p[i].y -= dy * t; p[j].x += dx * t; p[j].y += dy * t;
        }
        tuHely = p;
        let s = "";
        for (let i = 1; i < p.length; i++) s += `<path class="ut-ut" d="${ivUt(i)}"/>`;
        igazi.forEach((a, i) => { if (Math.hypot(a.x - p[i].x, a.y - p[i].y) > 5) s += `<path class="ut-szar" d="M${a.x} ${a.y}L${p[i].x} ${p[i].y}"/><circle cx="${a.x}" cy="${a.y}" r="3.5"/>`; });
        vonalak.innerHTML = s;
        [...tuk.children].forEach((b, i) => { if (p[i]) b.style.transform = `translate(${p[i].x}px, ${p[i].y}px)`; });
        cicaHelyre();
    }
    function iv(i) {     // az (i-1). és i. hely közti ív: kezdő, vezérlő- és végpont
        const a = tuHely[i - 1], b = tuHely[i], o = i % 2 ? 1 : -1;
        return [a, { x: (a.x + b.x) / 2 + (b.y - a.y) * .16 * o, y: (a.y + b.y) / 2 - (b.x - a.x) * .16 * o }, b];
    }
    function ivUt(i) { const [a, c, b] = iv(i); return `M${a.x} ${a.y}Q${c.x} ${c.y} ${b.x} ${b.y}`; }

    function illeszt(hh, hely = 46, maxK = .55) {
        if (!hh.length) return { x: 19500, y: 13500, k: .1 };
        const p = hh.map(vet), x = p.map((a) => a.x), y = p.map((a) => a.y);
        const x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - 8 / maxK * .5, k: Math.min(maxK, (W - hely * 2) / Math.max(1, x1 - x0), (H - hely * 2) / Math.max(1, y1 - y0)) };
    }
    let anim = 0;
    function repul(cel, ms = 700) {
        cancelAnimationFrame(anim);
        if (keves) ms = 0;
        const a = Object.assign({}, nezet), t0 = performance.now();
        return new Promise((res) => {
            const lep = (t) => {
                const u = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1, e = u * u * (3 - 2 * u);
                const k = Math.exp(Math.log(a.k) + (Math.log(cel.k) - Math.log(a.k)) * e);
                // nagyításnál a középpont a nagyítással arányosan mozog, így a célpont nem úszik ki a képből
                const f = Math.abs(1 / cel.k - 1 / a.k) < 1e-6 ? e : (1 / k - 1 / a.k) / (1 / cel.k - 1 / a.k);
                nezet = { x: a.x + (cel.x - a.x) * f, y: a.y + (cel.y - a.y) * f, k };
                rajzol();
                if (u < 1) anim = requestAnimationFrame(lep); else res();
            };
            anim = requestAnimationFrame(lep);
        });
    }

    // ======================= A KÉT CICA =======================
    let cicaT = { i: 0, u: 1 };   // melyik szakaszon, hol tartanak
    function cicaOltozik(h) {
        if (!Cica) return;
        const r = h && h.ruha || {};
        cicak.innerHTML = `<div>${Cica.svg(Object.assign({ arc: "boldog", azon: "utA" }, r))}${Cica.svg(Object.assign({ arc: "boldog", azon: "utB" }, r, { sapka: r.sapka || "masni" }))}</div>`;
    }
    function cicaHelyre() {
        if (!tuHely.length) { cicak.style.display = "none"; return; }
        cicak.style.display = "";
        const i = Math.min(cicaT.i, tuHely.length - 1), u = cicaT.u;
        let p = tuHely[i];
        if (i > 0 && u < 1) { const [a, c, b] = iv(i), v = 1 - u; p = { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y }; }
        cicak.style.transform = `translate(${p.x}px, ${p.y - (u < 1 ? 4 : 17)}px)`;
    }

    // ======================= LISTA =======================
    function listaRajz() {
        const hh = helyek(), o = osszegzes();
        q(".ut-ossz").innerHTML = hh.length ? `<b>${o.hely}</b> hely <b>${o.orszag}</b> ország <b>${o.km.toLocaleString("hu-HU")}</b> km légvonalban` : "Még üres a térkép. Adjátok hozzá az első közös helyet!";
        q("[data-jatsz]").hidden = hh.length < 2;
        tuk.innerHTML = hh.map((h, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}. ${esc(h.hely)}">${i + 1}</button>`).join("");
        lista.innerHTML = hh.map((h, i) => `<li data-i="${i}"><button type="button" class="ut-kartya" data-i="${i}"><span class="ut-szam">${i + 1}</span><span class="ut-jel">${esc(h.jel || "❤️")}</span><b>${esc(h.hely)}</b><small>${zaszlo(h.orszag)} ${esc(orszagNev(h.orszag))}</small>${h.datum ? `<small>${datumSzoveg(h.datum)}</small>` : ""}${h.jegyzet ? `<em>${esc(h.jegyzet)}</em>` : ""}</button><button type="button" class="ut-toll" data-szerk="${i}" aria-label="${esc(h.hely)} szerkesztése">✏️</button></li>`).join("") +
            `<li><button type="button" class="ut-kartya ut-uj" data-uj><span class="ut-jel">➕</span><b>Új hely</b><small>Hol jártatok még?</small></button></li>`;
        szinezes(); jelol(); rajzol();
    }
    function jelol(gorget) {
        gyoker.querySelectorAll("[data-i]").forEach((e) => e.classList.toggle("aktiv", Number(e.dataset.i) === aktiv));
        const li = aktiv != null && lista.children[aktiv];
        if (gorget && li) lista.scrollTo({ left: li.offsetLeft - (lista.clientWidth - li.offsetWidth) / 2, behavior: keves ? "auto" : "smooth" });
    }
    function kivalaszt(i) {
        const hh = helyek(); if (!hh[i]) return;
        aktiv = i; cicaT = { i, u: 1 }; cicaOltozik(hh[i]); jelol(true);
        FO.Hang.pattan();
        const p = vet(hh[i]);
        repul({ x: p.x, y: p.y - 30 / .32, k: .32 });
    }
    function mindet(ms) { return repul(illeszt(helyek()), ms); }

    // ======================= VÉGIGJÁRÁS =======================
    let jatszas = 0;
    const var_ = (ms) => new Promise((r) => setTimeout(r, ms));
    function allj() { jatszas++; gyoker.classList.remove("jatszik"); q("[data-jatsz]").textContent = "▶ Végigjárjuk"; }
    async function vegig() {
        const en = ++jatszas, el = () => en === jatszas && !gyoker.hidden, hh = helyek();
        gyoker.classList.add("jatszik"); q("[data-jatsz]").textContent = "■ Állj";
        FO.Hang.indit();
        aktiv = 0; cicaT = { i: 0, u: 1 }; cicaOltozik(hh[0]); jelol(true);
        const p0 = vet(hh[0]);
        await repul({ x: p0.x, y: p0.y - 90, k: .3 }, 800); if (!el()) return;
        FO.Hang.miau(); await var_(700);
        for (let i = 1; i < hh.length; i++) {
            if (!el()) return;
            await repul(illeszt([hh[i - 1], hh[i]], 74, .5), 550); if (!el()) return;
            await new Promise((res) => {
                const ms = keves ? 0 : 1250; let t0 = 0;
                const lep = (t) => {
                    if (!el()) return res();
                    t0 = t0 || t; const u = ms ? Math.min(1, (t - t0) / ms) : 1;
                    cicaT = { i, u: u * u * (3 - 2 * u) }; cicaHelyre();
                    if (u < 1) requestAnimationFrame(lep); else res();
                };
                requestAnimationFrame(lep);
            });
            if (!el()) return;
            aktiv = i; cicaT = { i, u: 1 }; cicaOltozik(hh[i]); jelol(true); cicaHelyre();
            cicak.classList.remove("erkezik"); void cicak.offsetWidth; cicak.classList.add("erkezik");
            FO.Hang.pattan(); FO.rezges(10);
            await var_(950);
        }
        if (!el()) return;
        allj(); await mindet(900);
        if (!gyoker.hidden) { FO.konfetti(80); FO.Hang.miau(); }
    }

    // ======================= UJJMOZGATÁS =======================
    const ujjak = new Map(); let elmozd = 0, kijelol = null;
    terkep.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".ut-zoom, .ut-sugo")) return;
        if (!ujjak.size) elmozd = 0;
        ujjak.set(e.pointerId, { x: e.clientX, y: e.clientY });
        cancelAnimationFrame(anim); if (gyoker.classList.contains("jatszik")) allj();
    });
    window.addEventListener("pointermove", (e) => {
        const u = ujjak.get(e.pointerId); if (!u) return;
        const elott = [...ujjak.values()].map((a) => ({ x: a.x, y: a.y }));
        elmozd += Math.hypot(e.clientX - u.x, e.clientY - u.y);
        u.x = e.clientX; u.y = e.clientY;
        if (elmozd < 6) return;
        const most = [...ujjak.values()], koz = (t) => ({ x: t.reduce((s, a) => s + a.x, 0) / t.length, y: t.reduce((s, a) => s + a.y, 0) / t.length });
        const a = koz(elott), b = koz(most);
        nezet.x -= (b.x - a.x) / nezet.k; nezet.y -= (b.y - a.y) / nezet.k;
        if (most.length === 2) {
            const d = (t) => Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y);
            nagyit(d(most) / Math.max(1, d(elott)), b.x, b.y);
        } else rajzol();
    });
    const fel = (e) => ujjak.delete(e.pointerId);
    window.addEventListener("pointerup", fel); window.addEventListener("pointercancel", fel);
    terkep.addEventListener("wheel", (e) => { e.preventDefault(); nagyit(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
    function nagyit(m, cx, cy) {
        const r = terkep.getBoundingClientRect(), dx = cx - r.left - W / 2, dy = cy - r.top - H / 2, k = Math.max(.02, Math.min(6, nezet.k * m));
        nezet.x += dx / nezet.k - dx / k; nezet.y += dy / nezet.k - dy / k; nezet.k = k; rajzol();
    }

    // ======================= ŰRLAP =======================
    const lap = document.getElementById("utazasLap"), U = (id) => document.getElementById(id);
    let urlap = null;     // { i: index vagy null, hely, orszag, lat, lon, jel }
    U("utVarosok").innerHTML = "";
    U("utJelek").innerHTML = JELEK.map((j) => `<button type="button" data-jel="${j}">${j}</button>`).join("");
    const kisbetu = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    function urlapNyit(i) {
        const h = i == null ? null : helyek()[i];
        urlap = h ? Object.assign({ i }, h) : { i: null, hely: "", jel: "❤️" };
        U("utCim").textContent = h ? `${h.hely}` : "Új közös hely";
        U("utHelyMezo").hidden = !!h && !h.sajat;
        U("utHely").value = urlap.hely; U("utDatum").value = urlap.datum || ""; U("utJegyzet").value = urlap.jegyzet || "";
        U("utTorles").hidden = !(h && h.sajat);
        U("utUzenet").textContent = ""; U("utVarosok").innerHTML = "";
        jelRajz(); holRajz(); lap.hidden = false;
    }
    function jelRajz() { U("utJelek").querySelectorAll("button").forEach((b) => b.classList.toggle("aktiv", b.dataset.jel === urlap.jel)); U("utJel").value = urlap.jel; }
    function holRajz() { U("utHol").textContent = urlap.lat != null ? `📍 ${orszagNev(urlap.orszag) || "Helye megvan a térképen"}` : "Válassz a találatok közül, vagy jelöld ki a térképen."; }

    U("utHely").addEventListener("input", () => {
        const s = kisbetu(U("utHely").value.trim());
        urlap.hely = U("utHely").value.trim(); U("utUzenet").textContent = "";
        if (!urlap.kezi) { delete urlap.lat; delete urlap.lon; delete urlap.orszag; }
        const t = s.length < 2 ? [] : T.varosok.filter((v) => kisbetu(v[0]).startsWith(s)).slice(0, 5);
        U("utVarosok").innerHTML = t.map((v) => `<button type="button" data-v="${T.varosok.indexOf(v)}">${zaszlo(v[1])} ${esc(v[0])} <small>${esc(orszagNev(v[1]))}</small></button>`).join("");
        holRajz();
    });
    U("utVarosok").addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const [hely, orszag, lat, lon] = T.varosok[b.dataset.v];
        Object.assign(urlap, { hely, orszag, lat, lon, kezi: false });
        U("utHely").value = hely; U("utUzenet").textContent = U("utVarosok").innerHTML = ""; holRajz();
    });
    U("utJelek").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { urlap.jel = b.dataset.jel; jelRajz(); } });
    // A mezőben mindig egy emoji marad: az új a régi helyére lép, a betűket nem fogadja el
    U("utJel").addEventListener("focus", () => setTimeout(() => U("utJel").select(), 0));
    U("utJel").addEventListener("input", (e) => {
        if (e.isComposing) return;
        const uj = emojiBol(U("utJel").value);
        if (uj) { urlap.jel = uj; U("utUzenet").textContent = ""; jelRajz(); }
        else if (U("utJel").value) { U("utUzenet").textContent = "Ide egy emojit írj a billentyűzet 😀 gombjával."; jelRajz(); }
    });
    U("utJel").addEventListener("blur", jelRajz);
    U("utTerkepen").addEventListener("click", () => { kijelol = true; lap.hidden = true; q(".ut-sugo").hidden = false; });
    function kijeloles(e) {
        const r = terkep.getBoundingClientRect();
        const p = vissza((e.clientX - r.left - W / 2) / nezet.k + nezet.x, (e.clientY - r.top - H / 2) / nezet.k + nezet.y);
        const f = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.dataset && x.dataset.iso);
        Object.assign(urlap, { lat: Math.round(p.lat * 1000) / 1000, lon: Math.round(p.lon * 1000) / 1000, orszag: f && f.dataset.iso.length === 2 ? f.dataset.iso : undefined, kezi: true });
        kijelolVege();
    }
    function kijelolVege() { kijelol = null; q(".ut-sugo").hidden = true; lap.hidden = false; holRajz(); }

    U("utMentes").addEventListener("click", () => {
        const uz = (s) => { U("utUzenet").textContent = s; };
        const adat = { datum: U("utDatum").value || undefined, jegyzet: U("utJegyzet").value.trim() || undefined, jel: urlap.jel };
        if (urlap.i != null && !urlap.sajat) M.mod[urlap.id] = adat;
        else {
            if (!urlap.hely) return uz("Írd be a hely nevét!");
            if (urlap.lat == null) return uz("Válaszd ki a helyet a találatok közül, vagy koppints a „Kijelölöm a térképen” gombra.");
            const uj = Object.assign({ id: urlap.id || "s" + Date.now(), hely: urlap.hely, orszag: urlap.orszag, lat: urlap.lat, lon: urlap.lon }, adat);
            const n = M.sajat.findIndex((x) => x.id === uj.id);
            if (n >= 0) M.sajat[n] = uj; else M.sajat.push(uj);
        }
        if (!ment()) return uz("Nem sikerült menteni, tele van a tárhely.");
        const ujVolt = urlap.i == null, i = ujVolt ? helyek().length - 1 : urlap.i;
        lap.hidden = true; listaRajz(); kivalaszt(i);
        if (ujVolt) { FO.konfetti(60); FO.Hang.miau(); }
    });
    U("utTorles").addEventListener("click", () => {
        if (!confirm(`Törlöd ezt a helyet: ${urlap.hely}?`)) return;
        M.sajat = M.sajat.filter((x) => x.id !== urlap.id); ment();
        lap.hidden = true; aktiv = null; cicaT = { i: 0, u: 1 }; cicaOltozik(helyek()[0]); listaRajz(); mindet();
    });

    // ======================= ESEMÉNYEK, NYITÁS =======================
    gyoker.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b && b.closest(".ut-tuk") && elmozd > 8) return;
        if (kijelol) {
            if (b && b.hasAttribute("data-megse")) return kijelolVege();
            if (b && b.dataset.zoom) return kozepre(Number(b.dataset.zoom));
            if (e.target.closest(".ut-terkep") && elmozd < 8 && !e.target.closest(".ut-zoom, .ut-sugo")) kijeloles(e);
            return;
        }
        if (!b) return;
        if (b.hasAttribute("data-ki")) return bezar();
        if (b.hasAttribute("data-jatsz")) { if (gyoker.classList.contains("jatszik")) { allj(); mindet(); } else vegig(); return; }
        if (gyoker.classList.contains("jatszik")) allj();
        if (b.dataset.zoom) kozepre(Number(b.dataset.zoom));
        else if (b.hasAttribute("data-mind")) { aktiv = null; jelol(); mindet(); }
        else if (b.dataset.szerk) urlapNyit(Number(b.dataset.szerk));
        else if (b.hasAttribute("data-uj")) urlapNyit(null);
        else if (b.dataset.i) kivalaszt(Number(b.dataset.i));
    });
    const kozepre = (m) => repul({ x: nezet.x, y: nezet.y, k: Math.max(.02, Math.min(6, nezet.k * m)) }, 250);
    function meret() { const r = terkep.getBoundingClientRect(); if (r.width && (r.width !== W || r.height !== H)) { W = r.width; H = r.height; if (aktiv == null) nezet = illeszt(helyek()); rajzol(); } }
    if (window.ResizeObserver) new ResizeObserver(meret).observe(terkep); else window.addEventListener("resize", meret);

    function nyit() {
        gyoker.hidden = false; document.body.classList.add("terkepen");
        foldRajz();
        const hh = helyek();
        aktiv = null; cicaT = { i: Math.max(0, hh.length - 1), u: 1 }; cicaOltozik(hh[hh.length - 1]);
        listaRajz(); meret(); nezet = illeszt(hh); rajzol(); lista.scrollLeft = 0;
    }
    function bezar() { allj(); kijelol = null; q(".ut-sugo").hidden = true; gyoker.hidden = true; document.body.classList.remove("terkepen"); nyito.focus(); }
    nyito.addEventListener("click", () => { FO.Hang.pattan(); nyit(); });
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || gyoker.hidden) return;
        if (kijelol) kijelolVege(); else if (!lap.hidden) lap.hidden = true; else bezar();
    });
    if (new URLSearchParams(location.search).get("utazas") === "1") nyit();   // teszteléshez
})();
