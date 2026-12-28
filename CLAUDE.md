# Web lucievonkova.cz – pokyny pro Claude

Web Lucie Brozman Vonkové (fotky a básně). Jekyll na GitHub Pages.
**Vždy odpovídej česky.** Lucie není programátorka – vysvětluj jednoduše, bez technických podrobností.

## Struktura
- `_photos/foto-NN.md` – jedna fotka. Pole:
  - `image: /media/foto-NN.jpg`
  - `title: "NN"` = pořadí v galerii (dvoumístně, 01, 02 …), po přeřazení přečíslovat
  - `poradi:` číslo pořadí (1 = první)
  - `pomer:` šířka/výška obrázku (např. 0.75, 1.3333)
  - `skupina: "nazev"` – série; fotky se stejnou skupinou a po sobě jdoucím pořadím se zobrazí vedle sebe v jedné řadě
  - `umisteni: "0.02 0.52"` – místo na ploše na počítači: zleva a šířka (části celé šířky galerie). Každá fotka má vlastní řádek, vedle sebe jsou jen fotky se stejnou skupinou (přání Lucie). U skupiny se píše jen k první fotce. Bez pole se místo vybere samo; fotky se nikdy nepřekryjí. Na mobilu jdou fotky pod sebou.
  - `popis:` krátký věcný popis toho, co na fotce je (pro vyhledávače a nevidomé; na stránce není vidět)
  - `sirka:` šířka originálu v bodech = existují rychlé kopie v `media/male/`. Doplní ji sám nástroj, ručně nepsat.
  - `serie: ""` nech prázdné (jinak se objeví filtr sérií)
  - `uvodni: true` = hlavní fotka na úvodní stránce (jen jedna)
  - `published: false` = skrytá fotka
- `media/` – obrázky `foto-NN.jpg`. Nové číslo = nejvyšší existující + 1.
- `_poems/*.md` – básně. Pole: `title`, `poradi` (nižší = výš v seznamu, nejnovější mají záporná čísla), `datum`, `verse: |` (text básně, odsazený dvěma mezerami, prázdný řádek = mezera mezi slokami), případně `published: false`.
- `_data/web.yml` – úvodní stránka (báseň na úvodu, druhá fotka, kontakty, o mně).
- `index.html`, `assets/style.css`, `assets/site.js` – vzhled a galerie. Úvod, Fotografie, Básně a Kontakt jsou samostatné obrazovky: z úvodu nejde sjet dolů, jde se jen kliknutím v horní liště (přání Lucie).

## Fotky – pravidla
- Nové fotky zpracuj: otočit podle EXIF, zmenšit na delší stranu 1600 px, JPEG kvalita 88, uložit jako `media/foto-NN.jpg`. **Nikdy neořezávat.**
- Nové fotky dávej nahoru (nejnovější první, ale ne striktně).
- Podobné fotky nedávej vedle sebe ani pod sebe (mlha, stromy, bílé/látky, kroužky…). Fotky popisuj podle obsahu, ne jen číslem.
- Série (např. „Kytara 1, 2, 3“) dej vedle sebe přes pole `skupina`.
- Slabé fotky jen skrýt (`published: false`), **nikdy nemazat**.
- Originály fotek (velké .jpeg/.heic) do repozitáře nepatří.

## Básně – pravidla
- **Před zveřejněním básně se vždy zeptej.**
- Při kontrole překlepy jen **vypiš**, neopravuj. Opravuj až po slově „oprav“.
- Text jinak neměň (zalomení řádků, velká písmena a interpunkce mohou být záměr).
- Koláže podle Dobšinského mají `datum: "2026 (podle Dobšinského Slovenských obyčajů, pover a čar)"` – „čar“, ne „čár“; „podle“, ne „z“.
- Nové básně dávej nahoru (nejnižší `poradi`).

## Rychlé kopie a náhledy pro sdílení
Po přidání nebo odkrytí fotky, po nové básni a po změně názvu básně spusť `powershell -NoProfile -ExecutionPolicy Bypass -File nastroje\pripravit-obrazky.ps1`. Vytvoří jen to, co chybí (při změně názvu nebo úvodní dvojice nejdřív smaž starý obrázek v `media/sdileni/`). Bez toho web funguje dál, jen použije původní JPG a obecný náhled.
- `media/male/` – WebP kopie fotek, `media/sdileni/` – obrázky pro sdílení (`uvod.jpg` a jeden pro každou báseň)
- Adresa konkrétní fotky: `https://lucievonkova.cz/#foto-79` (číslo souboru, ne pořadí). Soubory fotek proto nepřejmenovávej.

## Po úpravách
Řekni Lucii, ať v GitHub Desktop napíše krátký popis, klikne **Commit to main** a pak **Push origin**. Web se aktualizuje za pár minut.

## Nové fotky
Lucie dává originály nových fotek do složky `nove-fotky/` v kořeni webu. Ta se na GitHub nenahrává (je v `.gitignore`). Po zpracování je tam může nechat nebo smazat sama.
