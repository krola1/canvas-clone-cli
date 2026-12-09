// 0.4.1: src/kommentartekst.js (tilsynets H1, H2, H4; Lars B1 «Spar kode i backticks»).
// Ren logikk, ingen nettverk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tilCanvasKommentar as til, fraCanvasKommentar as fra } from "../src/kommentartekst.js";

const Z = "\u200B";

test("tilCanvasKommentar: & < > escapes i én gjennomgang (& først), aldri dobbelt", () => {
  assert.equal(til("a<b>&c"), "a&lt;b&gt;&amp;c");
  assert.equal(til("&lt;"), "&amp;lt;");
  assert.equal(til("&amp;"), "&amp;amp;");
  assert.equal(til("<h1>tittel"), "&lt;h1&gt;tittel");
  assert.equal(til("a & b"), "a &amp; b");
  assert.equal(til(""), "");
  assert.equal(til("ingen spesialtegn"), "ingen spesialtegn");
});

test("tilCanvasKommentar: U+200B etter punktum foran bokstav (filnavn), ikke foran siffer", () => {
  assert.equal(til("readme.md"), `readme.${Z}md`);
  assert.equal(til("test.js"), `test.${Z}js`);
  assert.equal(til("KJHKJH.KJHKJH"), `KJHKJH.${Z}KJHKJH`);
  assert.equal(til("console.log(x)"), `console.${Z}log(x)`);
  assert.equal(til("www.vg.no"), `www.${Z}vg.${Z}no`, "bevisst: www-adresser blir ikke lenker (Lars 2026-12-09)");
  assert.equal(til("æøå.ÆØÅ"), `æøå.${Z}ÆØÅ`);
  // Ikke foran sifre (B1): tall og versjoner står urørt.
  assert.equal(til("1.5"), "1.5");
  assert.equal(til("0.4.1"), "0.4.1");
  assert.equal(til("kl.10"), "kl.10");
  // Punktum på slutten, foran mellomrom eller linjeskift: urørt.
  assert.equal(til("Bra jobba.\nLinje to. Ny setning."), "Bra jobba.\nLinje to. Ny setning.");
});

test("tilCanvasKommentar: https-URL til første mellomrom er urørt (bortsett fra escaping av &)", () => {
  assert.equal(til("https://x.no/a?b=1&c=2"), "https://x.no/a?b=1&amp;c=2");
  assert.equal(til("se https://example.com/a.b/c.html og readme.md"), `se https://example.com/a.b/c.html og readme.${Z}md`);
  assert.equal(til("HTTPS://Example.COM/x.y"), "HTTPS://Example.COM/x.y");
  assert.equal(til("http://x.no/a.b"), "http://x.no/a.b");
  // Bare http(s): ftp og «x.no» uten skjema får tegnet.
  assert.equal(til("ftp://x.no"), `ftp://x.${Z}no`);
});

test("tilCanvasKommentar: kode i backticks får aldri U+200B, men escapes (Lars B1)", () => {
  assert.equal(til("`console.log(x)`"), "`console.log(x)`");
  assert.equal(til("Bruk `npm i x@1.2.3` og `a<b && c>d`"), "Bruk `npm i x@1.2.3` og `a&lt;b &amp;&amp; c&gt;d`");
  assert.equal(til("`readme.md` og readme.md"), `\`readme.md\` og readme.${Z}md`);
  // ```-blokk over flere linjer, også med enkle backticks inni (malstrenger).
  const blokk = "Prøv:\n```js\nconst s = `${a.b}`;\nconsole.log(s.trim());\n```\nså test.js";
  assert.equal(til(blokk), `Prøv:\n\`\`\`js\nconst s = \`\${a.b}\`;\nconsole.log(s.trim());\n\`\`\`\nså test.${Z}js`);
  // En URL inne i backticks er også urørt (spennet starter først).
  assert.equal(til("`https://x.no/a.b`"), "`https://x.no/a.b`");
});

test("tilCanvasKommentar: ubalansert backtick beskytter ingenting etter seg (dokumentert)", () => {
  // Enkel backtick uten partner på samme linje: teksten etter behandles som vanlig.
  assert.equal(til("Don`t glem readme.md"), `Don\`t glem readme.${Z}md`);
  // Partneren står på neste linje: enkle spenn går ikke over linjeskift.
  assert.equal(til("a`b.c\nd.e`f"), `a\`b.${Z}c\nd.${Z}e\`f`);
  // ```-blokk uten avslutning: beskytter ikke resten av teksten.
  assert.equal(til("```\nconsole.log(x)"), `\`\`\`\nconsole.${Z}log(x)`);
  // Men et balansert enkelt spenn etter den gjelder fortsatt.
  assert.equal(til("```\n`a.b` c.d"), `\`\`\`\n\`a.b\` c.${Z}d`);
});

test("fraCanvasKommentar: én gjennomgang, bare &lt; &gt; &amp;; bare U+200B rett etter punktum fjernes", () => {
  assert.equal(fra("&amp;lt;"), "&lt;");
  assert.equal(fra("&lt;script&gt;alert(1)&lt;/script&gt;"), "<script>alert(1)</script>");
  assert.equal(fra("&quot;&#60;&nbsp;&LT;"), "&quot;&#60;&nbsp;&LT;");
  assert.equal(fra(`readme.${Z}md`), "readme.md");
  assert.equal(fra(`a${Z}b .${Z}`), `a${Z}b .`);
  assert.equal(fra("vanlig tekst"), "vanlig tekst");
});

test("rundtur: fraCanvasKommentar(tilCanvasKommentar(x)) === x for kanttilfellene", () => {
  const tabell = [
    "",
    "a<b>&c",
    "&lt;",
    "&amp;lt;",
    "<h1>tittel",
    "a & b",
    "readme.md",
    "test.js og KJHKJH.KJHKJH",
    "https://example.com/a?b=1&c=2",
    "HTTPS://X.NO/a.b",
    "www.vg.no",
    "1.5 og 0.4.1",
    "`console.log(x)` og console.log(x)",
    "```js\nconst a = `${b.c}` && d < e;\n```",
    "Don`t glem readme.md",
    "```\nuavsluttet a.b",
    "&lt;script&gt;",
    "<script>alert('x')</script>",
    "...",
    ".a.b.c.",
    "linje1.\nlinje2.x\r\n.y",
    "emoji 😀.😀 og æ.ø",
    "&&&<<<>>>",
    `${Z}foran og bak${Z}`,
  ];
  for (const x of tabell) assert.equal(fra(til(x)), x, JSON.stringify(x));
  // Kjent unntak: tekst som selv har punktum + U+200B mister U+200B.
  assert.equal(fra(til(`a.${Z}b`)), "a.b");
});

test("ytelse (H4): ~100 000 tegn med ondsinnede mønstre går lineært", () => {
  const n = 100_000;
  const inndata = [
    "`".repeat(n),
    "```" + "a.b".repeat(n / 3),
    "```".repeat(n / 3),
    "`a.b\n".repeat(n / 5),
    "https://".repeat(n / 8),
    "http".repeat(n / 4),
    ".a".repeat(n / 2),
    "&lt;".repeat(n / 4),
    "<>&".repeat(n / 3),
  ];
  const start = performance.now();
  for (const x of inndata) assert.equal(fra(til(x)), x);
  // Kjent unntak fra rundturen (punktum + U+200B i originalen): bare tiden måles.
  fra(til(`.${Z}`.repeat(n / 2)));
  // Romslig grense (xvfb/CI): lineært tar dette noen titalls millisekunder.
  const ms = performance.now() - start;
  assert.ok(ms < 5000, `${ms} ms`);
});
