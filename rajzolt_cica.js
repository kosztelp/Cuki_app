// =====================================================================
//  RAJZOLT CICA (SVG) – a gondoskodós játék karaktere
//  A körvonal ugyanaz, mint a többi képen (forras/uj_cicak_rajzolo.py),
//  de rétegekből áll: pislog, tátog, piszkos lesz, és ruhát lehet rá adni.
// =====================================================================
window.RajzoltCica = (() => {
    'use strict';

    const FEK = "#1c1a1e";
    const TEST = "M40 366 L46 354 L46 336 L34 317 L34 277 L41 264 L64 239 L63.3 220 L58.3 214 L55 203 L42 190.7 L42 178 L45 172 L45.3 160.3 L56 158.3 L62 153 L70 139 L86.3 119 L90 92 L94 84 L94 71 L99.3 62 L100.3 54 L112 40.3 L142 52.3 L179 77 L187 85 L195 88 L264 87 L299 60.7 L325 46.3 L337 44.3 L342 40.3 L354.7 54 L355.7 62 L361 71 L361 84 L365 92 L367.7 117 L393 153 L399 158.3 L409.7 160.3 L410 172 L413 178 L413.3 190 L400 203 L396.7 214 L391 222 L391.7 241 L414 264 L421 277 L421 317 L409 336 L409 354 L415 366 Q421 450 407 476 Q389 514 371 480 Q353 514 335 480 Q317 514 299 480 Q295 446 228 442 Q161 446 157 480 Q139 514 121 480 Q103 514 85 480 Q67 514 49 480 Q34 450 40 366 Z";
    const FAROK = "M473 359 L457 358 L440 368.3 L424 371 L411 368.3 L405 364 L405.3 438.7 L418 439 L442 428 L460 426.7 L475 413 L486.7 395 L487 379 L480 366 Z";
    const DOBOZ = "-30 -110 560 620";

    const vonal = (d, fill = "none", w = 20) =>
        `<path d="${d}" fill="${fill}" stroke="${FEK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

    // ---------- Ruhák (a cica koordinátáiban rajzolva) ----------
    const RUHAK = {
        masni: `<g transform="rotate(14 322 62)">${vonal("M322 62 L272 30 Q258 62 272 94 Z", "#ff7aa2", 14)}${vonal("M322 62 L372 30 Q386 62 372 94 Z", "#ff7aa2", 14)}<circle cx="322" cy="62" r="17" fill="#ffb3c7" stroke="${FEK}" stroke-width="13"/></g>`,
        virag: `<g transform="translate(122 66)">${[0, 72, 144, 216, 288].map((r) => `<circle cx="0" cy="-27" r="19" fill="#fff" stroke="${FEK}" stroke-width="10" transform="rotate(${r})"/>`).join("")}<circle r="17" fill="#ffd166" stroke="${FEK}" stroke-width="10"/></g>`,
        sapka: vonal("M128 84 Q134 -34 228 -36 Q322 -34 328 84 Z", "#7a8cf0", 18) + vonal("M112 60 Q228 28 344 60 L344 98 Q228 66 112 98 Z", "#fff", 18) + `<circle cx="228" cy="-46" r="28" fill="#fff" stroke="${FEK}" stroke-width="16"/>`,
        party: vonal("M170 74 L228 -84 L286 74 Q228 56 170 74 Z", "#ffd166", 18) + `<path d="M196 30 L262 14 M212 -18 L248 -28" stroke="#ff7aa2" stroke-width="14" stroke-linecap="round"/><circle cx="228" cy="-82" r="21" fill="#ff7aa2" stroke="${FEK}" stroke-width="13"/>`,
        szakacs: vonal("M158 80 L158 14 Q104 2 120 -46 Q142 -84 184 -66 Q228 -110 272 -66 Q314 -84 336 -46 Q352 2 298 14 L298 80 Q228 60 158 80 Z", "#fff", 18) + vonal("M160 40 Q228 22 296 40", "none", 9),
        kalaz: vonal("M96 78 Q228 30 360 78 Q372 104 344 100 Q228 66 112 100 Q84 104 96 78 Z", "#c98a4b", 18) + vonal("M152 66 Q150 -30 200 -34 Q228 -18 256 -34 Q306 -30 304 66 Q228 44 152 66 Z", "#dfa363", 18) + `<path d="M156 46 Q228 24 300 46" stroke="#e8455a" stroke-width="16" fill="none"/>`,
        boszi: vonal("M80 82 Q228 26 376 82 Q386 108 356 104 Q228 68 100 104 Q70 108 80 82 Z", "#6a4fb3", 18) + vonal("M158 62 Q196 -20 208 -96 Q262 -80 300 62 Q228 42 158 62 Z", "#6a4fb3", 18) + `<path d="M170 34 Q228 14 290 34" stroke="#ffd166" stroke-width="18" fill="none"/>`,
        korona: vonal("M150 80 L136 -26 L186 22 L228 -46 L270 22 L320 -26 L306 80 Q228 60 150 80 Z", "#ffd166", 18) + `<circle cx="228" cy="34" r="13" fill="#ff5c8a"/><circle cx="184" cy="44" r="9" fill="#7ec8ff"/><circle cx="272" cy="44" r="9" fill="#7ec8ff"/>`,
        mikulas: vonal("M134 78 Q150 -44 268 -62 Q350 -50 372 30 Q330 4 300 14 Q318 44 322 78 Z", "#e8455a", 18) + vonal("M112 62 Q228 28 344 62 L344 102 Q228 68 112 102 Z", "#fff", 18) + `<circle cx="374" cy="38" r="25" fill="#fff" stroke="${FEK}" stroke-width="15"/>`,

        kerek: `<g fill="#ffffff" fill-opacity=".45" stroke="${FEK}" stroke-width="12"><circle cx="160" cy="160" r="37"/><circle cx="292" cy="160" r="37"/><path d="M197 154 Q226 138 255 154" fill="none"/></g>`,
        napszemuveg: vonal("M112 134 L340 134", "none", 14) + vonal("M114 136 L204 136 Q206 192 160 192 Q116 192 114 136 Z", "#3a3550", 12) + vonal("M250 136 L340 136 Q338 192 294 192 Q248 192 250 136 Z", "#3a3550", 12) + `<path d="M130 150 L150 150 M266 150 L286 150" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`,
        szivszem: vonal("M160 200 Q104 160 122 130 Q146 112 160 138 Q174 112 198 130 Q216 160 160 200 Z", "#ff5c8a", 12) + vonal("M292 200 Q236 160 254 130 Q278 112 292 138 Q306 112 330 130 Q348 160 292 200 Z", "#ff5c8a", 12) + vonal("M206 146 Q226 136 246 146", "none", 12),

        nyakorv: `<path d="M66 232 Q228 276 390 232" fill="none" stroke="${FEK}" stroke-width="36" stroke-linecap="round"/><path d="M66 232 Q228 276 390 232" fill="none" stroke="#e8455a" stroke-width="17" stroke-linecap="round"/><circle cx="228" cy="274" r="23" fill="#ffd166" stroke="${FEK}" stroke-width="12"/><path d="M228 276 L228 290" stroke="${FEK}" stroke-width="8" stroke-linecap="round"/>`,
        csokor: vonal("M228 252 L164 218 Q152 252 164 288 Z", "#7a8cf0", 14) + vonal("M228 252 L292 218 Q304 252 292 288 Z", "#7a8cf0", 14) + `<rect x="211" y="234" width="34" height="37" rx="10" fill="#aab6ff" stroke="${FEK}" stroke-width="12"/>`,
        sal: vonal("M270 250 L322 384 L268 398 L228 262 Z", "#7ad7a8", 16) + vonal("M58 218 Q228 266 398 218 L396 262 Q228 306 60 262 Z", "#7ad7a8", 16) + `<path d="M122 240 L120 270 M190 254 L189 284 M266 254 L268 284 M336 240 L338 270" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`,
        medal: `<path d="M84 232 Q160 300 228 306 Q296 300 372 232" fill="none" stroke="${FEK}" stroke-width="9" stroke-linecap="round"/>` + vonal("M228 352 Q176 314 192 288 Q214 272 228 298 Q242 272 264 288 Q280 314 228 352 Z", "#ff5c8a", 12)
    };

    // Kivágás a bolti kis képhez (viewBox)
    const NEZET = {
        masni: "250 0 145 125", virag: "62 6 120 120", sapka: "95 -90 266 205", party: "150 -118 156 210", szakacs: "95 -120 266 215",
        kalaz: "72 -55 312 175", boszi: "58 -115 340 235", korona: "118 -65 220 160", mikulas: "95 -85 320 205",
        kerek: "110 110 232 100", napszemuveg: "100 120 252 85", szivszem: "105 110 242 105",
        nyakorv: "40 205 376 105", csokor: "145 205 166 95", sal: "45 205 366 205", medal: "70 220 316 145"
    };

    function mancs(x, y, s, bunda, h = 84, w = 68) {
        const d = `M${x} ${y} L${x + s * (w - 22)} ${y - 2} Q${x + s * (w - 2)} ${y} ${x + s * w} ${y + h * .24} ` +
            `Q${x + s * (w - 16)} ${y + h * .33} ${x + s * (w - 4)} ${y + h * .42} Q${x + s * (w - 16)} ${y + h * .52} ${x + s * (w - 2)} ${y + h * .62} ` +
            `Q${x + s * (w + 4)} ${y + h * .95} ${x + s * (w - 34)} ${y + h} L${x - s * 6} ${y + h + 1}`;
        return `<path d="${d} Z" fill="${bunda}"/>` + vonal(d, "none", 21);
    }

    const pont = (x) => `<circle cx="${x}" cy="160" r="11.5" fill="${FEK}"/><circle cx="${x + 4}" cy="156" r="3.4" fill="#fff"/>`;
    const orr = `<path d="M211 166 Q216 158 228 160 Q242 158 245 168 Q244 180 232 183 Q218 184 212 176 Z" fill="${FEK}"/>`;
    const ARCOK = {
        nyugodt: { szem: pont(160) + pont(292), szaj: orr },
        boldog: { szem: vonal("M142 168 Q160 142 178 168 M274 168 Q292 142 310 168", "none", 11), szaj: orr + vonal("M206 194 Q217 209 228 195 Q239 209 250 194", "none", 9) },
        eszik: { szem: pont(160) + pont(292), szaj: orr + `<ellipse cx="228" cy="214" rx="28" ry="25" fill="#7b2740" stroke="${FEK}" stroke-width="11"/><path d="M210 224 Q228 208 246 224 Q240 235 228 235 Q216 235 210 224 Z" fill="#ff8fb0"/>` },
        szomoru: { szem: pont(160) + pont(292) + vonal("M134 138 L170 126 M318 138 L282 126", "none", 9) + `<path d="M166 184 Q154 206 166 215 Q178 206 166 184 Z" fill="#9fd0ff" stroke="${FEK}" stroke-width="6"/>`, szaj: orr + vonal("M212 206 Q228 192 244 206", "none", 9) },
        faradt: { szem: vonal("M143 158 L177 158 M275 158 L309 158", "none", 11) + `<path d="M150 164 Q160 176 170 164 Z M282 164 Q292 176 302 164 Z" fill="${FEK}"/>`, szaj: orr + vonal("M216 203 L240 203", "none", 9) },
        alszik: { szem: vonal("M143 156 Q160 173 177 156 M275 156 Q292 173 309 156", "none", 10), szaj: orr }
    };

    const PISZOK = [
        "M92 250 q30 -20 52 4 q10 24 -20 30 q-40 2 -32 -34 Z", "M300 380 q34 -16 50 8 q4 28 -28 28 q-36 -4 -22 -36 Z",
        "M268 100 q26 -12 40 6 q4 20 -20 20 q-30 -4 -20 -26 Z", "M120 376 q22 -14 38 4 q6 20 -18 22 q-28 -4 -20 -26 Z"
    ];

    // allapot: { arc, bunda, sapka, szem, nyak, piszok: 0..1 }
    function svg(allapot, meret) {
        const a = Object.assign({ arc: "nyugodt", bunda: "#b4d6fb", piszok: 0 }, allapot);
        const arc = ARCOK[a.arc] || ARCOK.nyugodt;
        const pir = "cicapir" + (a.azon || "");
        const foltok = Math.round(a.piszok * PISZOK.length);
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${DOBOZ}"${meret ? ` width="${meret}" height="${Math.round(meret * 620 / 560)}"` : ""}>` +
            `<defs><radialGradient id="${pir}"><stop offset="0" stop-color="#f79abf" stop-opacity=".95"/><stop offset="1" stop-color="#f7a9c8" stop-opacity="0"/></radialGradient></defs>` +
            `<g class="rc-farok">${vonal(FAROK, a.bunda)}</g>` +
            vonal(TEST, a.bunda) +
            PISZOK.slice(0, foltok).map((d) => `<path d="${d}" fill="#8a6b4f" opacity=".55"/>`).join("") +
            `<ellipse cx="116" cy="197" rx="44" ry="23" fill="url(#${pir})"/><ellipse cx="336" cy="197" rx="44" ry="23" fill="url(#${pir})"/>` +
            `<g class="rc-szem">${arc.szem}</g><g class="rc-szaj">${arc.szaj}</g>` +
            (a.nyak ? RUHAK[a.nyak] || "" : "") +
            mancs(78, 296, 1, a.bunda) + mancs(377, 296, -1, a.bunda) +
            (a.szem ? RUHAK[a.szem] || "" : "") + (a.sapka ? RUHAK[a.sapka] || "" : "") +
            `</svg>`;
    }

    // Kép a minijátékok vásznához (a cica az aktuális ruhájában)
    function kep(allapot, meret = 240) {
        return new Promise((res) => {
            const i = new Image();
            i.onload = () => res(i);
            i.onerror = () => res(null);
            i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(allapot, meret));
        });
    }

    function ruhaKep(id) {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${NEZET[id]}">${RUHAK[id]}</svg>`;
    }

    return { svg, kep, ruhaKep };
})();
