# 💙 Kék Cica

Egy kis kék cica a telefon kezdőképernyőjén, aki szeretetre vágyik.

## Mit tud?

- 👆 **Simogatás:** az ujjadat húzd végig a cicán. Közben dorombol, és ha eleget simogatod, boldog lesz.
- ❤️ **Szeretet**, 😴 **altatás** (eepy, simogatással ébred), 🐟 **etetés** (20 percenként; 5 óra után „éhes”), 🧶 **játék a gombolyaggal**.
- 💖 **Életcsík (3 szív):** 🐟 éhség (etetés tölti fel), ❤️ szeretet (simogatás, a nagy ❤️ gomb vagy a szívecskére koppintás tölti fel), 🧶 játék (gombolyag). Ha mindhárom tele, a cica ünnepel. Az időket a `beallitasok.js`-ben lehet állítani.
- 😴 **Alvás:** 10 óra ébrenlét után a cica magától elalszik 1 órára („eepyzek”), utána „eepy voltam”. Ha az alvás gombbal (vagy a játékban lámpaoltással) lefektetik, addig alszik, amíg fel nem keltik.
- 🎂 **Szülinap és névnap:** születésnap (06.24) és névnap (07.26) – a cica a `nev` mezőben megadott néven köszönt (most: Cuki), ünnepel, konfetti és külön cetli jár.
- 🎄 **Évente ismétlődő ünnepek:** karácsony (12-24–26) és újév (01-01) – köszöntő és külön cetli.
- 🍀 **Egyszeri üzenetek:** megadott napokra (most: 2027-01-05 – „Sok sikert a vizsgához”). Azon a napon csak ez jelenik meg, a szokásos cetli és a többi ünnepi szöveg nem. Teljes évszámmal van megadva, ezért jövőre nem ismétlődik.
- ⏰ **Emlékszik:** egy óra simogatás nélkül elszomorodik. Ha sokáig nem jössz, megmondja, hogy hiányoztál.
- 💌 **Napi cetli:** minden nap egy új titkos üzenet nyílik ki.
- 💞 **Együtt X napja:** évfordulón, hónapfordulón és minden 100. napon konfetti jár.
- 🌙 **Napszakok:** reggel köszön, este csillagok jönnek elő, éjjel a cica alszik (Zzz).
- 🎄 **Karácsonyi mód** decemberben: hóesés és mikulássapka.
- 🖼️ **Saját matricák** (⚙️ Beállítások, ugyanitt a hang ki/be): fotóból vagy kimásolt Apple-matricából. Ha a kép háttere egyszínű, azt is kivágja.
- 🎮 **Cicagondozó játék** (a fenti 🎮 gomb nyitja, a főoldal közben változatlan):
  - 4 szükséglet (🍗 jóllakottság, 🧼 tisztaság, 🎈 jókedv, ⚡ energia), ezek bezárt appnál is fogynak. A cica nem betegszik meg és nem hal meg.
  - 5 szoba: nappali, konyha (húzós etetés; a hal, a tej és az eper mindig ingyen van, a bolti ételek többet töltenek), fürdő (szappan, zuhany), játékok, háló (alvás).
  - 4 minijáték: Haleső, Felhőugró, Memória, Kapd el! Ezekkel érmét és tapasztalatot lehet gyűjteni.
  - Bolt és öltözködés: kaják, sapkák, szemüvegek, nyakba valók, bundaszínek, tapéták. Szintlépéssel újak nyílnak meg.
  - Napi ajándék és naponta 3 feladat.
  - Az itteni etetés, játék és simogatás a főoldali szíveket is tölti.
- 🗺️ **Utazásaink:** térképen és kártyákon, sorban a közös helyek. A „Végigjárjuk” gombbal a két cica végigmegy az úton.
  - Az alap lista a `beallitasok.js` `utazasok` részében van. Az appban ➕ gombbal adható hozzá új hely, ✏️ gombbal dátum, jegyzet és bármilyen emoji.
  - Az appban felvett adatok csak azon a telefonon tárolódnak.
- 📴 Internet nélkül is működik.

## Képek

- Az eredeti 11 kép 6x nagyobb felbontású lett, éles körvonallal és átlátszó háttérrel (`forras/kep_elesito.py`).
- 9 új kép készült ugyanebben a stílusban (`forras/uj_cicak_rajzolo.py`): halat eszik, gombolyaggal játszik, párnán alszik, reggel integet, cetlit hoz, partizik, ajándékot ad (decemberben), könnyes, puszit küld.
- A cicagondozó szobái Blenderrel renderelt 3D-s képek, nappali és éjszakai fényben, decemberben karácsonyfával (`forras/szoba_renderelo.py`).

Az utazások térképe a [Natural Earth](https://www.naturalearthdata.com/) közkincs adataiból készült (`forras/terkep_keszito.py`).

## Testreszabás

Mindent a **`beallitasok.js`** fájlban találsz:

- `kezdoDatum`: mióta vagytok együtt, pl. `"2024-02-14"`. Az appban is beállítható (⚙️).
- `becenevek`: Cuki, Hehi, Szívem – a cica ezekkel szólítja meg.
- `cetlik`: a napi reggeli üzenetek listája. Írd át őket a saját szavaidra!
- `nev`, `szuletesnap`, `nevnap`: a szülinapi és névnapi köszöntés neve és napja (`"HH-NN"`, évente ismétlődik).
- `igenyekOraban`: hány óra után ürül ki az éhség, szeretet és játék szív. `alvas`: hány óra ébrenlét után alszik el a cica (`ebrenOra`), és meddig (`alvasOra`).
- `jatek`: a cicagondozó csíkjainak fogyása óránként (%), az alvás töltése és a kezdő érme. Az árak és a kínálat a `jatek.js` elején vannak.
- `egyszeri`: egyszeri üzenetek konkrét napokra (`datum: "ÉÉÉÉ-HH-NN"`, `szoveg`, `cetli`). A `{nev}` helyére véletlenszerűen egy becenév kerül.

## Telepítés iPhone-ra

1. Nyisd meg az oldalt Safariban (pl. GitHub Pages linkről).
2. Megosztás → **Főképernyőhöz adás**.

## Teszteléshez

Az URL végére írva kipróbálhatod a különböző módokat:

- `?napszak=reggel` (vagy `nappal`, `este`, `ejjel`)
- `?karacsony=1`
- `?evfordulo=1`
- `?jatek=1` (egyből a cicagondozót nyitja)
- `?ma=2026-11-27` (egy adott nap ünnepeinek és üzeneteinek kipróbálása, pl. `?ma=2027-06-24` a szülinaphoz)

Ha új verziót töltesz fel, a `sw.js` fájlban emeld meg a `VERZIO` számot, hogy a telefon biztosan frissüljön.
