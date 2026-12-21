// =====================================================================
//  CICAGONDOZÓ JÁTÉK (🎮) – szobák, etetés, fürdetés, alvás, bolt, minijátékok
//  Külön állapotot ment (kekcica.jatek.v1), a főoldali cicát nem írja felül.
//  A cica itt sem betegszik meg és nem hal meg: ha rég jártál nála, csak hiányoztál neki.
// =====================================================================
(() => {
    'use strict';

    const FO = window.KekCica, Cica = window.RajzoltCica, Mini = window.Minijatekok;
    const gyoker = document.getElementById("jatekNezet");
    if (!FO || !Cica || !Mini || !gyoker) return;

    const BE = Object.assign({ ehes: 8, tiszta: 4, kedv: 7, energia: 5, alvasTolt: 120, kezdoErme: 60 }, (window.BEALLITASOK || {}).jatek || {});
    const ORA = 3600 * 1000;
    const elem = (t) => t[Math.floor(Math.random() * t.length)];
    const szorit = (n) => Math.max(0, Math.min(100, n));

    // ======================= KÍNÁLAT =======================
    const KAJAK = [
        { id: "hal", ikon: "🐟", nev: "Hal", ar: 6, ehes: 22, kedv: 3 },
        { id: "tej", ikon: "🥛", nev: "Tej", ar: 4, ehes: 12, kedv: 4 },
        { id: "rak", ikon: "🍤", nev: "Rák", ar: 9, ehes: 26, kedv: 8 },
        { id: "csirke", ikon: "🍗", nev: "Csirke", ar: 12, ehes: 40, kedv: 4 },
        { id: "szusi", ikon: "🍣", nev: "Szusi", ar: 14, ehes: 34, kedv: 12 },
        { id: "eper", ikon: "🍓", nev: "Eper", ar: 5, ehes: 8, kedv: 10 },
        { id: "fagyi", ikon: "🍦", nev: "Fagyi", ar: 10, ehes: 12, kedv: 20 },
        { id: "torta", ikon: "🍰", nev: "Torta", ar: 16, ehes: 24, kedv: 26 },
        { id: "kave", ikon: "☕", nev: "Kávé", ar: 15, ehes: 2, kedv: 5, energia: 30 }
    ];
    const RUHAK = {
        sapka: [["masni", "Masni", 50, 1], ["virag", "Virág", 60, 1], ["sapka", "Bojtos sapka", 80, 2], ["party", "Partisapka", 90, 2], ["szakacs", "Szakácssapka", 110, 3], ["kalaz", "Szalmakalap", 130, 4], ["boszi", "Boszisapka", 160, 5], ["korona", "Korona", 300, 7], ["mikulas", "Mikulássapka", 0, 1]],
        szem: [["kerek", "Kerek szemüveg", 60, 1], ["napszemuveg", "Napszemüveg", 100, 3], ["szivszem", "Szívszemüveg", 140, 4]],
        nyak: [["nyakorv", "Csengős nyakörv", 50, 1], ["csokor", "Csokornyakkendő", 80, 2], ["sal", "Sál", 100, 3], ["medal", "Szívmedál", 150, 5]]
    };
    const BUNDAK = [["#b4d6fb", "Kék (az igazi)", 0, 1], ["#d9c7fb", "Levendula", 120, 2], ["#ffcfe0", "Rózsaszín", 120, 3], ["#c3ecd2", "Menta", 140, 4], ["#ffe0b0", "Barack", 140, 5], ["#ffffff", "Hófehér", 180, 6]];
    const TAPETAK = [["#fbd9c9", "Barack", 0, 1], ["#cfe6d6", "Zsálya", 70, 1], ["#d8d3f5", "Lila", 70, 2], ["#f8e2a0", "Vajsárga", 90, 3], ["#f9c6d6", "Rózsa", 90, 4]];

    const CSIKOK = [["ehes", "🍗", "Jóllakottság"], ["tiszta", "🧼", "Tisztaság"], ["kedv", "🎈", "Jókedv"], ["energia", "⚡", "Energia"]];
    const SZOBAK = [["nappali", "🛋️", "Nappali"], ["konyha", "🍽️", "Konyha"], ["furdo", "🛁", "Fürdő"], ["jatszo", "🕹️", "Játékok"], ["halo", "🌙", "Háló"]];

    // Napi feladatok: naponta 3 ebből
    const FELADATOK = [
        { id: "etet", cel: 3, sz: "Etesd meg 3-szor", ikon: "🍗" }, { id: "furdet", cel: 1, sz: "Fürdesd meg", ikon: "🛁" },
        { id: "jatek", cel: 2, sz: "Játssz 2 minijátékot", ikon: "🕹️" }, { id: "simi", cel: 30, sz: "Simogasd meg 30-szor", ikon: "💕" },
        { id: "erme", cel: 40, sz: "Gyűjts 40 érmét játékkal", ikon: "🪙" }, { id: "alvas", cel: 1, sz: "Tedd le aludni", ikon: "🌙" }
    ];
    const FELADAT_ERME = 20, MIND_ERME = 40;

    // Ajándéknaptár: 7 nap, utána elölről. Kihagyott naptól nem indul újra.
    const AJANDEKOK = [
        { erme: 20 }, { erme: 15, kaja: { rak: 2 } }, { erme: 35 }, { erme: 15, kaja: { fagyi: 2 } },
        { erme: 50 }, { erme: 20, kaja: { szusi: 2 } }, { erme: 100, kaja: { torta: 1 } }
    ];

    const SZ = {
        szia: ["Szia, {nev}! 💙", "De jó, hogy itt vagy, {nev}!", "Miau! Mit csinálunk ma?"],
        hianyzott: ["Hiányoztál, {nev}! 🥺💙", "Visszajöttél! Már vártalak, {nev}!"],
        ehes: ["Korog a pocim... 🐟", "{nev}, éhes 🥺"], tiszta: ["Kicsit poros lettem... 🛁", "Fürdés? Na jó, de csak veled!"],
        kedv: ["Unatkozom... játszunk? 🕹️", "{nev}, játszol velem? 🥺"], energia: ["Eepy... 🥱", "Úgy aludnék egyet... 🌙"],
        jol: ["Minden szuper, {nev}! 😻", "Te vagy a legjobb gazdi! 💙", "Ma is szeretlek, {nev}! ❤️", "Purr purr... 💕"],
        simi: ["Rrrrr... 💕", "Még, még! 🥰", "Pont ott! 😻"], bok: ["Hihi!", "Miau!", "Csikis! 😹", "Boop! 🐾"],
        nyam: ["Nyam-nyam! 😋", "Ez nagyon finom!", "Köszi, {nev}! 💙"], tele: ["Tele a pocim, nem fér több! 😅", "Majd később, jó? 🙈"],
        kave: ["Hűha, felébredtem! ⚡"], hab: ["Buborékok! 🫧", "Hihi, csikis a hab!"], oblit: ["Csillogok! ✨", "Tiszta cica, boldog cica! 🛁✨"],
        elobbSzappan: ["Előbb szappanozz be! 🧼"], jo: ["Jó éjt, {nev}! 💤", "Eepyzek... 💤"], ebred: ["Eepy voltam 🥱 Szia, {nev}!", "Jó reggelt! Kipihentem magam ✨"],
        alszik: ["Pszt... a cica alszik 💤"], faradt: ["Túl eepy vagyok játszani... 🥱 Előbb alvás!"], uj: ["Na, hogy áll? 😻", "Csini vagyok! ✨"]
    };

    // ======================= ÁLLAPOT =======================
    const KULCS = "kekcica.jatek.v1";
    const alap = () => ({
        ehes: 70, tiszta: 80, kedv: 65, energia: 85, ido: Date.now(), alszik: false,
        erme: BE.kezdoErme, szint: 1, xp: 0,
        kaja: { hal: 3, tej: 2, eper: 1 },
        van: [], bunda: BUNDAK[0][0], tapeta: TAPETAK[0][0], sapka: null, szem: null, nyak: null,
        ajandekNap: null, ajandekDb: 0, feladat: null, rekord: {}, latta: false
    });
    let J = alap();
    try { J = Object.assign(alap(), JSON.parse(localStorage.getItem(KULCS) || "{}")); } catch (e) { /* sérült mentés */ }
    const ment = () => { try { localStorage.setItem(KULCS, JSON.stringify(J)); } catch (e) { /* tele / tiltva */ } };

    // Az eltelt idő szerint fogynak a csíkok (akkor is, ha be volt zárva az app)
    function idoTelik() {
        const t = Date.now();
        let h = Math.max(0, t - J.ido) / ORA;
        J.ido = t;
        let ebredt = false;
        if (J.alszik) {
            const kell = (100 - J.energia) / BE.alvasTolt;
            const aludt = Math.min(h, kell);
            J.energia = szorit(J.energia + aludt * BE.alvasTolt);
            ["ehes", "tiszta", "kedv"].forEach((k) => { J[k] = szorit(J[k] - aludt * BE[k] * .5); });
            h -= aludt;
            if (J.energia >= 99.9) { J.energia = 100; J.alszik = false; ebredt = true; }
        }
        if (!J.alszik) ["ehes", "tiszta", "kedv", "energia"].forEach((k) => { J[k] = szorit(J[k] - h * BE[k]); });
        return ebredt;
    }

    function napiFeladat() {
        const ma = FO.datumKulcs();
        if (!J.feladat || J.feladat.nap !== ma) {
            let mag = Number(ma.replace(/-/g, ""));
            const rnd = () => (mag = (mag * 48271) % 2147483647) / 2147483647;
            const ids = FELADATOK.map((f) => ({ id: f.id, r: rnd() })).sort((a, b) => a.r - b.r).slice(0, 3).map((f) => f.id);
            J.feladat = { nap: ma, ids, db: {}, kesz: [], mind: false };
        }
        return J.feladat;
    }
    function halad(id, n = 1) {
        const f = napiFeladat();
        if (!f.ids.includes(id)) return;
        const d = FELADATOK.find((x) => x.id === id), volt = f.db[id] || 0;
        f.db[id] = Math.min(d.cel, volt + n);
        if (volt < d.cel && f.db[id] >= d.cel) { ertesit(`📋 Feladat kész: ${d.sz}!`); jelzesek(); }
    }

    const xpKell = () => 30 + J.szint * 20;
    function xp(n) {
        J.xp += n;
        let lepett = 0;
        while (J.xp >= xpKell()) { J.xp -= xpKell(); J.szint++; lepett += 15 + J.szint * 5; }
        if (lepett) {
            J.erme += lepett;
            FO.konfetti(90); dallam([523, 659, 784, 1047]);
            setTimeout(() => ertesit(`🎉 ${J.szint}. szint! +${lepett} 🪙`), 300);
        }
        fejlec();
    }

    // ======================= HANG =======================
    function dallam(hangok, hossz = .09) {
        const c = FO.Hang.indit(); if (!c) return;
        hangok.forEach((f, i) => {
            const t = c.currentTime + i * hossz, o = c.createOscillator(), g = c.createGain();
            o.type = "triangle"; o.frequency.value = f;
            g.gain.setValueAtTime(.0001, t);
            g.gain.exponentialRampToValueAtTime(.16, t + .012);
            g.gain.exponentialRampToValueAtTime(.0001, t + hossz + .08);
            o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + hossz + .1);
        });
    }
    const hang = (mi) => ({
        jo: () => dallam([740, 988], .05), csillag: () => dallam([784, 988, 1318], .06), rossz: () => dallam([220, 165], .1),
        ugras: () => dallam([420, 560], .035), erme: () => dallam([988, 1318], .06)
    }[mi] || (() => {}))();

    // ======================= FELÉPÍTÉS =======================
    gyoker.innerHTML = `
        <header class="jt-fej">
            <button class="jt-kerek" data-ki type="button" aria-label="Vissza a főoldalra">‹</button>
            <div class="jt-szint"><b></b><span class="jt-xp"><i></i></span></div>
            <button class="jt-kerek" data-hang type="button" aria-label="Hang"></button>
            <button class="jt-erme" type="button" aria-label="Bolt">🪙 <b></b></button>
        </header>
        <div class="jt-csikok">${CSIKOK.map(([k, i, n]) => `<div class="jt-csik" data-csik="${k}" role="img" aria-label="${n}"><span>${i}</span><div><i></i></div></div>`).join("")}</div>
        <section class="jt-szoba">
            <div class="jt-hatter"></div>
            <div class="jt-cica"><div class="jt-ugro"><div class="jt-rajz"></div><div class="jt-habok"></div></div></div>
            <div class="jt-elo"></div>
            <div class="jt-sotet"></div>
            <div class="jt-buborek" aria-live="polite"></div>
            <div class="jt-effekt" aria-hidden="true"></div>
        </section>
        <div class="jt-talca"></div>
        <nav class="jt-nav">${SZOBAK.map(([k, i, n]) => `<button type="button" data-szoba="${k}"><span>${i}</span>${n}</button>`).join("")}</nav>
        <div class="jt-panel" hidden></div>
        <div class="jt-mini" hidden></div>
        <div class="jt-ertesit" role="status"></div>`;
    const q = (s) => gyoker.querySelector(s);
    const szobaEl = q(".jt-szoba"), rajz = q(".jt-rajz"), cicaEl = q(".jt-cica"), ugro = q(".jt-ugro"), habok = q(".jt-habok"),
        buborek = q(".jt-buborek"), effekt = q(".jt-effekt"), talca = q(".jt-talca"), panel = q(".jt-panel"), miniEl = q(".jt-mini");

    let szoba = "nappali", ideiglenesArc = null, arcIdo = 0, hab = 0, oblit = 0;

    // ======================= CICA =======================
    function arc() {
        if (J.alszik) return "alszik";
        if (ideiglenesArc) return ideiglenesArc;
        if (J.energia < 18) return "faradt";
        if (Math.min(J.ehes, J.tiszta, J.kedv) < 20) return "szomoru";
        if (J.ehes > 60 && J.kedv > 60 && J.tiszta > 50) return "nyugodt";
        return "nyugodt";
    }
    const kinezet = (a) => ({ arc: a || arc(), bunda: J.bunda, sapka: J.sapka, szem: J.szem, nyak: J.nyak, piszok: J.tiszta < 60 ? (60 - J.tiszta) / 60 : 0 });
    let elozoRajz = "";
    function cicaFrissit() {
        const s = Cica.svg(kinezet());
        if (s !== elozoRajz) { rajz.innerHTML = s; elozoRajz = s; }
        cicaEl.classList.toggle("alszik", J.alszik);
        szobaEl.classList.toggle("sotet", J.alszik);
    }
    function arcot(a, ms) {
        ideiglenesArc = a; cicaFrissit(); clearTimeout(arcIdo);
        if (ms) arcIdo = setTimeout(() => { ideiglenesArc = null; cicaFrissit(); }, ms);
    }
    function ugrik() { ugro.classList.remove("ugrik"); void ugro.offsetWidth; ugro.classList.add("ugrik"); }

    let bubIdo = 0;
    function mond(lista) {
        buborek.textContent = FO.nevvel(Array.isArray(lista) ? elem(lista) : lista);
        buborek.classList.add("van");
        clearTimeout(bubIdo);
        bubIdo = setTimeout(() => buborek.classList.remove("van"), 3200);
    }
    function hogyVagy() {
        if (J.alszik) return SZ.alszik;
        const rossz = ["ehes", "tiszta", "kedv", "energia"].filter((k) => J[k] < 30).sort((a, b) => J[a] - J[b])[0];
        return rossz ? SZ[rossz] : SZ.jol;
    }

    function szall(jel, x, y, db = 1) {
        const r = szobaEl.getBoundingClientRect();
        for (let i = 0; i < db; i++) {
            const e = document.createElement("span");
            e.textContent = Array.isArray(jel) ? elem(jel) : jel;
            e.style.left = (x == null ? r.width / 2 : x - r.left) + (Math.random() - .5) * 50 + "px";
            e.style.top = (y == null ? r.height * .55 : y - r.top) + (Math.random() - .5) * 30 + "px";
            e.style.setProperty("--x", (Math.random() - .5) * 70 + "px");
            effekt.appendChild(e);
            setTimeout(() => e.remove(), 1100);
        }
    }

    let ertIdo = 0;
    function ertesit(sz) {
        const e = q(".jt-ertesit");
        e.textContent = sz; e.classList.add("van");
        clearTimeout(ertIdo); ertIdo = setTimeout(() => e.classList.remove("van"), 2600);
    }

    // ======================= FEJLÉC =======================
    function fejlec() {
        q(".jt-szint b").textContent = `${J.szint}. szint`;
        q(".jt-xp i").style.width = Math.round(J.xp / xpKell() * 100) + "%";
        q(".jt-erme b").textContent = J.erme;
        q("[data-hang]").textContent = FO.hangVan() ? "🔊" : "🔇";
        CSIKOK.forEach(([k, , n]) => {
            const e = q(`[data-csik="${k}"]`), v = Math.round(J[k]);
            e.querySelector("i").style.height = v + "%";
            e.classList.toggle("keves", v < 30);
            e.classList.toggle("kozep", v >= 30 && v < 60);
            e.setAttribute("aria-label", `${n}: ${v}%`);
        });
    }
    function jelzesek() {
        const f = napiFeladat();
        const vanKesz = f.ids.some((id) => (f.db[id] || 0) >= FELADATOK.find((x) => x.id === id).cel && !f.kesz.includes(id));
        const a = talca.querySelector("[data-tesz=ajandek]"), b = talca.querySelector("[data-tesz=feladat]");
        if (a) a.classList.toggle("jelez", J.ajandekNap !== FO.datumKulcs());
        if (b) b.classList.toggle("jelez", vanKesz);
    }

    // ======================= SZOBÁK (háttér) =======================
    const V = `stroke="#1c1a1e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
    function ablak(x, y) {
        const n = FO.napszak();
        const eg = { reggel: "#ffe3c2", nappal: "#bfe3ff", este: "#c3a8ee", ejjel: "#27305c" }[n];
        const egitest = n === "ejjel" || n === "este"
            ? `<path d="M${x + 66} ${y + 22} a20 20 0 1 0 14 34 a24 24 0 0 1 -14 -34 Z" fill="#ffe9a8"/><circle cx="${x + 24}" cy="${y + 30}" r="2.5" fill="#fff"/><circle cx="${x + 34}" cy="${y + 78}" r="2.5" fill="#fff"/>`
            : `<circle cx="${x + 70}" cy="${y + 34}" r="14" fill="#ffd166"/>`;
        const ho = FO.karacsonyVan() ? `<path d="M${x} ${y + 100} q18 -16 34 -6 q22 -12 36 2 q16 -10 30 4 Z" fill="#fff"/>` : "";
        return `<rect x="${x}" y="${y}" width="100" height="100" rx="12" fill="${eg}"/>${egitest}${ho}<rect x="${x}" y="${y}" width="100" height="100" rx="12" fill="none" ${V}/><path d="M${x + 50} ${y} V${y + 100} M${x} ${y + 50} H${x + 100}" ${V}/>`;
    }
    const keret = (fal, padlo, belso) => `<svg viewBox="0 0 390 460" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"><rect x="-300" y="-600" width="990" height="960" fill="${fal}"/><rect x="-300" y="350" width="990" height="200" fill="${padlo}"/><path d="M-300 350 H690" ${V}/>${belso}</svg>`;
    const HATTER = {
        nappali() {
            const n = FO.egyuttNapok();
            const kep = n != null && n >= 0
                ? `<rect x="252" y="70" width="104" height="84" rx="10" fill="#fffaf0" ${V}/><text x="304" y="108" text-anchor="middle" font-size="25" font-weight="800" fill="#c2416b">${n}</text><text x="304" y="134" text-anchor="middle" font-size="14" font-weight="700" fill="#c2416b">nap együtt</text>` : "";
            const fa = FO.karacsonyVan()
                ? `<path d="M336 318 V362" ${V}/><path d="M336 190 L374 256 H356 L386 318 H286 L316 256 H298 Z" fill="#5fae7d" ${V}/><circle cx="336" cy="186" r="9" fill="#ffd166" ${V}/><g stroke="none"><circle cx="330" cy="244" r="6" fill="#ff5c8a"/><circle cx="350" cy="276" r="6" fill="#ffd166"/><circle cx="318" cy="296" r="6" fill="#7ec8ff"/></g>`
                : `<path d="M340 316 Q316 270 296 262 M340 316 Q342 260 336 226 M340 316 Q362 272 380 266" ${V} fill="none"/><path d="M314 316 H368 L360 366 H322 Z" fill="#e8875a" ${V}/>`;
            return keret(J.tapeta, "#d9a877", ablak(34, 62) + kep + fa + `<ellipse cx="195" cy="412" rx="158" ry="32" fill="#fff3e2" ${V}/><ellipse cx="195" cy="412" rx="122" ry="21" fill="none" stroke="#ff8fb0" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/>`);
        },
        konyha: () => keret("#fff0c9", "#9fc7c4",
            `<g fill="#fff"><path d="M130 84 H262" ${V}/><path d="M142 84 V56 H172 V84 M190 84 V64 H212 V84" fill="#ff9d9d" ${V}/><circle cx="238" cy="68" r="14" fill="#8fd0b0" ${V}/></g>
             <rect x="6" y="128" width="92" height="236" rx="16" fill="#eaf6ff" ${V}/><path d="M6 214 H98 M82 156 V190 M82 236 V280" ${V}/><path d="M34 158 q-14 -14 0 -20 q8 0 8 8 q2 -8 10 -7 q12 6 -18 19Z" transform="translate(0 14)" fill="#ff5c8a"/>
             <rect x="288" y="244" width="120" height="120" fill="#ff9f68" ${V}/><path d="M276 240 H410" ${V} stroke-width="14"/><circle cx="340" cy="304" r="4" fill="#1c1a1e"/><path d="M318 232 q0 -26 22 -26 q22 0 22 26 Z" fill="#7a8cf0" ${V}/>
             <ellipse cx="195" cy="418" rx="120" ry="19" fill="#7fb0ac"/>`),
        furdo() {
            let csempe = "";
            for (let y = -580; y < 350; y += 62) csempe += `M-300 ${y} H690 `;
            for (let x = -288; x < 690; x += 62) csempe += `M${x} -600 V350 `;
            return keret("#c5ecf3", "#f4d3df", `<path d="${csempe}" stroke="#a4d8e2" stroke-width="3" fill="none"/>${ablak(262, 56)}<path d="M52 350 V92 Q52 56 88 56 H112 V84" fill="none" ${V} stroke-width="9"/><path d="M84 84 H140 L130 106 H94 Z" fill="#fff" ${V}/>`);
        },
        jatszo: () => keret("#cdc6f7", "#7d72bd",
            `<path d="M20 60 L64 94 L108 60 L152 94 L196 60 L240 94 L284 60 L328 94 L372 60" fill="none" ${V}/><g ${V}><path d="M46 80 l18 14 l18 -14 l-18 38Z" fill="#ff7aa2"/><path d="M134 80 l18 14 l18 -14 l-18 38Z" fill="#ffd166"/><path d="M222 80 l18 14 l18 -14 l-18 38Z" fill="#7ad7a8"/><path d="M310 80 l18 14 l18 -14 l-18 38Z" fill="#7ec8ff"/></g>
             <path d="M286 364 V188 Q286 172 302 172 H372 Q388 172 388 188 V364 Z" fill="#ff7aa2" ${V}/><rect x="302" y="192" width="70" height="60" rx="8" fill="#27305c" ${V}/><path d="M318 232 l10 -14 l10 8 l14 -18" stroke="#ffd166" stroke-width="5" fill="none"/><path d="M286 278 H388" ${V}/><circle cx="322" cy="268" r="4"/><circle cx="352" cy="268" r="6" fill="#ffd166"/>
             <path d="M34 364 V226" stroke="#1c1a1e" stroke-width="26"/><path d="M34 364 V226" stroke="#e9c79b" stroke-width="16"/><rect x="0" y="206" width="86" height="22" rx="10" fill="#fff3e2" ${V}/><circle cx="76" cy="272" r="12" fill="#ffd166" ${V}/><path d="M76 228 V260" ${V}/>
             <ellipse cx="195" cy="414" rx="140" ry="24" fill="#675ca8"/>`),
        halo: () => keret("#aebcf0", "#8c7ac0",
            `${ablak(40, 60)}<g ${V}><path d="M314 350 V262" /><path d="M280 262 L296 208 H332 L348 262 Z" fill="${J.alszik ? "#7d79a8" : "#ffe9a8"}"/></g>
             <path d="M36 398 V262 Q36 226 72 226 H318 Q354 226 354 262 V398 Z" fill="#ffd9e6" ${V} opacity="1"/><rect x="66" y="280" width="258" height="96" rx="34" fill="#fff" ${V}/>`)
    };
    const ELO = {
        furdo: `<svg viewBox="0 0 390 170" xmlns="http://www.w3.org/2000/svg"><path d="M58 150 l-12 16 M332 150 l12 16" ${V} stroke-width="10"/><path d="M30 34 H360 Q356 152 290 156 H100 Q34 152 30 34 Z" fill="#fff" ${V}/><rect x="16" y="20" width="358" height="25" rx="12" fill="#fff" ${V}/><g fill="#e9f8ff" stroke="#1c1a1e" stroke-width="4"><circle cx="82" cy="16" r="13"/><circle cx="110" cy="12" r="10"/><circle cx="292" cy="13" r="12"/><circle cx="318" cy="17" r="9"/></g></svg>`,
        halo: `<svg viewBox="0 0 390 170" xmlns="http://www.w3.org/2000/svg"><path d="M22 62 Q195 22 368 62 V170 H22 Z" fill="#7a8cf0" ${V}/><path d="M22 62 Q195 22 368 62 V92 Q195 52 22 92 Z" fill="#fff" ${V}/><g fill="#ffd166"><circle cx="82" cy="126" r="7"/><circle cx="160" cy="112" r="7"/><circle cx="238" cy="130" r="7"/><circle cx="312" cy="114" r="7"/></g></svg>`
    };

    // ======================= TÁLCA (szobánként) =======================
    const TALCA = {
        nappali: () => `<div class="jt-gombsor">
            <button type="button" data-tesz="ajandek"><span>🎁</span>Ajándék</button><button type="button" data-tesz="feladat"><span>📋</span>Feladatok</button>
            <button type="button" data-tesz="ruha"><span>🎀</span>Öltözködés</button><button type="button" data-tesz="bolt"><span>🛍️</span>Bolt</button></div>`,
        konyha: () => {
            const van = KAJAK.filter((k) => J.kaja[k.id] > 0);
            return `<div class="jt-kajak"><button type="button" class="jt-bolt" data-tesz="bolt"><span>🛍️</span>Bolt</button>${van.map((k) => `<button type="button" data-kaja="${k.id}" aria-label="${k.nev}, ${J.kaja[k.id]} db"><span>${k.ikon}</span><b>${J.kaja[k.id]}</b></button>`).join("")}</div>
                <p class="jt-tipp">${van.length ? "Húzd a kaját a cicához, vagy koppints rá" : "Üres a kamra! Vegyél valamit a boltban"}</p>`;
        },
        furdo: () => `<div class="jt-kajak kozepen"><button type="button" data-szerszam="szappan" aria-label="Szappan"><span>🧼</span></button><button type="button" data-szerszam="zuhany" aria-label="Zuhany"><span>🚿</span></button></div><p class="jt-tipp">Dörzsöld be szappannal, aztán öblítsd le</p>`,
        jatszo: () => `<div class="jt-jatekok">${Mini.lista.map((m) => `<button type="button" data-mini="${m.id}" style="--sz:${m.szin}"><span>${m.ikon}</span><b>${m.nev}</b><small>${J.rekord[m.id] ? "Rekord: " + J.rekord[m.id] : "Új!"}</small></button>`).join("")}</div>`,
        halo: () => `<button type="button" class="jt-lampa" data-tesz="lampa">${J.alszik ? "💡 Ébresztő!" : "🌙 Lámpaoltás"}</button><p class="jt-tipp">${J.alszik ? alvasIdo() : "Alvás közben visszatölt az energiája"}</p>`
    };
    function alvasIdo() {
        const p = Math.max(1, Math.ceil((100 - J.energia) / BE.alvasTolt * 60));
        return `Kb. ${p} perc múlva lesz teljesen kipihent. Közben bezárhatod az appot.`;
    }
    function talcaFrissit() { talca.innerHTML = TALCA[szoba](); jelzesek(); }

    function szobaba(uj) {
        if (J.alszik && uj !== "halo") { mond(SZ.alszik); ertesit("A cica alszik. A hálóban tudod felébreszteni."); return; }
        szoba = uj;
        gyoker.dataset.szoba = uj;
        hab = oblit = 0; habok.innerHTML = "";
        q(".jt-hatter").innerHTML = HATTER[uj]();
        q(".jt-elo").innerHTML = ELO[uj] || "";
        gyoker.querySelectorAll(".jt-nav button").forEach((b) => b.classList.toggle("aktiv", b.dataset.szoba === uj));
        gyoker.querySelectorAll(".jt-nav button").forEach((b) => b.setAttribute("aria-current", b.dataset.szoba === uj ? "page" : "false"));
        talcaFrissit(); cicaFrissit();
    }

    function frissit() { fejlec(); cicaFrissit(); jelzesek(); }

    // ======================= SIMOGATÁS + SZEMKÖVETÉS =======================
    let simi = null, simiTav = 0, simiMozg = 0, simiSzoveg = 0;
    cicaEl.addEventListener("pointerdown", (e) => {
        simi = { x: e.clientX, y: e.clientY }; simiTav = simiMozg = 0;
        try { cicaEl.setPointerCapture(e.pointerId); } catch (_) { /* régi böngésző */ }
        FO.Hang.indit();
    });
    cicaEl.addEventListener("pointermove", (e) => {
        if (!simi) return;
        const d = Math.hypot(e.clientX - simi.x, e.clientY - simi.y);
        simi = { x: e.clientX, y: e.clientY }; simiTav += d; simiMozg += d;
        if (simiTav < 70) return;
        simiTav = 0;
        FO.Hang.dorombol(); FO.rezges(8);
        szall(["💕", "❤️", "✨"], e.clientX, e.clientY);
        if (J.alszik) return;
        J.kedv = szorit(J.kedv + .6);
        halad("simi"); FO.szeretett();
        arcot("boldog", 900); fejlec();
        if (Date.now() - simiSzoveg > 2500) { simiSzoveg = Date.now(); mond(SZ.simi); }
    });
    const simiVege = () => {
        if (!simi) return;
        simi = null;
        if (simiMozg < 12) {
            ugrik(); FO.Hang.pattan();
            mond(Math.random() < .5 && !J.alszik ? SZ.bok : hogyVagy());
        }
        ment();
    };
    cicaEl.addEventListener("pointerup", simiVege);
    cicaEl.addEventListener("pointercancel", () => { simi = null; ment(); });
    szobaEl.addEventListener("pointermove", (e) => nezzen(e.clientX, e.clientY));
    function nezzen(x, y) {
        const r = rajz.getBoundingClientRect();
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .43), h = Math.hypot(dx, dy) || 1, k = Math.min(9, h / 12);
        rajz.style.setProperty("--nx", dx / h * k + "px"); rajz.style.setProperty("--ny", dy / h * k + "px");
    }

    // ======================= HÚZÁS (kaja, szappan, zuhany) =======================
    // Ha csak koppintanak (vagy billentyűzetről nyomják), a koppint() fut le.
    let huzas = null, nemKoppint = 0;
    talca.addEventListener("pointerdown", (e) => {
        const b = e.target.closest("[data-kaja],[data-szerszam]");
        if (!b || huzas) return;
        huzas = { b, id: e.pointerId, x: e.clientX, y: e.clientY, ex: e.clientX, ey: e.clientY, szellem: null };
        FO.Hang.indit();
    });
    window.addEventListener("pointermove", (e) => {
        if (!huzas || e.pointerId !== huzas.id) return;
        const dx = e.clientX - huzas.x, dy = e.clientY - huzas.y;
        if (!huzas.szellem) {
            if (Math.hypot(dx, dy) < 9) return;
            const s = document.createElement("div");
            s.className = "jt-szellem"; s.textContent = huzas.b.querySelector("span").textContent;
            gyoker.appendChild(s); huzas.szellem = s; huzas.b.classList.add("huzva");
            try { huzas.b.setPointerCapture(e.pointerId); } catch (_) { /* régi böngésző */ }
        }
        huzas.szellem.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
        nezzen(e.clientX, e.clientY);
        const kozel = cicahoz(e.clientX, e.clientY);
        if (huzas.b.dataset.kaja) {
            if (kozel && ideiglenesArc !== "eszik") arcot("eszik");
            else if (!kozel && ideiglenesArc === "eszik") arcot(null);
        } else if (kozel) dorzsol(huzas.b.dataset.szerszam, Math.hypot(e.clientX - huzas.ex, e.clientY - huzas.ey), e.clientX, e.clientY);
        huzas.ex = e.clientX; huzas.ey = e.clientY;
    });
    function huzasVege(e, megszakadt) {
        if (!huzas || e.pointerId !== huzas.id) return;
        const h = huzas; huzas = null;
        h.b.classList.remove("huzva");
        if (!h.szellem) return;
        h.szellem.remove(); nemKoppint = Date.now();
        if (!h.b.dataset.kaja) { ment(); return; }
        if (!megszakadt && cicahoz(e.clientX, e.clientY)) etet(h.b.dataset.kaja); else arcot(null);
    }
    window.addEventListener("pointerup", (e) => huzasVege(e, false));
    window.addEventListener("pointercancel", (e) => huzasVege(e, true));
    function cicahoz(x, y) {
        const r = rajz.getBoundingClientRect();
        return x > r.left && x < r.right && y > r.top + r.height * .1 && y < r.bottom;
    }

    function etet(id) {
        const k = KAJAK.find((x) => x.id === id);
        if (!k || !(J.kaja[id] > 0)) return;
        if (J.ehes > 95 && !k.energia) { arcot(null); mond(SZ.tele); ugrik(); return; }
        J.kaja[id]--;
        J.ehes = szorit(J.ehes + k.ehes); J.kedv = szorit(J.kedv + k.kedv); J.energia = szorit(J.energia + (k.energia || 0));
        J.tiszta = szorit(J.tiszta - 2);
        arcot("eszik"); setTimeout(() => { arcot("boldog", 1600); ugrik(); }, 380);
        FO.Hang.nyam(); FO.rezges(15);
        const r = rajz.getBoundingClientRect();
        szall([k.ikon, "✨", "💛"], r.left + r.width / 2, r.top + r.height * .5, 5);
        mond(k.energia ? SZ.kave : SZ.nyam);
        halad("etet"); xp(4); FO.etetett();
        ment(); talcaFrissit(); frissit();
    }

    let habSzoveg = 0;
    function dorzsol(mi, tav, x, y) {
        const r = ugro.getBoundingClientRect();
        if (mi === "szappan") {
            if (hab >= 100) return;
            hab = Math.min(100, hab + tav / 14); oblit = 0;
            while (habok.children.length < hab / 4) {
                const b = document.createElement("i"), m = 16 + Math.random() * 30;
                b.style.cssText = `width:${m}px;height:${m}px;left:${(x - r.left) / r.width * 100 + (Math.random() - .5) * 26}%;top:${(y - r.top) / r.height * 100 + (Math.random() - .5) * 22}%`;
                habok.appendChild(b);
            }
            if (Date.now() - habSzoveg > 2600) { habSzoveg = Date.now(); FO.Hang.pattan(); arcot("boldog", 1500); mond(hab > 80 ? "Jöhet a zuhany! 🚿" : SZ.hab); }
            return;
        }
        if (Math.random() < .5) szall("💧", x, y + 20);
        if (hab < 40) { if (Date.now() - habSzoveg > 2600) { habSzoveg = Date.now(); mond(SZ.elobbSzappan); } return; }
        oblit += tav / 9;
        const marad = Math.max(0, Math.round(hab / 4 * (1 - oblit / 100)));
        while (habok.children.length > marad) habok.lastChild.remove();
        if (oblit < 100) return;
        const kosz = J.tiszta < 90;
        J.tiszta = szorit(J.tiszta + hab); J.kedv = szorit(J.kedv + 4); hab = oblit = 0;
        halad("furdet"); if (kosz) xp(10);
        hang("csillag"); szall(["✨", "🫧"], null, null, 10); arcot("boldog", 2200); ugrik(); mond(SZ.oblit);
        ment(); frissit();
    }

    // ======================= TÁLCA GOMBJAI =======================
    talca.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b || Date.now() - nemKoppint < 350) return;
        if (b.dataset.kaja) return etet(b.dataset.kaja);
        if (b.dataset.szerszam) {      // koppintásra is működik, húzás nélkül
            const r = rajz.getBoundingClientRect();
            for (let i = 0; i < 6; i++) dorzsol(b.dataset.szerszam, 75, r.left + r.width * (.25 + Math.random() * .5), r.top + r.height * (.3 + Math.random() * .45));
            return;
        }
        if (b.dataset.mini) return miniNyit(b.dataset.mini);
        ({ ajandek: ajandekPanel, feladat: feladatPanel, ruha: () => boltPanel("sapka"), bolt: () => boltPanel("kaja"), lampa })[b.dataset.tesz]();
    });
    q(".jt-nav").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b && b.dataset.szoba !== szoba) { FO.Hang.pattan(); szobaba(b.dataset.szoba); }
    });
    q("[data-ki]").addEventListener("click", bezar);
    q(".jt-erme").addEventListener("click", () => boltPanel("kaja"));
    q("[data-hang]").addEventListener("click", () => { document.getElementById("hangGomb").click(); fejlec(); });

    function lampa() {
        if (J.alszik) { J.alszik = false; mond(SZ.ebred); FO.Hang.miau(); ugrik(); }
        else {
            if (J.energia > 95) { mond("Még egyáltalán nem vagyok álmos! ⚡"); return; }
            J.alszik = true; mond(SZ.jo); halad("alvas"); dallam([523, 440, 349], .22);
        }
        ment(); szobaba("halo"); frissit();
    }

    // ======================= PANELEK =======================
    function panelNyit(cim, belso, osztaly = "") {
        panel.className = "jt-panel " + osztaly;
        panel.innerHTML = `<div class="jt-lap"><div class="jt-lapfej"><h2>${cim}</h2><button type="button" class="jt-kerek" data-csuk aria-label="Bezárás">✕</button></div>${belso}</div>`;
        panel.hidden = false;
        gyoker.classList.toggle("bolt-nyitva", osztaly === "bolt");
    }
    function panelCsuk() { panel.hidden = true; gyoker.classList.remove("bolt-nyitva"); talcaFrissit(); frissit(); }
    panel.addEventListener("click", (e) => {
        if (e.target === panel || e.target.closest("[data-csuk]")) return panelCsuk();
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.ful) return boltPanel(b.dataset.ful);
        if (b.dataset.vesz) return vasarol(b.dataset.vesz);
        if (b.dataset.atvesz) return atvesz(b.dataset.atvesz);
        if (b.hasAttribute("data-bont")) return bont();
    });

    const ajandekSzoveg = (a) => `${a.erme} 🪙` + Object.entries(a.kaja || {}).map(([k, n]) => ` + ${n} ${KAJAK.find((x) => x.id === k).ikon}`).join("");
    function ajandekPanel() {
        const ma = J.ajandekNap === FO.datumKulcs(), i = J.ajandekDb % 7, kezd = ma ? (i + 6) % 7 : i;
        panelNyit("🎁 Napi ajándék", `<div class="jt-naptar">${AJANDEKOK.map((a, n) => `<div class="${n < kezd || (ma && n === kezd) ? "megvan" : n === kezd ? "ma" : ""}"><small>${n + 1}. nap</small><span>${n === 6 ? "🎁" : a.kaja ? KAJAK.find((x) => x.id === Object.keys(a.kaja)[0]).ikon : "🪙"}</span><b>${a.erme}</b></div>`).join("")}</div>
            <button type="button" class="jt-fogomb" data-bont ${ma ? "disabled" : ""}>${ma ? "Holnap jön a következő!" : "Kibontom: " + ajandekSzoveg(AJANDEKOK[i])}</button>
            <p class="jt-tipp">Ha kihagysz egy napot, nem baj: ott folytatod, ahol abbahagytad.</p>`);
    }
    function bont() {
        if (J.ajandekNap === FO.datumKulcs()) return;
        const a = AJANDEKOK[J.ajandekDb % 7];
        J.erme += a.erme;
        Object.entries(a.kaja || {}).forEach(([k, n]) => { J.kaja[k] = (J.kaja[k] || 0) + n; });
        J.ajandekNap = FO.datumKulcs(); J.ajandekDb++;
        FO.konfetti(60); hang("csillag"); ment(); fejlec(); ajandekPanel();
        ertesit("Kaptál: " + ajandekSzoveg(a));
    }

    function feladatPanel() {
        const f = napiFeladat();
        const sorok = f.ids.map((id) => {
            const d = FELADATOK.find((x) => x.id === id), n = f.db[id] || 0, kesz = n >= d.cel, atvett = f.kesz.includes(id);
            return `<li><span>${d.ikon}</span><div><b>${d.sz}</b><div class="jt-sav"><i style="width:${n / d.cel * 100}%"></i></div></div>
                <button type="button" data-atvesz="${id}" ${!kesz || atvett ? "disabled" : ""}>${atvett ? "✓" : kesz ? `+${FELADAT_ERME} 🪙` : `${n}/${d.cel}`}</button></li>`;
        }).join("");
        panelNyit("📋 Mai feladatok", `<ul class="jt-feladatok">${sorok}</ul><p class="jt-tipp">${f.mind ? "Mind megvan mára! Holnap újak jönnek. 💙" : `Ha mindhárom megvan: még +${MIND_ERME} 🪙`}</p>`);
    }
    function atvesz(id) {
        const f = napiFeladat(), d = FELADATOK.find((x) => x.id === id);
        if ((f.db[id] || 0) < d.cel || f.kesz.includes(id)) return;
        f.kesz.push(id); J.erme += FELADAT_ERME; hang("erme"); xp(8);
        if (f.kesz.length === 3 && !f.mind) { f.mind = true; J.erme += MIND_ERME; FO.konfetti(80); ertesit(`Minden feladat kész! +${MIND_ERME} 🪙`); }
        ment(); fejlec(); feladatPanel();
    }

    // ---------- Bolt + öltözködés ----------
    const FULEK = [["kaja", "🍗", "Kaja"], ["sapka", "🎩", "Fejre"], ["szem", "👓", "Szemre"], ["nyak", "🧣", "Nyakba"], ["bunda", "🎨", "Bunda"], ["tapeta", "🖼️", "Tapéta"]];
    let boltFul = "kaja";
    const megvan = (ful, id) => (ful === "bunda" ? BUNDAK : ful === "tapeta" ? TAPETAK : RUHAK[ful]).find((x) => x[0] === id)[2] === 0 && id !== "mikulas" || J.van.includes(id);
    function boltPanel(ful) {
        const valt = panel.hidden || boltFul !== ful, gorget = valt ? 0 : panel.querySelector(".jt-aruk").scrollTop;
        boltFul = ful;
        let aruk;
        if (ful === "kaja") {
            aruk = KAJAK.map((k) => `<button type="button" data-vesz="${k.id}" class="${J.erme < k.ar ? "draga" : ""}"><span class="jt-arukep">${k.ikon}</span><b>${k.nev}</b><em>🪙 ${k.ar}</em>${J.kaja[k.id] ? `<i>${J.kaja[k.id]}</i>` : ""}</button>`);
        } else {
            const lista = ful === "bunda" ? BUNDAK : ful === "tapeta" ? TAPETAK : RUHAK[ful];
            aruk = lista.filter((x) => x[0] !== "mikulas" || J.van.includes("mikulas")).map(([id, nev, ar, szint]) => {
                const van = megvan(ful, id), rajta = J[ful] === id, zart = !van && J.szint < szint;
                const kep = RUHAK[ful] ? Cica.ruhaKep(id) : `<u style="background:${id}"></u>`;
                return `<button type="button" data-vesz="${id}" class="${rajta ? "rajta" : ""} ${zart ? "zart" : !van && J.erme < ar ? "draga" : ""}" aria-pressed="${rajta}"><span class="jt-arukep">${kep}</span><b>${nev}</b><em>${rajta ? "✓ Rajta" : van ? "Megvan" : zart ? `🔒 ${szint}. szint` : "🪙 " + ar}</em></button>`;
            });
        }
        panelNyit(ful === "kaja" ? "🛍️ Bolt" : "🎀 Öltözködés", `<div class="jt-fulek">${FULEK.map(([k, i, n]) => `<button type="button" data-ful="${k}" class="${k === ful ? "aktiv" : ""}" aria-label="${n}">${i}</button>`).join("")}</div><div class="jt-aruk">${aruk.join("")}</div>`, "bolt");
        panel.classList.toggle("halk", !valt);
        panel.querySelector(".jt-aruk").scrollTop = gorget;
    }
    function vasarol(id) {
        const ful = boltFul;
        const nincsPenz = () => { hang("rossz"); ertesit("Nincs elég érméd. Játssz egyet a cicával! 🕹️"); };
        if (ful === "kaja") {
            const k = KAJAK.find((x) => x.id === id);
            if (J.erme < k.ar) return nincsPenz();
            J.erme -= k.ar; J.kaja[id] = (J.kaja[id] || 0) + 1; hang("erme");
        } else {
            const [, , ar, szint] = (ful === "bunda" ? BUNDAK : ful === "tapeta" ? TAPETAK : RUHAK[ful]).find((x) => x[0] === id);
            if (!megvan(ful, id)) {
                if (J.szint < szint) { hang("rossz"); ertesit(`Ez a ${szint}. szinttől vehető meg.`); return; }
                if (J.erme < ar) return nincsPenz();
                J.erme -= ar; J.van.push(id); J[ful] = id; hang("csillag"); xp(5);
            } else { J[ful] = J[ful] === id && RUHAK[ful] ? null : id; FO.Hang.pattan(); }
            if (ful === "tapeta") q(".jt-hatter").innerHTML = HATTER[szoba]();
            else { arcot("boldog", 1300); ugrik(); mond(SZ.uj); }
        }
        ment(); talcaFrissit(); frissit(); boltPanel(ful);
    }

    // ======================= MINIJÁTÉKOK =======================
    let miniAllj = null;
    const KEPEK = ["boldog_hal.png", "boldog_gombolyag.png", "boldog_level.png", "boldog_puszi.png", "boldog_sziv_olel.png", "boldog_virag.png", "unnep_parti.png", "reggel_integet.png", "alvo_parna.png", "karacsony_ajandek.png"];
    function miniNyit(id) {
        if (J.energia < 8) { mond(SZ.faradt); hang("rossz"); return; }
        const m = Mini.lista.find((x) => x.id === id);
        miniEl.dataset.id = id; miniEl.style.setProperty("--sz", m.szin);
        miniEl.innerHTML = `<div class="mj-fej"><button type="button" class="jt-kerek" data-mki aria-label="Kilépés a játékból">‹</button><b>${m.nev}</b><span class="mj-pont">0</span></div><div class="mj-ter"></div>
            <div class="mj-lap-kozep"><span>${m.ikon}</span><h2>${m.nev}</h2><p>${m.leiras}</p><button type="button" class="jt-fogomb" data-mstart>Indulhat!</button></div>`;
        miniEl.hidden = false;
    }
    async function miniIndul(id) {
        const m = Mini.lista.find((x) => x.id === id);
        const lap = miniEl.querySelector(".mj-lap-kozep"); if (lap) lap.remove();
        const ter = miniEl.querySelector(".mj-ter"); ter.innerHTML = "";
        miniEl.querySelector(".mj-pont").textContent = "0";
        FO.Hang.indit();
        const cica = await Cica.kep(kinezet("nyugodt"));
        if (miniEl.hidden || miniEl.dataset.id !== id) return;
        miniAllj = m.indit(ter, {
            cica, kepek: KEPEK, hang,
            pont: (n) => { miniEl.querySelector(".mj-pont").textContent = n; },
            vege: (p) => miniVege(m, p)
        });
    }
    function miniVege(m, p) {
        if (!miniAllj) return;
        miniAllj(); miniAllj = null;
        const erme = p > 0 ? m.erme(p) : 1, uj = p > (J.rekord[m.id] || 0);
        if (uj) J.rekord[m.id] = p;
        J.erme += erme; J.kedv = szorit(J.kedv + 18); J.energia = szorit(J.energia - 6); J.ehes = szorit(J.ehes - 2);
        halad("jatek"); halad("erme", erme); FO.jatszott();
        if (uj) FO.konfetti(60);
        hang("csillag"); xp(8 + Math.min(12, Math.round(p / 6))); ment();
        const l = document.createElement("div");
        l.className = "mj-lap-kozep";
        l.innerHTML = `<div class="mj-cica">${Cica.svg(kinezet("boldog"))}</div><h2>${uj ? "Új rekord!" : "Szép volt!"}</h2><p><b>${p}</b> pont, rekord: ${J.rekord[m.id] || 0}</p><p class="mj-nyer">+${erme} 🪙</p>
            <button type="button" class="jt-fogomb" data-mstart>Még egyszer</button><button type="button" class="jt-fogomb masod" data-mki>Vissza a cicához</button>`;
        miniEl.appendChild(l);
    }
    function miniCsuk() {
        if (miniAllj) { miniAllj(); miniAllj = null; }
        miniEl.hidden = true; miniEl.innerHTML = "";
        talcaFrissit(); frissit();
    }
    miniEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-mki]")) return miniCsuk();
        if (e.target.closest("[data-mstart]")) {
            if (J.energia < 8) { miniCsuk(); mond(SZ.faradt); return; }
            miniIndul(miniEl.dataset.id);
        }
    });

    // ======================= NYITÁS / ZÁRÁS =======================
    let ora = 0;
    function utem() {
        if (document.hidden || gyoker.hidden) return;
        const aludt = J.alszik, ebredt = idoTelik();
        if (aludt && ebredt) { mond(SZ.ebred); szobaba("halo"); }
        else if (J.alszik && szoba === "halo") { const t = talca.querySelector(".jt-tipp"); if (t) t.textContent = alvasIdo(); szall("💤"); }
        frissit(); ment();
    }
    function nyit() {
        const elteltOra = J.latta ? (Date.now() - J.ido) / ORA : 0;
        const ebredt = idoTelik();
        if (FO.karacsonyVan() && !J.van.includes("mikulas")) { J.van.push("mikulas"); if (!J.sapka) J.sapka = "mikulas"; }
        gyoker.hidden = false;
        document.body.classList.add("jatekban");
        elozoRajz = "";
        szobaba(J.alszik ? "halo" : "nappali"); frissit();
        clearInterval(ora); ora = setInterval(utem, 5000);
        if (!J.alszik) mond(ebredt ? SZ.ebred : elteltOra > 12 ? SZ.hianyzott : Math.min(J.ehes, J.tiszta, J.kedv, J.energia) < 30 ? hogyVagy() : SZ.szia);
        J.latta = true; ment();
    }
    function bezar() {
        idoTelik(); ment();
        clearInterval(ora);
        panel.hidden = true; gyoker.classList.remove("bolt-nyitva");
        if (!miniEl.hidden) miniCsuk();
        gyoker.hidden = true;
        document.body.classList.remove("jatekban");
        document.getElementById("jatekNezetGomb").focus();
    }
    document.getElementById("jatekNezetGomb").addEventListener("click", () => { FO.Hang.pattan(); nyit(); });
    document.addEventListener("visibilitychange", () => {
        if (gyoker.hidden) return;
        if (document.hidden) { idoTelik(); ment(); } else utem();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || gyoker.hidden) return;
        if (!miniEl.hidden) miniCsuk(); else if (!panel.hidden) panelCsuk(); else bezar();
    });

    // Teszteléshez: ?jatek=1 egyből megnyitja, ?teszt=1 mellett az állapot is elérhető
    const P = new URLSearchParams(location.search);
    if (P.get("teszt") === "1") window.__jatek = { J, idoTelik, frissit, ment, miniVege, Mini, szobaba, boltPanel };
    if (P.get("jatek") === "1") nyit();
})();
