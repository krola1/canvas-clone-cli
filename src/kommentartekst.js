// Kommentartekst til og fra Canvas (0.4.1; tilsynets H1, H2, H4, R-H5). Ren
// strengbehandling, ingen avhengigheter, ingen DOM.
//
// Problemet: SpeedGrader (RCE i kommentarer) tolker `comment[text_comment]` som
// HTML, så `<h1>` i en tilbakemelding gjør resten av teksten til en overskrift, og
// Canvas gjør `ord.ord` (f.eks. `readme.md`) om til lenker.
//
// tilCanvasKommentar(rå) - teksten som sendes (bare i gradeSubmission, H1):
//   1. U+200B (nullbreddes mellomrom) rett etter et punktum som står foran en
//      bokstav, så Canvas ikke ser `readme.md` som et domenenavn. Ikke foran sifre
//      (`1.5`, `0.4.1` står urørt), ikke inne i `https?://…` (til første mellomrom,
//      så ekte lenker virker), og ikke inne i kode i backticks (`` `…` `` på én linje,
//      eller ```-blokker), så kode læreren limer inn kan kopieres tilbake uendret
//      (Lars 2026-12-09, B1). Én lineær regex der URL og backtick-spenn er egne
//      alternativer som beholdes urørt.
//   2. `&`, `<` og `>` escapes i én gjennomgang overalt (også inne i backticks og
//      URL-er), så Canvas viser dem som tegn.
//
// fraCanvasKommentar(tekst) - teksten som vises i VS Code-tråden (H2, bare for
// kommentarer som ikke er fra eleven selv, se tradModell i vscode/src/panel.mjs):
//   1. `&lt;`, `&gt;` og `&amp;` dekodes med én regex i én gjennomgang (ingen løkke,
//      så `&amp;lt;` blir `&lt;`, ikke `<`).
//   2. U+200B rett etter et punktum fjernes (bare den kombinasjonen).
//
// R-H5 (antakelse, ikke verifisert mot ekte Canvas): Canvas lagrer og returnerer
// `comment` slik den ble sendt (med entiteter og U+200B). H5-sjekklisten i
// .claude/docs/STATUS.md tester dette. Avvik justeres bare her:
//   - Canvas dekoder selv: dropp entitetsdekodingen i fraCanvasKommentar.
//   - Canvas fjerner U+200B: ingen endring nødvendig.
//   - `readme.<U+200B>md` blir fortsatt lenke: prøv U+2060 (ordskjøter) i stedet i
//     tilCanvasKommentar, ellers spør Lars om lenkefiksen skal droppes.
//   - Canvas saniterer tagger: revurder med tilsynet.
//
// Kjente følger (dokumentert i README-ene):
//   - Filnavn og `ord.ord` utenfor backticks får et usynlig tegn i Canvas; kopieres
//     de fra SpeedGrader, følger tegnet med. `www.vg.no` blir ikke lenger lenke
//     (bevisst, Lars 2026-12-09).
//   - En enkelt backtick uten partner på samme linje (f.eks. et feilskrevet
//     apostrof) beskytter ingenting; teksten etter den behandles som vanlig tekst.
//     En ```-blokk uten avslutning beskytter heller ingenting, men en enkel
//     backtick-parentes inne i den kan fortsatt gjelde.
//   - Tekst som selv inneholder punktum + U+200B mister U+200B ved visning
//     (rundturen er ellers eksakt).

const ZWSP = "\u200B";

// Alternativ 1 (gruppe 1, beholdes urørt): ```-blokk (lat, til neste ```), kode i
// enkle backticks på én linje, eller http(s)-URL til første mellomrom.
// Alternativ 2: punktum foran en bokstav.
// Lineær: hvert alternativ i gruppe 1 stopper ved første avslutning, og et mislykket
// forsøk kan bare skje fra den siste åpningen (ingen nøstede kvantorer).
const SPENN_ELLER_PUNKTUM = /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S*)|\.(?=\p{L})/giu;

const ESCAPE = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
const DEKOD = { lt: "<", gt: ">", amp: "&" };

export function tilCanvasKommentar(raa) {
  const tekst = String(raa);
  const medZwsp = tekst.replace(SPENN_ELLER_PUNKTUM, (treff, spenn) => (spenn !== undefined ? spenn : `.${ZWSP}`));
  return medZwsp.replace(/[&<>]/g, (tegn) => ESCAPE[tegn]);
}

export function fraCanvasKommentar(tekst) {
  const s = String(tekst);
  return s.replace(/&(lt|gt|amp);/g, (_, navn) => DEKOD[navn]).replace(/\.\u200B/g, ".");
}
