// =====================================================================
//  MINIJÁTÉKOK a cicagondozóhoz
//  Mindegyik: indit(doboz, { cica, kepek, hang, pont(n), vege(pont) }) -> leállító függvény
// =====================================================================
window.Minijatekok = (() => {
    'use strict';

    const veletlen = (a, b) => a + Math.random() * (b - a);
    const elem = (t) => t[Math.floor(Math.random() * t.length)];

    // Közös vászon: méretezés, ujjkövetés, képkocka-ciklus (rejtett oldalnál megáll)
    function vaszon(doboz, kocka) {
        const c = document.createElement("canvas");
        c.className = "mj-vaszon";
        doboz.appendChild(c);
        const W = doboz.clientWidth, H = doboz.clientHeight;
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
        const g = c.getContext("2d");
        g.scale(dpr, dpr);
        const ujj = { x: W / 2 };
        const kovet = (e) => { ujj.x = e.clientX - c.getBoundingClientRect().left; };
        c.addEventListener("pointerdown", kovet);
        c.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") kovet(e); });
        const nyil = (e) => {
            if (e.key === "ArrowLeft") ujj.x = Math.max(0, ujj.x - 40);
            if (e.key === "ArrowRight") ujj.x = Math.min(W, ujj.x + 40);
        };
        document.addEventListener("keydown", nyil);
        let fut = true, elozo = 0, keres = 0;
        const lep = (t) => {
            if (!fut) return;
            const dt = elozo ? Math.min(0.04, (t - elozo) / 1000) : 0;
            elozo = t;
            kocka(g, dt, W, H, ujj);
            if (fut) keres = requestAnimationFrame(lep);
        };
        keres = requestAnimationFrame(lep);
        return () => { fut = false; cancelAnimationFrame(keres); document.removeEventListener("keydown", nyil); };
    }

    function jel(g, s, x, y, meret, fok = 0) {
        g.save();
        g.translate(x, y); g.rotate(fok);
        g.font = `${meret}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = "#1c1a1e";
        g.fillText(s, 0, 0);
        g.restore();
    }

    function felho(g, x, y, w, szin) {
        g.beginPath();
        g.moveTo(x - w / 2 + 9, y + 9);
        g.arc(x - w / 2 + 9, y, 9, Math.PI / 2, Math.PI * 1.5);
        g.arc(x - w * .16, y - 8, w * .17, Math.PI, 0);
        g.arc(x + w * .17, y - 5, w * .14, Math.PI * 1.2, 0);
        g.arc(x + w / 2 - 9, y, 9, -Math.PI / 2, Math.PI / 2);
        g.closePath();
        g.fillStyle = szin; g.fill();
        g.lineWidth = 3; g.strokeStyle = "#1c1a1e"; g.lineJoin = "round"; g.stroke();
    }

    const cicaRajz = (g, kep, x, y, w, sx = 1, sy = 1) => {
        if (!kep) { jel(g, "🐱", x, y - w / 2, w * .8); return; }
        g.save(); g.translate(x, y); g.scale(sx, sy);
        const h = w * 620 / 560;
        g.drawImage(kep, -w * .46, -h * .97, w, h);
        g.restore();
    };

    // ---------- 1. Haleső ----------
    function haleso(doboz, o) {
        let targyak = [], ido = 0, kov = 0.4, pont = 0, elet = 3, x = null, villan = 0, nyul = 0, kesz = false;
        const FAJTA = [["🐟", 1, 50], ["🐠", 2, 22], ["🍤", 3, 12], ["⭐", 5, 5], ["🥒", 0, 0]];
        return vaszon(doboz, (g, dt, W, H, ujj) => {
            ido += dt; kov -= dt;
            const CW = 104, talaj = H - 14;
            if (x === null) x = W / 2;
            const cel = Math.max(CW * .4, Math.min(W - CW * .4, ujj.x));
            x += (cel - x) * Math.min(1, dt * 16);
            if (kov <= 0) {
                kov = Math.max(0.28, 0.85 - ido * 0.011);
                let f;
                if (Math.random() < Math.min(0.36, 0.14 + ido * 0.004)) f = FAJTA[4];
                else { let r = Math.random() * 89; f = FAJTA.find((q) => (r -= q[2]) < 0) || FAJTA[0]; }
                targyak.push({ f, x: veletlen(26, W - 26), y: -24, v: veletlen(120, 170) + ido * 4.2, r: veletlen(-.4, .4), fr: veletlen(-1.6, 1.6) });
            }
            villan = Math.max(0, villan - dt * 3); nyul = Math.max(0, nyul - dt * 5);
            g.clearRect(0, 0, W, H);
            targyak = targyak.filter((t) => {
                t.y += t.v * dt; t.r += t.fr * dt;
                if (t.y > talaj - 92 && t.y < talaj - 16 && Math.abs(t.x - x) < 50) {
                    if (t.f[0] === "🥒") { elet--; villan = 1; o.hang("rossz"); }
                    else { pont += t.f[1]; nyul = 1; o.pont(pont); o.hang(t.f[1] >= 5 ? "csillag" : "jo"); }
                    return false;
                }
                jel(g, t.f[0], t.x, t.y, 36, t.r);
                return t.y < H + 30;
            });
            cicaRajz(g, o.cica, x + (villan ? Math.sin(villan * 40) * 5 : 0), talaj, CW, 1 + nyul * .08, 1 - nyul * .1);
            if (villan) { g.fillStyle = `rgba(232,69,90,${villan * .25})`; g.fillRect(0, 0, W, H); }
            for (let i = 0; i < 3; i++) { g.globalAlpha = i < elet ? 1 : .2; jel(g, "❤️", W - 22 - i * 28, 22, 21); }
            g.globalAlpha = 1;
            if (elet <= 0 && !kesz) { kesz = true; setTimeout(() => o.vege(pont), 250); }
        });
    }

    // ---------- 2. Felhőugró ----------
    function felhougro(doboz, o) {
        let lapok = null, csillagok = [], c, kamera = 0, max = 0, extra = 0, kesz = false, teteje;
        const pontszam = () => Math.floor(max / 60) + extra;
        return vaszon(doboz, (g, dt, W, H, ujj) => {
            if (kesz) return;
            const ujLap = (y) => {
                const nehez = Math.min(1, max / 9000);
                const l = { x: veletlen(46, W - 46), y, w: 92 - nehez * 28, v: Math.random() < nehez * .55 + .06 ? veletlen(35, 80) * elem([-1, 1]) : 0, rugo: Math.random() < .08 };
                if (Math.random() < .22) csillagok.push({ x: l.x, y: y - 46, v: l });
                return l;
            };
            if (!lapok) {
                lapok = [{ x: W / 2, y: H - 40, w: 130, v: 0 }];
                teteje = H - 40;
                c = { x: W / 2, y: H - 60, vy: -620, ny: 0 };
            }
            while (teteje > kamera - 80) { teteje -= veletlen(62, 84 + Math.min(34, max / 260)); lapok.push(ujLap(teteje)); }
            const elozoY = c.y;
            c.vy += 1150 * dt; c.y += c.vy * dt;
            c.x += (Math.max(20, Math.min(W - 20, ujj.x)) - c.x) * Math.min(1, dt * 11);
            c.ny = Math.max(0, c.ny - dt * 4);
            for (const l of lapok) {
                l.x += l.v * dt;
                if (l.x < 40 || l.x > W - 40) { l.v *= -1; l.x = Math.max(40, Math.min(W - 40, l.x)); }
                if (c.vy > 0 && elozoY <= l.y - 6 && c.y >= l.y - 6 && Math.abs(c.x - l.x) < l.w / 2 + 16) {
                    c.y = l.y - 6; c.vy = l.rugo ? -980 : -620; c.ny = 1;
                    o.hang(l.rugo ? "csillag" : "ugras");
                }
            }
            csillagok = csillagok.filter((s) => {
                if (Math.hypot(s.v.x - c.x, s.y - (c.y - 34)) < 44) { extra += 3; o.hang("jo"); o.pont(pontszam()); return false; }
                return s.y < kamera + H + 40;
            });
            const cel = c.y - H * .45;
            if (cel < kamera) kamera = cel;
            lapok = lapok.filter((l) => l.y < kamera + H + 30);
            if (-kamera > max) { max = -kamera; o.pont(pontszam()); }

            g.clearRect(0, 0, W, H);
            lapok.forEach((l) => { felho(g, l.x, l.y - kamera, l.w, l.rugo ? "#ffd1e0" : l.v ? "#d9e6ff" : "#fff"); if (l.rugo) jel(g, "💗", l.x, l.y - kamera - 6, 16); });
            csillagok.forEach((s) => jel(g, "⭐", s.v.x, s.y - kamera, 26));
            cicaRajz(g, o.cica, c.x, c.y - kamera + 2, 74, 1 + c.ny * .12, 1 - c.ny * .14);
            if (c.y > kamera + H + 70) { kesz = true; o.hang("rossz"); setTimeout(() => o.vege(pontszam()), 200); }
        });
    }

    // ---------- 3. Memória ----------
    function memoria(doboz, o) {
        const racs = document.createElement("div");
        racs.className = "mj-memoria";
        doboz.appendChild(racs);
        const lapok = o.kepek.slice().sort(() => Math.random() - .5).slice(0, 8);
        const pakli = lapok.concat(lapok).map((k) => ({ k, r: Math.random() })).sort((a, b) => a.r - b.r);
        let nyitva = [], par = 0, hiba = 0, zar = false, el = true;
        const pontszam = () => Math.max(par * 3 - Math.max(0, hiba - 4), par);
        pakli.forEach((p, i) => {
            const b = document.createElement("button");
            b.type = "button"; b.className = "mj-lap"; b.setAttribute("aria-label", `${i + 1}. kártya`);
            b.innerHTML = `<span class="mj-hat">🐾</span><img alt="" src="${p.k}" draggable="false">`;
            b.addEventListener("click", () => {
                if (zar || b.classList.contains("nyitva")) return;
                b.classList.add("nyitva"); o.hang("ugras");
                nyitva.push({ b, k: p.k });
                if (nyitva.length < 2) return;
                const [x, y] = nyitva; nyitva = [];
                if (x.k === y.k) {
                    par++; o.hang("jo"); o.pont(pontszam());
                    x.b.classList.add("par"); y.b.classList.add("par");
                    if (par === lapok.length) setTimeout(() => el && o.vege(pontszam()), 800);
                } else {
                    hiba++; zar = true;
                    setTimeout(() => { x.b.classList.remove("nyitva"); y.b.classList.remove("nyitva"); zar = false; o.pont(pontszam()); }, 750);
                }
            });
            racs.appendChild(b);
        });
        return () => { el = false; };
    }

    // ---------- 4. Kapd el! ----------
    function kapdel(doboz, o) {
        const IDO = 30;
        const keret = document.createElement("div");
        keret.className = "mj-kapd";
        keret.innerHTML = `<div class="mj-ido"><i></i></div><div class="mj-lyukak"></div>`;
        doboz.appendChild(keret);
        const racs = keret.lastChild, csik = keret.querySelector("i");
        const lyukak = [];
        let pont = 0, hatra = IDO, el = true, idozito = 0, elozo = performance.now();
        for (let i = 0; i < 9; i++) {
            const b = document.createElement("button");
            b.type = "button"; b.className = "mj-lyuk"; b.setAttribute("aria-label", `${i + 1}. doboz`);
            b.innerHTML = "<span></span>";
            const l = { b, s: b.firstChild, mi: null, t: 0 };
            b.addEventListener("pointerdown", () => {
                if (!l.mi) return;
                const mi = l.mi; l.mi = null; clearTimeout(l.t);
                b.classList.remove("fent"); b.classList.add(mi === "🥒" ? "rossz" : "jo");
                setTimeout(() => b.classList.remove("rossz", "jo"), 260);
                if (mi === "🥒") { pont = Math.max(0, pont - 3); o.hang("rossz"); }
                else { pont += mi === "🌟" ? 5 : mi === "🐭" ? 2 : 1; o.hang(mi === "🌟" ? "csillag" : "jo"); }
                o.pont(pont);
            });
            racs.appendChild(b); lyukak.push(l);
        }
        const kor = () => {
            if (!el) return;
            const m = performance.now();
            if (!document.hidden) hatra -= Math.min(1.5, (m - elozo) / 1000);
            elozo = m;
            csik.style.width = Math.max(0, hatra / IDO * 100) + "%";
            if (hatra <= 0) { el = false; o.vege(pont); return; }
            const halad = 1 - hatra / IDO;
            const ures = lyukak.filter((l) => !l.mi);
            if (ures.length > 5) {
                const l = elem(ures), r = Math.random();
                l.mi = r < .2 ? "🥒" : r < .27 ? "🌟" : r < .5 ? "🐭" : "🧶";
                l.s.textContent = l.mi; l.b.classList.add("fent");
                l.t = setTimeout(() => { l.mi = null; l.b.classList.remove("fent"); }, 1250 - halad * 550);
            }
            idozito = setTimeout(kor, 620 - halad * 300);
        };
        idozito = setTimeout(kor, 400);
        return () => { el = false; clearTimeout(idozito); lyukak.forEach((l) => clearTimeout(l.t)); };
    }

    return {
        lista: [
            { id: "haleso", nev: "Haleső", ikon: "🐟", szin: "#bfe3ff", leiras: "Húzd az ujjad, és kapd el a halakat! Az uborkától fél a cica. 🥒", indit: haleso, erme: (p) => Math.min(45, 3 + Math.round(p * .45)) },
            { id: "felhougro", nev: "Felhőugró", ikon: "☁️", szin: "#d5d0ff", leiras: "A cica magától ugrál. Húzd az ujjad, hogy a következő felhőre érkezzen!", indit: felhougro, erme: (p) => Math.min(45, 3 + Math.round(p * .28)) },
            { id: "memoria", nev: "Memória", ikon: "🃏", szin: "#ffd9e6", leiras: "Keresd meg a cicák párját, minél kevesebb hibával!", indit: memoria, erme: (p) => 4 + Math.round(p * .9) },
            { id: "kapdel", nev: "Kapd el!", ikon: "🧶", szin: "#ffe6b8", leiras: "30 másodperc: koppints a gombolyagra és az egérre! Az uborkára ne. 🥒", indit: kapdel, erme: (p) => Math.min(45, 3 + Math.round(p * .45)) }
        ]
    };
})();
