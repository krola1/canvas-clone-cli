# DECISIONS.md

Arkitektur- og designbeslutninger for `canvas-clone-cli`, rekonstruert fra
byggesamtalen (22.10.2026) og git-historikken. Beslutninger merket
"(rekonstruert – bekreft)" er min tolkning av hva som ble valgt, uten at
begrunnelsen faktisk ble diskutert eksplisitt — bekreft eller korriger dem.

Nye oppføringer legges nederst, ikke kronologisk omrokkert.

---

## 2026-10-22 — Node.js (ESM) uten build-steg, i stedet for det opprinnelige shell-scriptet

**Beslutning:** Verktøyet var opprinnelig et fish/bash-script
(`scripts/canvas-clone.sh`) og ble skrevet om til Node.js (`"type": "module"`,
ingen transpilering/bundling).

**Begrunnelse:** Du ba om et verktøy som er "interaktivt" og "funker
uavhengig av OS". Node dekker begge uten noe kompileringssteg.

**Forkastede alternativer:** Ingen eksplisitt vurdert i samtalen — selve
valget av Node fremfor f.eks. Python eller Go ble aldri diskutert, bare
kravene det skulle dekke. **(rekonstruert – bekreft)**

---

## 2026-10-22 — `@inquirer/prompts` + `ora` som eneste avhengigheter

**Beslutning:** Interaktiv navigasjon bygges på `@inquirer/prompts`
(select/search/checkbox/input/password/confirm), fremdriftsindikatorer med
`ora`.

**Begrunnelse:** Minimalt avhengighetssett for et "lite" CLI-verktøy — ingen
egen UI-fremework er nødvendig for menynavigasjon. **(rekonstruert – bekreft:
selve valget av disse to pakkene fremfor alternativer ble ikke diskutert
eksplisitt i samtalen.)**

---

## 2026-10-22 — `git clone` med `gh` som fallback for private repo

**Erstattet 2026-10-29** av «`gh`-reserveløsningen fjernet fra kloning» og
«Kloning uten lærerens påloggingsdata (T18)» nederst i filen. Står her for
historikkens skyld.

**Beslutning:** Kloning prøver vanlig `git clone` først, og faller tilbake
til `gh repo clone` bare hvis den feiler (`src/github.js`).

**Begrunnelse:** Offentlige repo (det vanlige tilfellet) krever da ingen
ekstra avhengighet i det hele tatt. `gh` dekker autentisering mot private
repo, som ren `git clone` ikke kan uten egen SSH/token-oppsett.

**Forkastede alternativer:** Ren `gh`-løsning for alt (krever `gh` installert
og autentisert for alle, også offentlige repo — unødvendig friksjon). Ren
`git`-løsning for alt (ville aldri fungert for private elev-repo).

---

## 2026-10-22 — Config som ren JSON-fil i XDG-sti, med 0600-rettigheter

**Beslutning:** Canvas-URL og -token lagres i klartekst-JSON
(`~/.config/canvas-clone/config.json` på Linux, tilsvarende XDG/macOS/Windows-
stier), men filen skrives med `chmod 600`.

**Begrunnelse:** Filrettighetene (600) var et bevisst sikkerhetsvalg for å
beskytte API-tokenet på disk.

**Forkastede alternativer:** OS-keychain (macOS Keychain, Secret Service,
Windows Credential Manager via f.eks. `keytar`) ble aldri tatt opp som
alternativ i samtalen — det var ikke en reell avveining, bare et valg som
ikke ble stilt spørsmål ved. **(rekonstruert – bekreft om dette er greit for
et token med denne følsomheten, eller om keychain bør vurderes senere.)**

---

## 2026-10-22 — Kategorisering via regex-gjetting på oppgavenavn

**Beslutning:** Fagretning/modul utledes fra oppgavenavnet med regex
(`src/categories.js`), ikke fra ekte Canvas-metadata.

**Begrunnelse:** Bekreftet mot faktiske data i kurs 557 at Canvas sine
"assignment groups" bare heter "Assignments"/"Imported Assignments" — det
finnes ingen reell fagkategori å hente. Regex-gjetting var derfor eneste
mulighet, ikke ett av flere alternativer. Dekning observert: 255/290 (88 %)
automatisk kategorisert i kurs 557; resten havner synlig i en egen
"(Ukategorisert)"-kategori i stedet for å bli skjult.

**Forkastede alternativer:** Ingen — ekte metadata finnes ikke å velge i
stedet.

---

## 2026-10-22 — Venstre-pil reservert til tekstmarkør i oppgavesøket

**Beslutning:** `←` går ett steg tilbake i alle vanlige list-menyer
(select/checkbox), men i oppgavesøket (en `search`-prompt med fritekstfelt)
er venstre-pil IKKE koblet til tilbake — der brukes i stedet et eksplisitt
«← Tilbake»-listevalg.

**Begrunnelse:** Du spurte selv hvorfor det ikke bare var piltast venstre der
også. Svaret: i søkefeltet må venstre-pil fortsatt kunne flytte tekstmarkøren
når man retter søketeksten — å kapre tasten til navigasjon ville ødelagt
vanlig tekstredigering.

**Forkastede alternativer:** Konsekvent venstre-pil-navigasjon overalt,
inkludert søkefeltet (forkastet fordi det ødelegger tekstredigering).

---

## 2026-10-22 — Esc avbryter hele programmet, via delt `AbortController`

**Beslutning:** Et globalt `AbortController` sendes inn i alle prompts; Esc
trigger `.abort()`, fanges som `AbortPromptError`/`ExitPromptError` i
toppnivå-catchen og skriver en ren "Avbrutt."-melding i stedet for en stack
trace.

**Begrunnelse:** Eksplisitt bedt om av deg — mulighet til å avbryte hele
programmet når som helst, uansett hvor dypt i menyhierarkiet man er.

**Forkastede alternativer:** Ingen diskutert — dette var et rent tillegg, ikke
en erstatning for noe annet.

---

## 2026-10-22 — Bulk-kloning begrenset til ett kurs om gangen

**Beslutning:** All bulk-kloning (fagretning, modul, eller "hele kurset")
skjer innenfor ett valgt kurs — det finnes ingen cross-course bulk-modus.

**Begrunnelse:** Du bekreftet eksplisitt at "ett kurs om gangen" er riktig
scope da det ble tatt opp. Dette er en bevisst avgrensning du satte, ikke en
teknisk begrensning i koden.

**Forkastede alternativer:** Cross-course bulk-kloning (f.eks. "klon alle
oppgaver som trenger retting, på tvers av alle kursene mine") — vurdert og
avvist for nå. Se `ROADMAP.md` for om dette er droppet for godt eller bare
utsatt.

---

## 2026-10-22 — `displayName` default = `"github"`

**Beslutning:** Standardvalget for hvilket navn som vises for en innlevering
er GitHub-brukernavnet (utledet fra repo-lenken), ikke Canvas-navnet.
Konfigurerbart til `"canvas"` i `config.json`.

**Begrunnelse:** Direkte bedt om av deg: «jeg ønsker at man skal kunne velge
selv om man skal vise canvas navn eller gh navn i applikasjonen, i
settings.json skal det kun være gh navn by default.»

**Forkastede alternativer:** Canvas-navn som default (avvist eksplisitt).

---

## 2026-10-22 — `joeMode`: norsk/engelsk UI-tekst

**Beslutning:** All brukervendt tekst finnes i to varianter (norsk/engelsk) i
`src/strings.js`, styrt av config-feltet `joeMode` (eller `--joe-mode`-flagget
per kjøring).

**Begrunnelse:** Du har engelskspråklige medarbeidere som også skal kunne
bruke verktøyet. Viktig prosjekt-spesifikk regel fra samtalen: README skal
**ikke** forklare hva `joeMode` faktisk gjør — bare nevne kort at innstillingen
finnes. Ikke utdyp dette uten eksplisitt godkjenning fra deg, heller ikke i
fremtidig dokumentasjon.

**Forkastede alternativer:** Ingen diskutert — fullstendig i18n-rammeverk ble
ikke vurdert, siden to hardkodede varianter var tilstrekkelig for behovet.

---

## 2026-10-22 — Snarvei-generator (`--generate`)

**Beslutning:** Et eget listevalg nederst i kursvelgeren (eller `--generate`-
flagget) lar deg navigere som vanlig, men i stedet for å klone skriver
verktøyet bare ut den tilsvarende `canvas-clone --course ... `-kommandoen.
Skrives også ut automatisk etter enhver vellykket kloning.

**Begrunnelse:** Bedt om av deg for å slippe å huske Canvas-IDer ved
gjentatt bruk.

**Forkastede alternativer:** En egen "forside"/eget hovedmeny-valg for dette
ble bygget først, men du ville heller ha det som et vanlig listevalg nederst
i kurslisten — iterert til dagens løsning.

---

## 2026-10-22 — TTL-basert caching av kurs-/oppgaveliste (default 15 min)

**Beslutning:** Kurs- og oppgavelisten caches i `cache.json` med en
konfigurerbar TTL (default 15 minutter), nøkkelsatt på `canvasUrl`.

**Begrunnelse:** Bedt om av deg for å unngå treg oppstart ved gjentatt bruk.
15 minutter ble valgt som default fordi "klar til retting"-tallet i
oversikten kan bli noe gammelt uten at det er alvorlig — ferske
innleveringsdata hentes uansett alltid rett før selve kloningen, så cachen
påvirker bare oversiktsvisningen, aldri hva som faktisk klones.

**Forkastede alternativer:** Ingen cache (for treg ved gjentatt bruk). Ingen
TTL/manuell invalidering kun (mindre fleksibelt enn `--refresh`-flagget som
endte opp som supplement).

---

## 2026-10-22 — Samtidighetsbegrensning ved Canvas-kall

**Beslutning:** Henting av oppgaver/innleveringer kjøres med maks 6 samtidige
kall (`mapWithConcurrency`), ikke sekvensielt og ikke helt parallelt.

**Begrunnelse:** Sekvensiell henting var for treg (du observerte ~37
sekunder); helt parallelt risikerer Canvas sin rate-limiting ved mange kurs.
6 samtidige ble valgt som et praktisk mellomnivå.

**Forkastede alternativer:** Helt sekvensiell (for treg, forkastet).
Ubegrenset parallellitet (risiko for rate-limiting — faktisk den konkrete
bugen som ble fikset i commit `9d9e127`, se egen oppføring under).

---

## 2026-10-22 — `--temp`-flagg: design besluttet, IKKE bygget

**Beslutning (design, ikke implementert):** Hvis/når et `--temp`-flagg
(midlertidig klon som ryddes opp automatisk) bygges, skal det vente på Enter
i terminalen før opprydding — ikke `code --wait` eller en tilsvarende
Zed-mekanisme, siden støtte for "vent til lukket" i Zed ikke kunne bekreftes
på tidspunktet.

**Status:** Verifisert direkte i kodebasen (2026-10-23): ingen referanse til
`--temp` i `bin/canvas-clone.js`, `src/`, eller README. Flagget finnes altså
ikke i koden selv om designet for det ble diskutert og valgt. Se
`STATUS.md` (kjente mangler) og `ROADMAP.md` (åpent spørsmål: skal det
fortsatt bygges?).

**Forkastede alternativer:** `code --wait`/Zed sin tilsvarende "vent til
lukket"-mekanisme — forkastet fordi støtten i Zed ikke kunne bekreftes.

---

## 2026-10-23 — Kodegjennomgang-fikser: config-overskriving, bulk-feilisolasjon, samlet concurrency-grense

**Beslutning (commit `9d9e127`):**
1. `--setup` overskriver ikke lenger egendefinerte innstillinger
   (`cacheTtlMinutes`, `displayName`, `bulkCloneFilter`) i `config.json` stille.
2. Én filsystemfeil for én innlevering under bulk-kloning stopper ikke lenger
   hele kjøringen — resten behandles fortsatt, og `uten_lenke.txt` skrives
   som normalt.
3. Henting av oppgaver per kurs bruker nå samme samtidighetsgrense
   (`mapWithConcurrency`, flyttet til eget `src/concurrency.js`) som
   `bulkFetch` allerede brukte.

**Begrunnelse:** Fra kodegjennomgang (hentet fra commit-meldingen, ikke
diskutert med deg i samtalen): (1) README lovet allerede at disse
innstillingene ikke krever ny `--setup`, så den gamle oppførselen var en reell
bug mot egen dokumentasjon. (2) Én feilet innlevering skal ikke ta ned en
bulk-jobb på titalls/hundrevis av andre. (3) Unngå Canvas sin rate-limiting
ved mange kurs.

**Forkastede alternativer:** Ingen nevnt — dette var rene bugfikser, ikke
design-avveininger med flere reelle alternativer.

---

## 2026-10-25 — Cross-course bulk-kloning: `grading/<kurs>/<assignment_id>/<bruker>/`, aktivert eksplisitt

**Beslutning:** Cross-course bulk-kloning (tidligere avvist, se "Bulk-kloning
begrenset til ett kurs om gangen" over — nå reversert på direkte bestilling)
bygges som et eget `--all-courses`-flagg + et eget menyvalg («🌐 Bulk-klon på
tvers av flere kurs»). Når dette faktisk er brukt, skifter mappestrukturen
til `grading/<kurs>/<assignment_id>/<bruker>/` (kursnavnet sanert for
filsystem-ugyldige tegn). **Enkeltkurs-kloning er uendret**: velges ett kurs
på vanlig måte (`--course` eller kursvelgeren), brukes fortsatt den
opprinnelige `grading/<assignment_id>/<bruker>/`-strukturen, uansett hvor
mange eller få oppgaver det gjelder.

**Begrunnelse:** Bekreftet eksplisitt: oppgave-IDer er bare unike *innenfor*
ett kurs, ikke på tvers av kurs — to ulike kurs kan ha oppgaver med samme
`assignment_id`. Uten kurset i stien ville kloning fra to kurs med
kolliderende ID-er skrevet over/blandet sammen i samme mappe. Dette ble også
verifisert med en ende-til-ende røyktest (fake Canvas-server, to kurs med
bevisst samme `assignment_id`) under implementasjonen — bekreftet at
innleveringer rutes riktig og havner i separate `grading/<kurs>/...`-mapper.

**Skjønnsmessig valg (ikke eksplisitt bekreftet med deg):** Når en spesifikk
enkelt-oppgave plukkes *via* cross-course-navigasjonen (søk i den
sammenslåtte oppgavelisten, ikke bulk-valget), beholder den likevel
`grading/<kurs>/...`-strukturen for resten av den økten, selv om akkurat den
oppgaven i seg selv bare hører til ett kurs og teknisk sett kunne brukt den
vanlige strukturen. Valgt for forutsigbarhet (strukturen avhenger av
inngangspunktet du valgte, ikke av hvor mange kurs resultatet endte opp i),
men det er en tolkning, ikke noe du har bekreftet eksplisitt — se åpent
spørsmål i `ROADMAP.md`. Snarvei-generatoren (`--generate`) faller derimot
tilbake til `--course <ekte-kurs-id> --assignment <id>` for akkurat dette
tilfellet, siden `--assignment` krever `--course` og ikke kan kombineres med
`--all-courses` — det er den eneste gyldige, og også mest presise, snarveien
for én spesifikk oppgave.

**Forkastede alternativer:** En flat `grading/<assignment_id>/...`-struktur
uendret også for cross-course (forkastet — risiko for ID-kollisjon på tvers
av kurs er nettopp grunnen til at dette var avvist fra starten). Et eget
toppnivå-prefiks som "cross/" i stedet for kursnavnet (ikke vurdert — kursnavn
er mer informativt når du skal orientere deg i mappestrukturen etterpå).

---

## 2026-10-25 — Karaktersetting: interaktiv enkelt-student i v0, ikke bulk/CSV/kommentar-only; quiz-oppgaver avvist eksplisitt; form-urlencoded request-format

**Beslutning:** Et nytt menyvalg («🎓 Sett karakter/tilbakemelding») i
"hva vil du klone?"-steget (etter at innleveringer er hentet for én enkelt
oppgave) lar deg velge én student, se nåværende karakter, skrive inn ny
karakter + valgfri tilbakemeldingstekst, og eksplisitt bekrefte (`confirm`)
før `gradeSubmission` (`src/canvas.js`) kaller
`PUT /api/v1/courses/:course_id/assignments/:assignment_id/submissions/:user_id`.
Ingen rubric-vurdering, ingen filvedlegg på kommentaren, ingen bulk/CSV-import
i denne runden — én student om gangen, kun fritekst-karakter og -kommentar.
Ingen nytt CLI-flagg; kun interaktivt.

**Quiz-sjekk:** Før karaktersettingsvalget vises, sjekkes
`assignment.submissionTypes` (nytt felt, hentet fra Canvas sitt eksisterende
`submission_types` på assignment-objektet — ingen nye API-kall). Inneholder
den `"online_quiz"`, tilbys karaktersetting ikke i det hele tatt for den
oppgaven — i stedet vises en kort melding om at quiz-oppgaver må rettes
direkte i Canvas.

**Request-format for PUT-kallet (viktig, delvis uverifisert):** Canvas sin
offisielle dokumentasjon for `submissions`-endepunktet
(`canvas.instructure.com/doc/api/submissions.html`) beskriver nøstede
Rails-stil parametre (`submission[posted_grade]`, `comment[text_comment]`),
ikke en flat JSON-body. `gradeSubmission` sender derfor disse som
`application/x-www-form-urlencoded`-kodede feltnavn i request-bodyen, ikke
`application/json`. **Dette er IKKE testet mot en ekte Canvas-instans** —
kun verifisert mot dokumentasjonen og dekket av mock-baserte `node:test`-
tester (`tests/canvas.test.js`) som sjekker at riktige feltnavn/verdier
havner i body og at HTTP-metode/headere er riktige. Test mot en ekte
Canvas-instans før dette stoles blindt på i produksjon, spesielt for skoler
med eldre/avvikende Canvas-versjoner.

**Begrunnelse:** Bestilt av deg: sette karakter/tilbakemelding direkte fra
verktøyet i stedet for å måtte inn i Canvas sitt nettgrensesnitt for det
siste steget. Enkelt-student (ikke bulk) ble valgt som minste levedyktige
versjon — bulk-karaktersetting er en betydelig større og mer risikofylt
funksjon (feilsjanse multipliseres med antall studenter) og ble bevisst
utsatt. Quiz-avvisning fordi Canvas sin quiz-rettelogikk (spørsmål-for-
spørsmål, automatisk score fra quiz-motoren) ikke har noen meningsfull
representasjon i dette verktøyets enkle "karakter + fritekst-kommentar"-
modell.

**Forkastede alternativer:** JSON-body med `Content-Type: application/json`
for PUT-kallet (ikke det dokumentasjonen beskriver — forkastet uten faktisk
verifisering mot en ekte instans, se advarsel over). Bulk-karaktersetting
(CSV-import e.l.) i samme runde — utsatt, ikke avvist for godt. Rubric-basert
vurdering — utsatt, krever egen UI for rubric-kriterier som ikke fantes i
denne runden.

---

## 2026-10-25 — Ikke-interaktiv karaktersetting: `--github`/`--confirm`-flagg, fortsatt enkelt-student, `--generate` bevisst ikke utvidet

**Beslutning:** Den interaktive karaktersettingen over fikk et CLI-flagg-
motstykke: `--github <brukernavn>` identifiserer studenten (via GitHub-
brukernavn, slik læreren allerede navigerer i resten av verktøyet — Canvas
sin numeriske user-ID vises aldri i denne flyten), `--grade <verdi>` og
`--comment <tekst>` er selve innholdet (minst én av dem må oppgis, samme
regel som `gradeNothingToSend` i den interaktive flyten). `--confirm` er et
eget boolsk flagg: uten det skrives nøyaktig den samme oppsummeringen som i
den interaktive flyten ut, ingenting sendes til Canvas, og prosessen avsluttes
med exit 0 — en ren dry-run. Med `--confirm` sendes det faktisk.

**Begrunnelse for `--confirm` som eget, påkrevd flagg:** Bevisst strengere enn
resten av verktøyets flagg, som alle kjører direkte uten bekreftelse.
Karaktersetting er verktøyets eneste irreversible, skrivende handling mot
ekte elevdata — det skal ikke kunne skje ved et uhell fra en kopiert eller
scriptet kommando (f.eks. en `--grade`-kommando limt inn fra chat-historikk
uten at avsenderen tenkte over at den ville kjøre med en gang).

**`--github` fremfor Canvas user-ID:** Læreren kjenner GitHub-brukernavnet
fra resten av arbeidsflyten (mappenavn, `displayName`-default), ikke
Canvas sin interne numeriske ID — å kreve sistnevnte ville vært en unødvendig
ekstra oppslagsjobb og et fremmedelement i resten av verktøyets
brukeropplevelse.

**Bulk-karaktersetting via flagg er eksplisitt utenfor scope:** Samme
begrunnelse som for den interaktive flyten (se oppføringen over) — en
flagg-basert bulk/CSV-variant ville multiplisert feilsjansen med antall
studenter, og er en betydelig større funksjon enn det som ble bedt om her.

**`--generate` er bevisst ikke utvidet til å dekke dette:** Snarvei-
generatoren bygger kommandoer for *navigasjon* (kurs/kategori/oppgave), ikke
for skrivende handlinger — å la den generere en `--github ... --confirm`-
kommando ville gjort det for lett å ved et uhell dele eller gjenbruke en
ferdig karaktersettings-kommando uten å tenke gjennom innholdet på nytt hver
gang, noe som undergraver hele poenget med å kreve eksplisitt `--confirm`.

**Forkastede alternativer:** Canvas user-ID som identifikator i stedet for
GitHub-brukernavn (forkastet, se begrunnelse over). Et enkelt
`--yes`/`--force`-navn for bekreftelsesflagget — `--confirm` ble valgt for å
være eksplisitt om *hva* som bekreftes, i tråd med den interaktive flytens
`confirm()`-prompt. Å la `--generate` dekke karaktersetting — forkastet, se
begrunnelse over.

---

## 2026-10-27 — Øktmappe per kjøring under `~/canvas-clone/grading/`, og sletting alltid

**Beslutning:** Repoer klones til `~/canvas-clone/grading/<YYYYMMDD-HHMMSS>-<pid>/`
(`homedir()`, samme struktur på Linux, macOS og Windows), med
`<assignment_id>/<eier>_<repo>/` under (eller `<kurs>/<assignment_id>/...` ved
bulk på tvers av kurs) og `uten_lenke.txt` per oppgavemappe. Øktmappen slettes
alltid: Enter, Ctrl-C/SIGTERM/SIGHUP (exit 130), Esc, EOF på stdin, feil, og
`process.on("exit")`. Prosesser som dør uten å rydde (SIGKILL, krasj) ryddes ved
neste kjøring av en hvilken som helst kommando: øktmappen lages først, så slettes
øktmapper (ekte mapper med navn `<YYYYMMDD-HHMMSS>-<pid>`) der PID-en er død.
Annet under roten røres ikke, men gir en advarsel, og levende økter fra andre
kjøringer meldes (endret 2026-10-29 etter Lars' småfiks-runde; tidligere ble alt
annet slettet). Er roten eller `~/canvas-clone` en symlenke, ryddes ingenting ved
oppstart, bare en advarsel — vi nekter ikke å kjøre, fordi en symlenket mappe på en
annen disk er en legitim oppsett, og egen øktmappe slettes uansett via `safeRemove`. `~/canvas-clone/.gitignore`
(`*`) lages hvis den mangler. All sletting går gjennom `safeRemove()` i
`src/storage.js`, som krever at stien ligger strengt inni roten og verifiserer at
den er borte. Gamle `./grading/` i cwd gir bare en advarsel og røres aldri.
`--temp` godtas, men gjør ingenting annet enn å skrive en utfaset-melding.

**Erstatter:** `--temp`-beslutningene (2026-10-22 og bygget 2026-10-25) og
`./grading/`-strukturen i cwd (også i cross-course-oppføringen 2026-10-25).

**Begrunnelse:** Tilsynets vurdering (T3, T-N2, T-N3; `~/dotfiles/tilsynet/org/risikovurderinger.md`)
og Lars' bestilling 2026-10-27: verktøyet skal deles med andre lærere uten å etterlate
elevdata. `./grading` i cwd kunne havne i et annet git-repo og ble aldri slettet uten
`--temp`. Én øktmappe per kjøring med PID i navnet gjør at to samtidige kjøringer aldri
sletter hverandres data (kritikers B2), uten låsfil eller journal (en journal med stier
ville selv vært et spor, R-N3).

**Forkastede alternativer:** `--behold` for å beholde repoene (fjernet av Lars etter
tilsynet, ga lagring uten tidsgrense); egen slettekommando (ikke ønsket); felles
grading-mappe med sporing i minnet av hva som ble klonet (B2: samtidige kjøringer);
automatisk rydding av gamle `./grading` (kan være noe helt annet enn canvas-clone sin
mappe); låsfil/journal.

---

## 2026-10-27 — Mappenavn per innlevering: `<eier>_<repo>` med `-2`, `-3` ved kollisjon

**Beslutning:** Hver innlevering får sin egen mappe, `<eier>_<repo>` i små bokstaver,
med suffiks `-2`, `-3` … ved kollisjon innen samme oppgavemappe i økta
(`repoFolderName` i `src/storage.js`). Lista over repoer som kan åpnes peker alltid
på den mappen innleveringen faktisk ble klonet til.

**Begrunnelse:** Mappen het tidligere bare GitHub-eieren, så to elever med samme eier
(f.eks. samme repo levert av to, eller `Ola`/`ola`) delte mappe, og koden kunne vises
under feil elevs navn (kritikers B1). `_` kan ikke forekomme i GitHub-eiernavn, så
skillet er entydig (`a-b`+`c` ≠ `a`+`b-c`). Små bokstaver fordi macOS/Windows har
case-insensitive filsystemer.

**Forkastede alternativer:** Canvas `user_id` i mappenavnet (ny personidentifikator
på disk); løpenummer alene (ugjenkjennelig for læreren).

---

## 2026-10-27 — Karaktersetting: aldri første treff ved samme GitHub-eier, Canvas-navn i bekreftelsen

**Beslutning:** `--github` finner alle innleveringer med samme eier (case-insensitivt,
`findByGithub`). Ved flere treff: uten interaktiv terminal avbrytes det med exit 1
uansett `--confirm`; i terminal uten `--confirm` vises kandidatene (Canvas-navn) og
ingenting sendes; med `--confirm` velger læreren fra en liste med Canvas-navn, status
og nåværende karakter (aldri innleveringstekst). Bekreftelsen viser alltid
«Canvas-navn (GitHub: x)», både i flagg-flyten og i den interaktive flyten. I
interaktive lister står et skillende navn i parentes bare når to elever har samme
visningsnavn (`labelWithDuplicates`).

**Begrunnelse:** Tilsynets T1/T1a (blokkerende før deling): `--github` tok tidligere
første treff, og bekreftelsen viste GitHub-navnet, så karakter kunne havne på feil elev
uten at læreren så det. Parentes bare ved duplikat etter Lars' ønske, for å holde
listene korte.

**Forkastede alternativer:** Alltid vise Canvas-navn i parentes (Lars: bare ved
duplikat); velge første treff med en advarsel.

---

## 2026-10-27 — Bare `https://`, og `Link`-paginering bare på samme vert

**Beslutning:** Oppsettet krever `https://`; en eksisterende config med `http://`
avvises med beskjed om å kjøre `--setup`. `apiGetAll` følger `next` i `Link`-headeren
bare når den har samme origin som Canvas-URL-en; ellers avbrytes det med en feil som
bare viser vertsnavnet. Oppsettet anbefaler token med utløpsdato.

**Begrunnelse:** Tilsynets T4: tokenet sendes i hvert kall og skal aldri gå i klartekst
eller til en annen vert.

---

## 2026-10-27 — Windows: editorkommandoen skrives ut i stedet for å starte editoren

**Beslutning:** På win32 startes ingen editorprosess; verktøyet skriver ut
`code "<sti>"` (eller valgt editor) per repo (`planOpen` i `src/editor.js`). På POSIX
`spawnSync(editor, [dest])` uten shell, som før. Ingenting er forhåndsvalgt i lista
over repoer som skal åpnes, og det vises en advarsel om upålitelig kode.

**Begrunnelse:** `code`/`zed` er `.cmd`-filer på Windows og kan ikke startes uten
`shell: true`, som gir kommando-injeksjon via kursnavn/stier (tilsynets T-N4/R-N4).
Lars valgte utskrift (kritikers F4). Ikke forhåndsvalgt: tilsynets T5 (ukjent elevkode
åpnes ikke automatisk).

**Forkastede alternativer:** `shell: true` eller `cmd /c` med validerte argumenter
(mer kode og fortsatt risiko); regex på editornavnet (beskytter ikke uten shell og
ville stoppet full sti).

---

## 2026-10-29 — Kloning uten lærerens påloggingsdata (T18), felles for CLI og VS Code-utvidelse

**Beslutning:** All kloning (`src/github.js`) kjører `git` med et sanert miljø og
faste `-c`-flagg, slik at lærerens GitHub-pålogging aldri brukes:

- Fjernet fra miljøet: `GIT_ASKPASS`, `SSH_ASKPASS*`, `VSCODE_GIT_*`, `GIT_DIR`,
  `GIT_WORK_TREE`, `GIT_INDEX_FILE`, `GIT_CONFIG_PARAMETERS`,
  `GIT_CONFIG_COUNT`/`GIT_CONFIG_KEY_*`/`GIT_CONFIG_VALUE_*` (navnene sammenlignes
  uten hensyn til store/små bokstaver, for Windows). Satt: `GIT_TERMINAL_PROMPT=0`
  og `GIT_ASKPASS=` (tom), og `LANGUAGE=C` + `LC_MESSAGES=C` (Lars 2026-10-29) slik
  at git-meldingene er engelske og «uten tilgang» gjenkjennes uansett lærerens
  språk; `LANGUAGE` går foran et arvet `LC_ALL` for meldinger, og `LC_ALL` røres
  ikke.
- Argumenter:
  `git -c credential.helper= -c core.askPass= -c http.extraHeader= -c http.<url>.extraHeader= -c url.<url>.insteadOf=<url> -c protocol.allow=never -c protocol.https.allow=always clone --quiet -- <url> <dest>`,
  der `<url>` er `https://github.com/<eier>/<repo>.git`.
- `cloneRepo` (synkron, CLI-et, samme Ctrl-C-oppførsel som før) og
  `cloneRepoAsync` (`spawn` uten shell, `AbortSignal`, for utvidelsen) deler URL,
  argumenter, miljø og tolkning av resultatet. Bare selve kjøringen er forskjellig.

**Begrunnelse:** Tilsynets T18 og D0 k (`.claude/docs/D0-vscode-verifisering.md`):
`GIT_TERMINAL_PROMPT=0` stopper ikke askpass, og VS Code kan lekke `GIT_ASKPASS`/
`VSCODE_GIT_*` inn i miljøet. Elevrepoene er offentlige, så pålogging trengs ikke.
Lars godkjente 2026-10-29 at CLI-et får samme isolasjon som utvidelsen.

De to argumentene med `<url>` kom til i D1, etter forsøk med git 2.56 mot en
lokal HTTP-server:
- `-c http.extraHeader=` tømmer bare den generelle lista. En URL-spesifikk
  `http.<url>.extraHeader` i lærerens config har høyere presedens og ble sendt
  likevel, og da overlevde også den generelle. `http.<klone-url>.extraHeader=` er
  den mest spesifikke nøkkelen som kan matche, og tømmer alt.
- `url."https://<token>@github.com/".insteadOf "https://github.com/"` skriver
  URL-en om til https med innebygd token, som `protocol.https.allow=always`
  slipper gjennom. `url.<klone-url>.insteadOf=<klone-url>` er lengste treff og
  vinner, så omskrivingen slår ikke inn.
Lars godkjente begge 2026-10-29.

**Bivirkning:** Også legitime `insteadOf`-regler for github.com (for eksempel et
speil eller en intern proxy-URL) slår ikke lenger inn ved kloning. Proxy og CA
(`http.proxy`, `http.sslCAInfo`, `schannel`) virker som før.

**Forkastede alternativer:** `GIT_CONFIG_GLOBAL`/`GIT_CONFIG_NOSYSTEM=1` (fjerner
skolens proxy- og CA-oppsett). `GIT_TERMINAL_PROMPT=0` og `credential.helper=`
alene (stopper ikke askpass, extraHeader eller insteadOf). Å sende `-c`-verdiene
via `GIT_CONFIG_COUNT`-miljøet (ville spart to testendringer, men avviker fra
den godkjente formen).

**Unntak fra «eksisterende tester uendret»:** De nye `-c`-flaggene står foran
`clone`, så to eksisterende tester ble endret med én linje hver (godkjent av Lars
2026-10-29): `tests/github.test.js` sammenligner nå de fem siste argumentene
(`args.slice(-5)`), og den falske gitten i `tests/e2e.test.js` ser etter `clone`
hvor som helst i argumentene (`a.includes("clone")`).

---

## 2026-10-29 — `gh`-reserveløsningen fjernet fra kloning; egen grunn «uten tilgang»

**Beslutning:** Kloning bruker bare `git`. `gh repo clone` er fjernet, og `gh`
er ikke lenger nevnt som krav. Feiler kloningen fordi repoet er privat, slettet
eller feilstavet (git sier «could not read Username/Password», «terminal prompts
disabled», «Repository not found», «Authentication failed» eller HTTP
401/403/404), får innleveringen grunnen «uten tilgang» i `uten_lenke.txt` og i
utskriften, uten git sin feilmelding. Andre klonefeil (nettverk, disk) beholder
«klone-feil» med git sin melding. Klassifiseringen er en ren funksjon
(`classifyCloneError` i `src/github.js`), og resultatet fra `cloneRepo`/
`cloneRepoAsync` har feltet `reason: "no_access" | "failed"` i tillegg til
`error`. Utvidelsen skal bruke `reason` og ikke vise `error` (rå stderr med
repo-URL, T11).

**Erstatter:** «`git clone` med `gh` som fallback for private repo» (2026-10-22).

**Begrunnelse:** Lars 2026-10-29: elevrepoene er offentlige. `gh` ville brukt
lærerens pålogging, i strid med T18. Tilsynets R6 bortfaller. Egen grunn fordi
«klone-feil: … (fatal: could not read Username …)» ikke forteller læreren hva som
er galt.

**Forkastede alternativer:** Beholde `gh` som eget valg (i strid med T18).

---

## 2026-10-29 — Felles kjerne for CLI og VS Code-utvidelse: `config-store.js` og `workflow.js`

**Beslutning:** Logikk som både CLI-et og utvidelsen trenger, ligger i `src/` uten
`@inquirer`/`ora`/konsoll:
- `src/config-store.js`: config-sti, `isHttpsUrl`, `loadConfig`, `saveConfig`.
  `src/config.js` re-eksporterer dem og beholder oppsettet med prompts.
  `src/cache.js` importerer fra `config-store.js`.
- `src/workflow.js`: ren logikk flyttet ordrett ut av `bin/` (bulk-filter,
  levert/trenger retting, mappesti, nøkkel per oppgave, formatet i
  `uten_lenke.txt`, cross-course-kurset). Karakteriseringstester ble skrevet
  først (`tests/workflow.test.js`) og var grønne før og etter flyttingen.
Ingen filer er flyttet, og CLI-et oppfører seg likt for brukeren.

**Begrunnelse:** Bestillingen 2026-10-29 (utvidelsen bruker felles kjerne, CLI-et
uendret for brukeren) og plansteg D1. En bundle av `src/` uten `config.js` drar
da ikke inn `@inquirer` eller `ora`.

**Forkastede alternativer:** Flytte filer til en egen `core/`-mappe (større diff,
ingen gevinst nå).


---

## 2026-10-29 — VS Code-utvidelsen: build-steg bare i `vscode/`, CJS-bundle, ingen innstillinger

**Beslutning:** Utvidelsen ligger i `vscode/` med egen `package.json` og egne
devDependencies (`esbuild`, `@vscode/vsce`, `@vscode/test-electron`,
`@vscode/test-cli`, `mocha`). Ingen runtime-avhengigheter, og rot-`package.json`
er uendret.
- **Bygg:** `vscode/esbuild.mjs` bundler `vscode/src/extension.js` og det den
  importerer fra `../src` til én fil, `vscode/dist/extension.js`
  (`format: cjs`, `platform: node`, `target: node20`, `external: ['vscode']`,
  ingen sourcemap). Metafilen skrives til `dist/meta.json`.
  `vscode/package.json` har ikke `"type": "module"`, så `.js`-bundelen lastes
  som CJS (D0 h).
- **`engines.vscode: ^1.100.0`** (Node 20, global `fetch`, mulig å gå over til
  ESM senere uten å heve minimum). Testene kjører mot 1.100.0.
- **`capabilities.untrustedWorkspaces: { supported: "limited" }`**,
  `virtualWorkspaces: false`. Aktivering: `onStartupFinished` +
  `workspaceContains:.canvas-clone-okt` (øktmarkøren, navnet bestemt av Lars 2026-10-29).
- **Ingen `contributes.configuration`** (T8). URL i `globalState`, token i
  SecretStorage (D3).
- **Pakking:** `.vscodeignore` er en hviteliste (`**`, så `!dist/extension.js`,
  `!package.json`, `!README.md`, LICENSE/CHANGELOG). `vscode/scripts/check-package.mjs`
  leser den faktiske `.vsix`-fila og `vsce ls` mot samme hviteliste, og feiler
  hvis esbuild-metafilen viser `@inquirer/*`, `ora`, `src/config.js`, `bin/`
  eller andre eksterne enn `vscode` og Node-moduler (T14a).
- **Tester:** `vscode/vsc-tests/*.vsctest.js` (navn og mappe som rot-`node --test`
  ikke plukker opp). `npm test` i `vscode/` bruker `@vscode/test-cli`, som alltid
  legger til `--disable-workspace-trust`. Kjøringen uten tillit har derfor egen
  starter, `vscode/scripts/kjor-uten-tillit.mjs` (spawn uten shell, egen
  `--user-data-dir` under `.vscode-test/`). Begge med `--disable-extensions`.
- **CI:** `.github/workflows/ci.yml`, Ubuntu/Windows/macOS, Actions pinnet til
  commit-SHA, `permissions: contents: read`, `npm ci --ignore-scripts`, ingen
  secrets eller artefakter (T19).

**Begrunnelse:** Bestillingen 2026-10-29 (godkjente devDependencies, build-steg
bare for `vscode/`), D0 g/h/i og tilsynets T8, T14a, T15, T17 og T19. CLI-et
forblir uten build-steg.

**Avvik fra:** «Node.js (ESM) uten build-steg» (2026-10-22) gjelder fortsatt
for CLI-et og `src/`, men ikke for `vscode/`.

**Forkastede alternativer:** ESM-bundle med `"type": "module"` (krever 1.100+
uansett og gir ingen gevinst nå; testkjøreren er ikke dokumentert for ESM).
Bruke `runTests` fra `@vscode/test-electron` direkte for begge kjøringene (ble
unødvendig da `@vscode/test-cli` ble godkjent). Lese `.vsix` med en zip-pakke
(ny avhengighet; zip-katalogen leses for hånd i stedet).

---

## 2026-10-29 — VS Code-utvidelsen, D3: oppsett og token i SecretStorage, tekst i `src/strings.js`

**Beslutning:**
- **Kommandoer:** «Canvas Clone: Oppsett (Canvas-URL og token)» (`canvasClone.setup`) og
  «Canvas Clone: Slett token og Canvas-URL» (`canvasClone.deleteToken`). I tillegg en intern
  kommando `canvasClone._tilstand` (ikke i `package.json`, ikke i paletten) som gir
  `{ canvasUrl, token: "ok" | "forsvant" | "ikke_satt_opp" }`, aldri selve tokenet.
- **Lagring (T8, T13):** URL i `context.globalState` (`canvasClone.canvasUrl`), token bare i
  `context.secrets` (`canvasClone.canvasToken`), og et flagg `canvasClone.tokenLagret` i
  `globalState`. Ingen `contributes.configuration`, ingen `setKeysForSync`. Utvidelsen leser
  aldri CLI-ets config/token.
- **Flyt:** URL i `showInputBox` (samme regel som CLI-et: `isHttpsUrl`, skråstrek på slutten
  fjernes), token i `showInputBox({ password: true })` med råd om utløpsdato, så `whoAmI`. Bare
  ved `ok` lagres token, URL og flagg (token først). Ved feil lagres ingenting, og meldingen er
  CLI-ets (`tokenInvalid`, `tokenCheckNetworkError`, `tokenCheckOtherError`) med tokenet vasket
  bort.
- **Slett** fjerner token, URL og flagg, og minner om å slette tokenet i Canvas.
- **Token som forsvant (T13/R-V7):** Er flagget satt, men tokenet mangler, viser utvidelsen ved
  aktivering et varsel om at systemet trolig mangler nøkkelring, med knappen «Kjør oppsett».
  Ikke i øktvinduet (en mappe med `.canvas-clone-okt`), som ikke trenger tokenet.
- **Ren logikk** i `vscode/src/oppsett.mjs` (uten `vscode`-import, `.mjs` fordi
  `vscode/package.json` ikke har `"type": "module"`), testet med `node --test` i
  `tests/vscode-oppsett.test.js`. `vscode/src/extension.js` står for UI-et.
- **Tekst:** Utvidelsens tekster ligger i `src/strings.js` (nøkler `vsc*`), slik prosjektregelen
  krever. Språket velges med `createStrings(!erNorsk(vscode.env.language))`: norsk for
  `nb`/`nn`/`no`, ellers engelsk. Kommandotitlene står på norsk i `vscode/package.json`, som i D2.
- **Testoppsett:** Begge røyktestkjøringene startes med `--use-inmemory-secretstorage`, slik at
  de aldri rører nøkkelringen, `basic`-lagring fra `~/.vscode/argv.json` eller VS Codes modale
  keyring-dialog (D0, «D3-funn»). Falsk Canvas via `globalThis.fetch` og utbyttet
  `showInputBox` i `vsc-tests/hjelpere/falsk-canvas.js`.

**Begrunnelse:** Bestillingen (token i SecretStorage, separat fra CLI-et; språket følger
VS Code; ingen innstillinger), tilsynets T8, T13, T15, R-V1 og R-V7, og D0 c med D3-funnene.
Flagget i `globalState` er eneste måte å skille «aldri satt opp» fra «forsvant»: VS Code har
ikke noe API for å spørre om lagringen er i minnet.

**Forkastede alternativer:**
- Egen tekstfil i `vscode/src/` eller `vscode.l10n`/`package.nls.json`: strider mot regelen om
  all tekst i `src/strings.js`, og gjenbruk av CLI-ets tokenmeldinger hadde blitt dobbelt.
  `package.nls.*` for kommandotitlene kan vurderes i D7 (se Åpne spørsmål i STATUS).
- Bekreftelsesdialog før sletting: lite å tape (oppsettet kan kjøres igjen), og en modal dialog
  gjør kommandoen vanskeligere å teste.
- Å lagre URL-en selv om tokenet feiler: bestillingen sier at ingenting skal lagres ved feil.

## 2026-10-29 — Lars' avgjørelser etter D3

- **Språk:** beholdes som bygget. Meldingene i utvidelsen følger
  `vscode.env.language` (norsk for nb/nn/no, ellers engelsk), kommandotitlene i
  `vscode/package.json` og README er norske. Ingen `package.nls.json` i v1.
- **Karakterpanelet (D6)** ligger i hovedvinduet. Uten nøkkelring har
  øktvinduet ikke tokenet, og det trenger det heller ikke.
- **Manuelle sjekker** av ekte nøkkelring, den modale keyring-dialogen og
  varselet om token som forsvant tas i D8 (se STATUS, sjekklisten).

---

## 2026-10-29 — VS Code-utvidelsen, D4: økter, hjerteslag og én felles regel for sletting

**Beslutning:**
- **Rot og navn:** `~/canvas-clone/vscode/<YYYYMMDD-HHMMSS>-<8 hex>/` (egen rot, Lars og
  tilsynets T12). Tilfeldig hex i stedet for PID: PID-en er ikke låsen her (hjerteslaget er),
  og navnet skal aldri brukes om igjen (T9a, tillit gitt til en sti blir liggende). Mappen
  lages uten `recursive`; finnes navnet, prøves et nytt.
- **Innhold ved oppretting:** `<økt>/.vscode/settings.json` (bare den: `workbench.localHistory.enabled:
  false`, `search.followSymlinks: false`, `chat.useNestedAgentsMdFiles: false`, `files.exclude`
  for markørene og `.vscode`), og til slutt markøren `.canvas-clone-okt`. En mappe uten markør
  er ikke en økt, men kan slettes som *rest* (se Sletting). `ensureBaseGitignore` lager
  `~/canvas-clone/.gitignore`.
- **Hjerteslag:** markørens mtime, satt av øktvinduet hvert 5. s (`utimes`). Ingen stier,
  ingen journal.
- **«Ferdig»** (øktvinduet, kommando og statuslinjeknapp): advarer ved ulagrede faner
  (`tabGroups`, T11c) og tilbyr «Lukk editorene og avslutt» (`closeAllEditors`, VS Code spør
  om hver fil); er noe fortsatt ulagret, avsluttes ikke økten. Så stoppes hjerteslaget,
  `.canvas-clone-ferdig` skrives atomisk (`{ tid, workspaceStorage }`, der `workspaceStorage`
  er forelderen til `context.storageUri`), og `workbench.action.closeWindow` kjøres. Lever
  vinduet fortsatt 3 s etterpå, slås hjerteslaget på igjen (opphever markøren) og læreren
  får beskjed. Tidtakeren startes før `closeWindow`, så gjenopplivingen kommer selv om
  kommandoen aldri svarer. Venter `closeWindow` på en dialog og vinduet lukkes etter mer enn
  3 s, er «Ferdig» allerede opphevet, og økten slettes som forlatt etter ca. 3–4 min i stedet
  for etter 7 s.
- **Den felles regelen** (`vurderOkt`/`kanGjenopptas` i `vscode/src/okter.mjs`):
  - Hovedvinduet sletter en økt som er *ferdig* (markør, ingen hjerteslag etter `tid` + 2 s
    toleranse, minst 6 s siden) eller *forlatt* (hjerteslag eldre enn 180 s, og hovedvinduet
    selv har vært våkent minst 30 s, se under). Alt annet røres ikke; et ferskt hjerteslag
    slettes aldri. Et hjerteslag mer enn 24 t fram i tid (`FRAMTID_MAKS`, klokka stilt kraftig
    tilbake) regnes som gammelt, både for sletting og for å fortsette.
  - Et øktvindu som starter (nytt vindu, Reload, betrodd → ikke betrodd, eller gjenopprettet
    etter omstart av VS Code) fortsetter bare hvis økten ikke er ferdig og hjerteslaget er
    yngre enn 60 s. Ellers lukker det seg uten å slå («lukkes VS Code, er økten slutt»).
  - Fordi 60 s < 180 s kan et vindu som får fortsette, aldri samtidig bli slettet (testet
    over et rutenett av alder/ferdig-tid/våkentid).
- **Hvilemodus (B2):** hovedvinduet tikker hvert 3. s. Kommer et tikk mer enn 18 s for sent
  (eller klokka går bakover), regnes det som hvilemodus, og «våken siden» settes til nå.
  Forlatte økter slettes først når hovedvinduet har vært våkent i 30 s, så øktvinduet rekker å
  slå etter oppvåkning. Samme vakt gjelder rett etter oppstart (reserveoppryddingen).
- **Hovedvinduet holder** en økt det selv har opprettet (D5 kloner inn i den) ved å slå for den,
  til den åpnes eller høyst 30 min. Ved åpning slås det én gang, og holdet slippes. En økt med
  ferdig-markør holdes aldri. (I første prøvekjøring holdt hovedvinduet økten i 60 s også etter
  «Ferdig», så markøren ble opphevet; rettet og dekket av en regresjonstest.)
- **Roller:** et vindu med nøyaktig én workspace-mappe som består sti-sjekken er øktvindu; alle
  andre er hovedvinduer og rydder. Flere hovedvinduer kan rydde samtidig (idempotent).
- **Åpning (T9):** T9b (modal hvis `security.workspace.trust.enabled` er av, «Åpne likevel»),
  T9c (modal advarsel før første åpning, flagg `canvasClone.oktAdvarselVist` i `globalState`),
  deretter `vscode.openFolder(<økt>, { forceNewWindow: true, noRecentEntry: true })`. T9d:
  øktvinduet viser en modal ved `workspace.isTrusted` (ved aktivering og
  `onDidGrantWorkspaceTrust`) med «Lukk økten» først og «Fortsett likevel». Ingen knapp har
  `isCloseAffordance` (da ville VS Code gjort «Fortsett likevel» til standardknappen). Escape,
  VS Codes egen «Avbryt» og alt annet enn et klikk på «Fortsett likevel» kjører «Ferdig»
  (Lars, 2026-10-29).
- **Sletting:** all sletting via `safeRemove()`. Før det `sjekkOktSti`: navnet må være et
  øktnavn, mappen må ligge *direkte* under roten (realpath), være en ekte mappe (ikke
  symlenke) og ha markøren som vanlig fil; roten selv avvises. Er roten eller
  `~/canvas-clone` en symlenke, slettes bare ferdige økter, ikke forlatte (samme vakt som
  `startupCleanup`, der CLI-et også alltid sletter sin egen økt), og læreren får en advarsel.
- **Sletting i to steg:** økten får først navnet `<navn>.slettes-<8 hex>` (rename i samme
  mappe), så slettes den. Feiler renamen, står økten urørt. Feiler slettingen halvveis, slettes
  «slettes»-mappen neste runde uten ny vurdering (slettingen er allerede bestemt).
- **Rester (Lars, 2026-10-29):** en ekte mappe med øktnavn, men uten markør (f.eks. gjenskapt av
  VS Code fordi en fil ble lagret etter slettingen), slettes når mappen selv har stått urørt
  lenger enn 180 s og hovedvinduet har vært våkent i 30 s. Aldri under symlenket rot. En økt
  som akkurat opprettes (markøren skrives rett etter mappen) er ny og røres ikke. Samme
  sti-vakt som for økter (`sjekkRestSti`).
- **T11b:** `workspaceStorage/<id>/` fra ferdig-markøren slettes bare hvis den er en ekte mappe
  direkte under hovedvinduets `workspaceStorage/` (utledet fra `globalStorageUri`, også når
  utvidelsen kjører i en annen profil enn standard: `workspaceStorage` ligger alltid rett under
  `User/`), har et 32-hex id-navn, og dens `workspace.json` peker på nøyaktig denne øktmappen.
  Begge sider sammenlignes med realpath, så en symlenke over roten gir ikke falsk avvisning.
  Etter sletting kjøres `vscode.removeFromRecentlyOpened` som sikkerhetsnett.
- **T11b for økter uten «Ferdig»** (krasj, krysset, omstart): hovedvinduet skanner
  `workspaceStorage/*/workspace.json` omtrent hvert 20. tikk og sletter id-mapper der `folder`
  ligger direkte i øktroten, har øktnavn, og økten (eller en rest med samme navn) ikke finnes
  lenger. Samme vakt som over.
- **For D5:** interne kommandoer `canvasClone._nyOkt` (lager og holder en økt),
  `canvasClone._apneOkt(sti)`, `canvasClone._rydd`, `canvasClone._okt` og
  `canvasClone._tillitsSjekk` (bare øktnavn og status, ingen elevdata), og `oktUndermappenavn`
  (som `sanitizeFolderName`, men aldri med punktum først, T9a).
- **Tester:** ren logikk i `tests/vscode-okter.test.js` (rot-`npm test`). VS Code-testene får
  eget `HOME` under `vscode/.vscode-test/hjem-*` (`vsc-tests/hjelpere/testhjem.mjs`), slik at
  øktroten og `~/.vscode/argv.json` er testens egne. Ny testkjøring `oktvindu` (betrodd), og
  kjøringen uten tillit åpner nå en ekte økt med et falskt elevrepo.

**Begrunnelse:** Bestillingen (D4), kritikers B1/B2, tilsynets T9, T11/T11b/T11c og T12, Lars'
avklaringer 2026-10-29 («Ferdig» i øktvinduet, hovedvinduet sletter rett etterpå, egen rot,
hjerteslag uten stier) og D0 b, e, g og n. Prøvekjøringene står i D0-notatet («D4-funn»).

**Forkastede alternativer:**
- PID i øktnavnet som lås (som CLI-et): øktvinduet og hovedvinduet er ulike prosesser, og
  VS Code kan ikke spørres om andre vinduer (D0 n).
- Hjerteslag som innhold i markøren (JSON med tid): krever atomisk skriving hvert 5. s;
  `utimes` er enklere og leses med én `lstat`.
- Å skrive ferdig-markøren i `deactivate()` når vinduet lukkes med krysset: `deactivate` kjøres
  også ved Reload og tillitsoverganger, og et Reload som tar mer enn 6 s ville da fått økten
  slettet under seg.
- Å la «Ferdig» lagre eller forkaste ulagrede filer selv: VS Code har ikke API for å forkaste
  alle, og å lagre elevfiler uten å spørre er overraskende. VS Code spør i stedet.
- Å la øktvinduet rydde andre økter: det kjører uten tillit med elevkode åpen; ryddingen hører
  hjemme i hovedvinduet.

## 2026-10-29 — Lars' avgjørelser etter D4

- **Tidsgrensene** beholdes som bygget, også at en omstart innen 60 s lar økten fortsette.
- **Under symlenket rot** slettes bare ferdige økter. Tilsynet kvitterer ved punkt b.
- **Rydding av `workspaceStorage`** for økter uten «Ferdig» bygges (se D4 over).
- **Rester** (øktnavn-mapper uten markør) slettes etter 180 s (se D4 over). Tilsynet får regelen
  med til punkt b (T12/R-V6).
- **Escape i T9d-modalen** betyr «Lukk økten».
- **Test av tillitsoverganger** (ikke betrodd ↔ betrodd i praksis) flyttes til D8.
- **Testriggen** ligger i `vscode/scripts/` og kjøres for hånd.
- **T12:** «slett alle nå» og «vis hva som ble liggende» bygges i D5.

---

## 2026-10-30 — VS Code-utvidelsen, D5: bla og klone i en trevisning, T12 med samme regel som ryddingen

**Beslutning:**
- **Trevisning, ikke QuickPick, for å bla.** Visningen «Canvas Clone» i Utforskeren
  (`canvasClone.tre`, skjult i øktvinduet med `when: !canvasClone.oktvindu`): kurs →
  fagretning → modul → oppgave → innleveringer. Samme kategorisering
  (`buildCategoryTree`), sortering (`sortByGrading`) og tekster («N klare til retting»)
  som CLI-et. CLI-ets «Vis alle oppgaver» er kursnoden selv. Innleveringene hentes når
  en oppgave åpnes og holdes bare i minnet. QuickPick brukes for valg som tas én gang per
  kloning: bulk-filter, omfang for én oppgave, «Velg selv» (flervalg) og kloning på
  tvers av kurs.
- **«Klon» per nodetype:** innlevering = bare den; oppgave = «Kun de som trenger
  retting» (først, når det er et reelt valg) / «Alle innleverte» / «Velg selv», som
  CLI-ets `pickCloneScope`; kurs, fagretning og modul = bulk med `selectForBulk`.
- **Kurs på tvers** er en egen kommando (🌐 i visningens tittellinje og i paletten):
  QuickPick med flervalg av kurs → `buildCrossCourseCourse` → omfang (alle oppgaver, en
  fagretning eller «fagretning › modul») → «alle i denne listen» (bulk) eller én oppgave.
  Mappestrukturen er `<økt>/<kurs>/<assignment_id>/` uansett, som i CLI-et.
- **T16:** bulk-filteret velges i QuickPick med «trenger retting» øverst og forhåndsvalgt.
  Fra **20** repo (`STOR_BULK` i `vscode/src/bla.mjs`) kreves en modal bekreftelse med
  antallet, også for «Alle innleverte»/«Velg selv» på én oppgave. Antallet vises ellers i
  fremdriften og oppsummeringen.
- **Cache:** `src/cache.js` som i CLI-et, altså samme `cache.json` (CLI-ets config-mappe,
  nøkkelsatt på Canvas-URL-en, bare kurs og oppgaver) og CLI-ets standard-TTL på 15 min.
  «Oppdater fra Canvas» tilsvarer `--refresh`. Utvidelsen leser fortsatt ikke CLI-ets
  `config.json` (T13).
- **Kloning:** én ny økt per kloning (`hoved.nyOkt`, holdt av hovedvinduet, holdet fornyes
  etter hver klone). Planen (mappe per innlevering, `repoFolderName`) lages i rekkefølge
  før kloningen går i parallell (`mapWithConcurrency`, 4 samtidige git-prosesser) med
  `cloneRepoAsync` (T18). `withProgress` med Avbryt: avbrudd dreper git, og hele økten
  slettes (som Ctrl-C i CLI-et). `uten_lenke.txt` har CLI-ets format, men ved klone-feil
  står «klone-feil: <repo> (nettverk, disk eller git)» i stedet for git sin stderr
  (DECISIONS 2026-10-29: utvidelsen viser ikke `error`). Ble ingenting klonet, spør en modal
  melding om økten skal åpnes likevel; ellers slettes den. Så åpnes økten med D4-flyten
  (T9b/T9c, `forceNewWindow`, `noRecentEntry`); avbrytes den, slettes økten.
- **T9a:** mappene rett under økten navngis med `oktUndermappenavn` (oppgave-ID, og kursnavn
  på tvers av kurs). Ellers er strukturen lik CLI-ets `destRootFor`.
- **`finnGit()`** (`vscode/src/git-sti.mjs`, D0 j): Windows: Git for Windows under
  `ProgramW6432`/`ProgramFiles(x86)`/`ProgramFiles`/`LocalAppData\Programs`, så `git.exe` i
  PATH (aldri `.cmd`); macOS: git i PATH, men `/usr/bin/git` bare hvis `xcode-select -p`
  lykkes; ellers git i PATH. Relative PATH-oppføringer hoppes over. Full sti til spawn.
- **T11:** `TreeItem.id` = `cc<teller>` per vindu (telleren nullstilles ikke ved
  «Oppdater»). Ingen ny nøkkel i `globalState`/`workspaceState`. OutputChannel
  «Canvas Clone» (lages først når noe logges) får bare øktnavn og antall. Ingen
  `setState`/serializer.
- **T12:** «Vis hva som ble liggende» (QuickPick med begge røttene, bare øktnavn og status,
  og «Slett alle økter nå» øverst når noe kan slettes) og «Slett alle økter nå» (modal
  bekreftelse med antall per rot). `vscode/` slettes med hovedvinduets vanlige rydding,
  altså D4-regelen uendret: et ferskt hjerteslag og økter hovedvinduet holder, røres aldri,
  og forlatte økter først etter 180 s. `grading/` slettes med `startupCleanup` uendret
  (`ownName` null, `ownPid` −1). For at visningen og slettingen skal følge nøyaktig samme
  regel, er `ryddOkter` delt i `kartleggOkter` (ren kartlegging) og selve slettingen;
  oppførselen er uendret (D4-testene uendret og grønne).
- Kommandoene for bla, klone og T12 gjør ingenting i øktvinduet (melding om at de hører til
  hovedvinduet).
- **Tester:** ren logikk med `node --test` (`tests/vscode-bla.test.js`,
  `vscode-rester.test.js`, `vscode-git-sti.test.js`), inkl. T-A-vaktpost (body med unik
  streng gjennom `listSubmissions`) og at ingen direkte undermappe av økten begynner med
  punktum. VS Code: egen kjøring `bla` (eget HOME og `XDG_CONFIG_HOME`, falsk git først i
  PATH, `--force-disable-user-env` så login-skallet ikke bytter PATH). Prøveriggen har
  scenario `klone` med sqlite3-sjekk av `state.vscdb` (D0 m), fordi testkjøreren holder
  all tilstand i minnet.

**Begrunnelse:** Bestillingen (D5), tilsynets T-A, T9a, T11, T12, T15, T16 og T18, D0 j og m,
og Lars' avgjørelser etter D4 (T12 i D5). Trevisningen viser hele hierarkiet med tall på
hvert nivå samtidig og lar læreren gå fram og tilbake uten å starte på nytt; det er det
CLI-ets fase-navigasjon gjør i terminalen. Terskelen 20: én oppgave for én klasse ligger
som regel under, mens bulk over en modul, et kurs eller flere kurs fort går over.

**Forkastede alternativer:**
- QuickPick-trinn (som CLI-et) også for å bla: kortere kode, men hvert tilbake-steg
  starter flyten på nytt, og tallene på andre nivåer er ikke synlige samtidig.
- `vscode.git` sitt `getAPI(1).git.path` i `finnGit`: finnes bare når git-utvidelsen er
  aktiv (ikke i Restricted Mode eller med `git.enabled` av), og ville gjort testene
  avhengige av den.
- Egen cache for utvidelsen (f.eks. i `globalStorageUri`): ville doblet logikken; kurs- og
  oppgavenavn er ikke elevdata, og cachen er allerede nøkkelsatt på Canvas-URL-en.
- Å beholde økten ved avbrudd: halvferdig økt uten «Ferdig»-vindu ville blitt liggende til
  holdet gikk ut; CLI-et sletter også ved Ctrl-C.
- En egen, mer aggressiv regel for «Slett alle nå» (f.eks. slette økter med hjerteslag
  eldre enn 60 s): bestillingen sier «via D4-reglene», og et vindu i hvilemodus kan ha et
  så gammelt hjerteslag. Visningen sier i stedet «lukket nylig, slettes automatisk innen
  ca. 3 min».
- `viewsWelcome` for «ikke satt opp»: teksten måtte stått i `package.json`, ikke i
  `src/strings.js`. I stedet en rad med knapp og `TreeView.message`.

## 2026-10-30 — D5, rettingsrunde: hold uten utløp, interne kommandoer bare i testmodus, sandkasse og testmiljø

**Beslutning** (etter testverifiserer og leveranse-kritiker; Lars beholdt alle valgene fra D5):
- **Hold uten utløp:** `nyOkt` holder økten uten tidsgrense til `apneOkt` eller `slipp`
  (D4 hadde høyst 30 min). Ellers kunne en kloning som sto stille, eller en modal som sto
  åpen lenge (T9b/T9c, «ingenting klonet»), få økten slettet under seg. Holdet finnes bare
  i hovedvinduets minne, så det forsvinner med vinduet. `apneOkt` slipper holdet også når
  stien er ugyldig, og gir `borte` (ikke et unntak) hvis økten forsvant under dialogene.
- **Sletting sjekkes:** ved avbrudd, «ingenting klonet» og avbrutt åpning vises «slettet»
  bare når slettingen lyktes; ellers «prøves igjen» (`vscDeleteFailed`), og ryddingen tar
  den senere (forlatt etter 180 s, eller som «slettes»-mappe).
- **Interne kommandoer:** `_tre`, `_treMelding`, `_logg`, `_git` og `_holdt` (det
  trevisningen viser, med elevnavn) registreres bare når `context.extensionMode` er
  `ExtensionMode.Test`, og «Klon» godtar en node-id som tekst bare der (ellers bare noden
  fra trevisningen; en ukjent eller gammel id gir `ugyldig`). Prøveriggen kjører en vanlig
  VS Code og får de samme funksjonene gjennom et andre argument til `activate`
  (`{ testkrok }`) fra driveren i samme pakke; VS Code sender aldri det argumentet, og
  ingenting av dette blir `exports`. D4s interne kommandoer (`_okt`, `_nyOkt`, `_apneOkt`,
  `_rydd`, `_tillitsSjekk`, `_tilstand`) gir ikke ut elevdata og er uendret.
- **Sandkasse:** i Flatpak (`FLATPAK_ID` eller `/.flatpak-info`) ser `pidAlive` ikke
  vertens prosesser, så en pågående CLI-økt ville sett død ut. Da rører «Slett alle økter
  nå» ikke `grading/`, og det står i bekreftelsen, resultatet og visningen. `SNAP` tas ikke
  med (Lars, 2026-10-30): VS Code som snap er «classic» og ser vertens PID-er.
- **Feilmeldinger:** feil fra Canvas merkes (`fraCanvas`) og vises som «Feil fra Canvas»;
  lokale feil (disk, git) som «Uventet feil» med feilkoden. Begge vaskes for tokenet.
- **QuickPick:** `vscode/src/velg.js` bruker `createQuickPick`, slik at standardvalget
  («trenger retting») er den aktive raden (`activeItems`); `picked` virker bare ved flervalg.
- **Ellers:** «Klon» på en oppgave henter innleveringene på nytt; `regelTilstand()` tikker
  klokka (tidshopp oppdages også fra T12); feil og «ikke satt opp» caches ikke i treet;
  oppsett og sletting av token laster treet på nytt.
- **Testmiljø:** alle VS Code-kjøringer (`minimum`, `bla`, `oktvindu`, uten tillit og
  riggen) startes med `--force-disable-user-env` (PATH fra testhjemmet, ikke fra
  login-skallet) og på Linux `--ozone-platform=x11`. `WAYLAND_DISPLAY` og
  `ELECTRON_OZONE_PLATFORM_HINT` fjernes (de arves ellers gjennom `xvfb-run`), og
  `.vscode-test.mjs`/`kjor-uten-tillit.mjs` nekter å starte på Linux uten `xvfb-run`
  (`XAUTHORITY` fra xvfb-run). Riggen fjerner `DISPLAY`, `WAYLAND_DISPLAY` og `XAUTHORITY`
  før den starter `xvfb-run`. Testhjemmet og riggen setter `XDG_CONFIG_HOME`, så
  kurscachen aldri havner i lærerens config-mappe. D5-testene har egen kjøring (`bla`),
  fordi `@vscode/test-cli` ikke kjører filene i én kjøring i alfabetisk rekkefølge og de
  deler `globalState` (T9c-flagget).

**Begrunnelse:** funnene fra testverifiserer og leveranse-kritiker 2026-10-30, tilsynets
T11 og T12. Tilsynet vurderer de interne kommandoene ved punkt b.

**Forkastede alternativer:**
- En tidtaker som fornyer det tidsbegrensede holdet: måtte stoppes nøyaktig ved åpning
  (ellers holdes økten etter «Ferdig», feilen fra D4-prøvekjøringen); hold uten utløp er
  enklere og har samme virkning.
- Å fjerne elevdata fra `_tre` og beholde kommandoen for alle: testene trenger labels og
  tooltip for T-A-vaktposten og navigasjonen.
- Et miljøvariabel-flagg for riggen: kunne vært satt utenfra i en vanlig installasjon;
  `testkrok` krever kode i samme pakke.

## 2026-10-30 — D5, tredje rettingsrunde

- **`_nyOkt` holder nå uten utløp.** Den interne kommandoen `canvasClone._nyOkt` (D4, registrert
  også i vanlige installasjoner) bruker `hoved.nyOkt`, som etter forrige runde holder økten
  uten tidsgrense. Konsekvens: en tom økt laget med `_nyOkt` og aldri åpnet eller sluppet,
  holdes (hjerteslag fra hovedvinduet) til hovedvinduet lukkes; deretter slettes den etter den
  vanlige regelen (forlatt etter 180 s). Ingen elevdata følger med en slik økt. Tilsynet tar
  de interne kommandoene ved punkt b.
- **Feil ved åpning:** kaster `vscode.openFolder`, får læreren en egen melding
  (`vscSessionOpenFailed`), ikke «finnes ikke lenger» (`vscSessionGone`, bare for `borte`).
- **«Oppdater»** tvinger fersk henting til den har lyktes; feiler den, prøver neste utviding
  Canvas igjen i stedet for å bruke cachen.
- **«Klon» på en oppgave** henter innleveringene på nytt og bytter ut barna i treet (nye id-er;
  de gamle radene gir `ugyldig`). Oppgavens eget tall «klare til retting» kommer fra
  kurslisten og oppdateres først ved «Oppdater».
- **«Klon» med id som tekst** avgjøres av den rene funksjonen `nodeFraArg` (`bla.mjs`): bare i
  testmodus, og bare for en node som fortsatt er gjeldende.
- **Sletting i testene:** også testene sletter bare via `safeRemove` (de rene testene i
  `tmpdir()`). VS Code-testene (CJS, kan ikke laste `src/storage.js`) flytter i stedet en økt
  ut av øktroten til testhjemmet, som tømmes med `safeRemove` ved neste kjøring.

## 2026-10-30 — VS Code-utvidelsen, D6a: ren logikk for karakterpanelet

**Beslutning** (`vscode/src/panel.mjs`, tester i `tests/vscode-panel.test.js`):
- **Binding og generasjon (T1-V, B4):** `lagPanel()` holder én binding (kurs-ID, oppgave-ID,
  `user_id`, navn, GitHub-eier, karakter og status, plukket felt for felt, aldri `body`).
  Generasjonen øker ved hvert bind-forsøk og ved `losne()`, også når bindingen avvises; en
  avvist binding fjerner den forrige. Avvises: quiz (`isQuizAssignment`, som CLI-et), ikke
  levert (som `runGradeFromFlags`) og manglende/ugyldige ID-er.
- **Til webviewen (T10/T11):** bare `type, generasjon, kurs, oppgave, elev («Canvas-navn
  (GitHub: x)»), karakter, status, skjema (alltid tomt), grenser, tekster`.
- **Meldinger fra webviewen:** bare `{type:"klar"}` og `{type:"send", generasjon, karakter,
  kommentar}` med nøyaktig disse egne feltene og vanlig objekt-prototype; alt annet (ekstra
  felt, ID-er, feil typer) er «ugyldig». Karakter høyst 50 tegn uten kontrolltegn, linjeskift
  eller retningsoverstyring (trimmes); tilbakemelding høyst 8000 tegn, linjeskift og tab lov.
  Lavere generasjon enn bindingen = «gammel_generasjon», høyere = «ugyldig». Både karakter og
  tilbakemelding tomme (etter trim) = «tomt», som CLI-et.
- **Før sending** (`vurderFersk` mot fersk `listSubmissions`, oppslag på bundet `user_id`):
  ingen treff eller `unsubmitted` → **avbryt** (ingenting å rette; send aldri til en binding som
  ikke lenger stemmer); flere treff → **avbryt** (aldri gjetning, som T1a); karakteren eller
  GitHub-eieren endret → **advar** (modalen sier hva som er endret og at karakteren
  overskrives; læreren må bekrefte); ellers **send** (vanlig modal).
- **Bekreftelsen** bruker CLI-ets `gradeConfirmSummary` med navnet fra den ferske
  innleveringen med bundet `user_id`; tilbakemelding over 500 tegn kortes ned i modalen.
- Feilmeldingene er faste tekster uten innhold fra webviewen eller Canvas.

**Begrunnelse:** tilsynets T-A, T1-V og T10, kritikers B4, og CLI-ets regler for karaktersetting
(quiz, ikke levert, tomt skjema, samme oppsummering). «Advar» i stedet for «avbryt» når
karakteren er endret: det kan være læreren selv (SpeedGrader) eller en kollega, og en
overskriving kan være riktig; å avbryte ville tvunget læreren til å åpne panelet på nytt.

**Forkastede alternativer:**
- Å sende uten sammenligning: en annen lærers karakter kunne blitt overskrevet uten varsel.
- Å avbryte ved endret karakter: tryggere, men tungvint; avgjøres av Lars (åpent spørsmål).
- At webviewen sender `user_id` eller en annen nøkkel: bryter T1-V.

## 2026-10-30 — VS Code-utvidelsen, D6b: karakterpanelet som webview, bare visning

**Beslutning** (`vscode/src/panel-vindu.js`, `vscode/src/panel-html.mjs`):
- **Ett panel** (`createWebviewPanel`) i hovedvinduet; bytte av elev gjenbruker det og binder
  på nytt (ny generasjon, nytt tomt skjema). Lukket panel løsner bindingen.
  `retainContextWhenHidden: false`, ingen serializer, ingen `setState`/`getState` (T11): et
  skjult panel som vises igjen laster på nytt, sier «klar» og får gjeldende modell med tomt
  skjema.
- **CSP:** `default-src 'none'`, `script-src` og `style-src` bare med nonce (128 bit, nytt per
  panel), `img/font/connect/frame-src 'none'`, `form-action 'none'`, `base-uri 'none'`.
  Skript og stil ligger inline med nonce, så `localResourceRoots: []` og ingen `media/` i
  pakken (hvitelisten i `.vscodeignore` og pakkesjekken er uendret). HTML-en er statisk og uten
  tekst; alt kommer med postMessage og settes med `textContent`/`value`.
- **Send-knappen i D6b** er aktiv: trykket sender `{type:"send", generasjon, karakter,
  kommentar}`, som går gjennom `validerMelding` som i D6c; et gyldig skjema gir bare meldingen
  «sending er ikke bygget ennå, ingenting ble sendt» i panelet. Ingen Canvas-kall.
- **Kommandoen** «Sett karakter …» vises bare på innleveringsnoder (inline-ikon og
  høyreklikkmeny), aldri i kommandopaletten, og godtar bare node-objektet fra treet
  (`nodeFraArg`, som «Klon»). Quiz og ikke levert gir `feilmelding` som varsel og tømmer et
  åpent panel.

**Begrunnelse:** T1-V, T10, T11, B4. Aktiv knapp i stedet for deaktivert: hele veien fra
webviewen til valideringen er da i bruk og testet allerede i D6b, og D6c bytter bare ut siste
steg. Teksten sier tydelig at ingenting er sendt. Inline skript med nonce i stedet for en fil i
`media/`: ingen ny fil i `.vsix`, og ingen lokal ressursrot å avgrense.

**Forkastede alternativer:**
- Deaktivert send-knapp: tryggere mot misforståelse, men da ville skjema-meldingen fra den ekte
  webviewen først blitt prøvd i D6c.
- Skript i `media/panel.js` med `webview.cspSource`: krever ny fil på hvitelisten og en
  ressursrot, uten gevinst så lenge skriptet er lite.
- `retainContextWhenHidden: true`: beholder det læreren har skrevet når panelet skjules, men
  holder elevdata i en skjult webview (T11).


## 2026-10-30 — VS Code-utvidelsen, D6c: sending fra karakterpanelet

**Beslutning** (`vscode/src/panel-vindu.js`, ren logikk i `vscode/src/panel.mjs`):
- **Flyten ved gyldig «send»:** `validerMelding` mot bindingen som gjaldt da meldingen kom
  (fanget før første `await`) → `listSubmissions(config, binding.kursId, binding.oppgaveId)` →
  sjekk at bindingen fortsatt gjelder → `vurderFersk` («avbryt» gir fast tekst i panelet) →
  modal `showWarningMessage(..., { modal: true, detail }, «Send»)` med `bekreftelse` (navnet fra
  den bundne `user_id`) → sjekk at `panel.gjeldende` fortsatt er samme binding og generasjon →
  `gradeSubmission(config, ...sendArgumenter(binding, skjema))` under `withProgress`. Ingen ID-er
  fra webviewen (T1-V).
- **Lars' avgjørelser (2026-10-30):** endret karakter siden visningen gir **advarsel** i
  modalen (uendret fra D6a). **Ny GitHub-lenke eller eier siden visningen gir avbrudd**
  (`vurderFersk` → `{ utfall: "avbryt", grunn: "endret_lenke" }`, tekst
  `vscPanelSubmissionChanged`): ingenting sendes, og panelet ber læreren trykke «Oppdater» og
  åpne eleven på nytt fra treet. «Lenke» betyr hele `eier/repo` (bindingen har nå feltet `repo`,
  fra `extractRepo`, ikke `body`); store/små bokstaver teller ikke; en lenke som er fjernet eller
  kommet til, er også en endring. Avbrudd går foran advarsel. Grensene 50/8000/500 er uendret.
  Utkast som forsvinner ved fanebytte er greit; ingen state.
- **Én sending om gangen:** et flagg settes før første `await`; en ny «send» mens en pågår
  avvises med `vscPanelSendBusy` (grunn `opptatt`). Webviewen er uendret (knappen låses ikke).
- **Resultatet:** suksess → `panel.etterSending(binding, etterSending(...))` gir en ny frossen
  binding med samme generasjon og karakter/status fra Canvas sitt svar (bare `grade` og
  `workflow_state` leses; svaret har også `body`, T-A), og panelet får ny visningsmodell (tomt
  skjema) og «Karakter satt for …». Har læreren byttet elev under PUT-kallet, vises suksessen som
  varsel i stedet. Feil → `sendefeil`: CLI-ets `gradeFailed` med bare «HTTP nnn» eller
  nettverksfeilen (tokenet vasket med `utenToken`, samme som `vask` i `bla-vindu.js`); annen detalj
  (f.eks. en JSON-feil som kan sitere svaret) blir «?». Skjemaet beholdes ved feil. Feiler
  hentingen på nytt, får panelet en fast tekst (`vscPanelRefetchFailed`) og et varsel med
  Canvas-feilen (vasket), som i `bla-vindu.js`.
- **OutputChannel:** bare «karakter sendt» (`vscLogGradeSent`), uten elevdata. Ingenting i
  `globalState`, `workspaceState` eller webview-state.
- `vscPanelSendNotYet` og `vscPanelRepoChanged` står igjen i `strings.js`, merket ubrukt.

**Begrunnelse:** T-A, T1-V, T10 og T11; Lars' avgjørelser over. Sjekken etter modalen dekker at
læreren bytter elev eller lukker panelet mens modalen står åpen; sjekken etter hentingen gjør at
modalen aldri vises for en elev panelet ikke lenger viser. Karakteren i bindingen tas fra Canvas
sitt svar fordi Canvas kan normalisere den (f.eks. «a» → «A»), så neste sending ikke gir en falsk
advarsel.

**Forkastede alternativer:**
- Advarsel ved ny lenke (D6a): Lars valgte avbrudd, fordi læreren da kan ha rettet en annen kode
  enn den som nå er levert.
- Å løsne bindingen (tømme panelet) ved ny lenke: ville slettet tilbakemeldingen læreren har
  skrevet; skjemaet beholdes, og ny «send» avbrytes igjen til eleven er åpnet på nytt.
- Å låse send-knappen i webviewen under sending: krever ny meldingstype og endring i
  webview-skriptet; sperren i extension host er nok og testet.
- Å oppdatere innleveringen i trevisningen etter sending: krever at panelet endrer bla sine
  noder; læreren trykker «Oppdater» (se åpent spørsmål i STATUS). *Endret i D6d: Lars ville ha
  oppdateringen, se under.*

## 2026-10-30 — VS Code-utvidelsen, D6d: rettinger etter kontroll

**Beslutning:**
- **Feil fra Canvas i utvidelsen (T-A, B1):** bare «HTTP nnn» (fra kjernens «Canvas API-feil
  (nnn) på <url>», uten URL-en) eller en nettverksfeil (`TypeError` fra `fetch`, tokenet vasket
  bort) vises. Alt annet blir «?». Det gjelder `canvasFeil`/`tryggDetalj` i
  `vscode/src/oppsett.mjs`, brukt i `panel-vindu.js` (henting på nytt), `sendefeil` og
  `feiltekst` i `bla-vindu.js`. `src/canvas.js` endres ikke, så CLI-et er som før.
- **Karakterfeltet** avviser også usynlige tegn: U+061C, U+200B–U+200F, U+2028–U+202F,
  U+2060–U+206F og U+FEFF.
- **Treet etter sending (B2, Lars 2026-10-30: ja):** etter en vellykket sending kaller panelet
  `vedSendt({ kursId, oppgaveId, userId, karakter, status })` (karakter og status fra
  `etterSending`). `extension.js` kobler den til `karakterSatt` i `bla-vindu.js`. Der får
  innleveringen i minnet og noden i treet `currentGrade` og `workflowState` (`medNyKarakter`),
  description beregnes på nytt, og `onDidChangeTreeData` fyres for noden. Dette skjer også når
  læreren har byttet elev eller lukket panelet under PUT-kallet. Når samme elev åpnes på nytt,
  bindes den nye karakteren, så det kommer ingen falsk «karakteren er endret». Description
  viser nå også nåværende karakter når den finnes (`vurdert (nåværende: A)`, felles
  `innleveringsbeskrivelse` i `bla.mjs`). Alt skjer bare i minnet (T11). Tallene «klare til
  retting» på oppgave-, modul- og kursnivå oppdateres ikke før «Oppdater».
- **Lars 2026-10-30, ellers som før:** skjemaet beholdes ved ny lenke, send-knappen låses ikke,
  og de ubrukte tekstene (`vscPanelSendNotYet`, `vscPanelRepoChanged`) blir stående.

**Begrunnelse:** svarer Canvas 200 med ugyldig JSON, siterer V8 en bit av svaret i
`SyntaxError`-meldingen, og svaret på innleveringer inneholder `body`
(`tests/vscode-canvasfeil.test.js` viser dette). Usynlige tegn ville gjort at modalen ikke viser
nøyaktig det som sendes.

**Forkastede alternativer:**
- Å fange JSON-feilen i `apiGetAll`: det endrer CLI-et, som ikke var en del av oppgaven.
- Å svarteliste `SyntaxError`: en hviteliste står seg også mot feiltyper vi ikke har sett.
- At panelet endrer trenodene direkte: da ville panelet og treet vært tett koblet. Med en
  callback vet panelet ingenting om treet.
- Å hente hele oppgaven på nytt etter sending: det gir et ekstra Canvas-kall og nye node-id-er,
  så et åpent panel med den gamle noden kunne ikke lenger bindes fra treet.

## 2026-10-30 — VS Code-utvidelsen, D7: README, versjon 0.1.0, release-check med SHA-256, audit

**Beslutning:**
- **D7a, README for lærere** (`vscode/README.md`, committet som `8ab8d09`): bare
  dokumentasjon, gjennomgått mot koden. Installasjon fra `.vsix` med SHA-256-sjekk
  (`sha256sum`, `shasum -a 256`, `Get-FileHash`), tokenene og hvordan de slettes, tillit (T9e),
  KI-assistenter (T15), Local History (T11), personvern og kjente begrensninger. Rot-`README.md`
  har ett avsnitt om utvidelsen.
- **D7b, klargjøring for utgivelse** (`3d3e786`): versjon `0.1.0` i `vscode/package.json`;
  «Under utvikling» står i `description` og øverst i README til T1-V (test mot ekte Canvas) er
  gjort. `vscode/CHANGELOG.md` følger med i `.vsix`. `npm run release-check` i `vscode/`
  (`scripts/release-check.mjs`, spawn med argumentliste uten shell, npm startes som
  `node $npm_execpath`, stopper ved første feil): `npm ci --ignore-scripts` →
  `npm audit --audit-level=moderate` for hele treet, også devDependencies → bygg →
  `vsce package` → pakkesjekken (T14a) → SHA-256 av den faktiske `.vsix`-fila til
  `canvas-clone-vscode-<versjon>.vsix.sha256` i formatet `sha256sum -c` godtar
  (`scripts/skriv-sjekksum.mjs`, ren logikk i `scripts/sjekksum.mjs`, `*.vsix.sha256` i
  `.gitignore`). Rot-`release-check` = `release-check:cli` (uendret) + `npm test` +
  `release-check:vscode`. VS Code-testene (xvfb) er ikke med, fordi de krever skjerm.
- **D7c, audit-funnene i `vscode/`** (alle i devDependencies; bundelen har ingen
  runtime-avhengigheter):
  - `npm audit fix` uten `--force`: `@azure/identity` 4.14.0 → 4.14.1 og `@azure/msal-node`
    6.0.1 → 7.1.2 (via `@vscode/vsce`). Bare låsefila endret.
  - `overrides` i `vscode/package.json`: `{"@vscode/test-cli": {"mocha": "$mocha"}}`.
    `@vscode/test-cli` 0.0.15 krever `mocha ^11.7.6`, og mocha 11 drar inn sårbare `diff` 7 og
    `serialize-javascript` 6. Med overriden bruker den samme `mocha` 12.0.3 som vår egen
    devDependency (`diff` 9.0.0, `serialize-javascript` 7.1.4). `$mocha` gjør at overriden
    følger vår egen `mocha`-versjon, så de ikke kan gli fra hverandre.
  - Resultat: `npm audit` 0 sårbarheter (før 6: 2 low, 1 moderate, 3 high), release-check grønn
    til ende, alle VS Code-testene grønne (22/21/24/10 og 9), `dist/extension.js` byte-identisk.
    Det trengtes ikke noe unntak i release-check.
- **Lars' avgjørelser (2026-10-30):** (1) `npm audit fix` uten `--force` for azure-kjeden, og
  `overrides` for kjeden under `@vscode/test-cli` hvis VS Code-testene fortsatt er grønne; ellers et
  smalt, synlig unntak som bare gjelder de kjente advisory-ene for testing, aldri et generelt
  «hopp over audit»-flagg. (2) Versjon 0.1.0 er riktig. (3) «Under utvikling» står til T1-V er
  gjort. (4) Røyktesten som leser versjonen fra `package.json` (i stedet for hardkodet `0.0.1`)
  er godtatt.

**Begrunnelse:** T14/T14a: den som deler `.vsix`-fila skal kunne bevise hva som ble delt
(SHA-256 av nøyaktig den fila), og byggverktøyene er det som faktisk kjører og lager pakken, så
audit gjelder hele treet i `vscode/`, ikke bare runtime som i CLI-et. `0.1.0` signaliserer en
første, avgrenset versjon. Overriden løser funnene uten å bytte ut testverktøyet og uten nye
pakker: vi hadde allerede `mocha` 12 i treet.

**Forkastede alternativer:**
- `npm audit fix --force`: ville nedgradert `@vscode/test-cli` til 0.0.11 (breaking).
- `npm audit --omit=dev` i `vscode/`: ville skjult funn i verktøyene som bygger og pakker
  utvidelsen.
- Et generelt flagg for å hoppe over audit, eller å senke `--audit-level`: ville også sluppet
  gjennom fremtidige funn. Et smalt unntak (bare kjente advisory-ID-er, med varsel) var
  reserveplanen, men trengtes ikke.
- Overrides direkte på `diff`/`serialize-javascript` under mocha 11: krysser hovedversjoner som
  mocha 11 ikke er laget for; å løfte hele mocha til samme versjon som vi allerede tester med er
  enklere og testet.
- Å ta VS Code-testene (xvfb) inn i release-check: de krever skjerm og ville gjort
  release-check plattformavhengig; de kjøres for seg (se README).

**Tillegg (Lars 2026-10-30):** `release-check` i `vscode/` stopper nå først hvis
`git status --porcelain` ikke er tom (forslag fra `leveranse-kritiker`), slik at `.vsix`-fila
bare bygges fra committet kode. Ignorerte filer (`.vsix`, `.sha256`, `node_modules`) stopper
ikke. Prosjektets `CLAUDE.md` har fått regelen om `overrides` i `vscode/` og ny beskrivelse av
`release-check` (godkjent av Lars).

## 2026-10-30 — VS Code-utvidelsen, D8-GUI: nåværende karakter i bekreftelsen, egen beholder i Activity Bar

**Bakgrunn:** Lars testet mot ekte Canvas (2026-10-30) og ba om (1) at bekreftelsen alltid viser
gammel karakter når den overskrives, og (2) et eget ikon i sidemenyen i stedet for visningen
nederst i Utforskeren («som Claude eller Live Share»).

**Beslutning:**
1. Den modale bekreftelsen viser «Nåværende karakter: X» øverst når den ferske innleveringen
   (hentet rett før modalen) har en karakter; ellers ingen linje. Advarselen ved endret karakter
   siden visning er uendret og står nederst; begge bygger på samme ferske verdi. Øverst fordi
   tilbakemeldingen (opptil 500 tegn) ellers skyver linjen ut av syne. Karakteren er Canvas sitt
   `grade`, ikke `body` (T-A uendret). Ny tekst `vscPanelConfirmCurrentGrade`; CLI-et og
   `gradeConfirmSummary` er uendret.
2. Trevisningen `canvasClone.tre` er flyttet fra `views.explorer` til en egen
   `viewsContainers.activitybar`-beholder (`canvasClone`, «Canvas Clone») med samme view-id,
   `when` og menyer. Ikonet `media/canvas-clone.svg` er egenlaget og monokromt (24×24,
   `currentColor`), og er den eneste nye fila i `.vsix`; den står i hvitelisten i både
   `.vscodeignore` og `check-package.mjs` (også som påkrevd) (T14/T14a).
3. Versjon 0.1.1 (Lars 2026-10-30: ja til alle åpne spørsmål — ikonmotivet, bare Activity Bar,
   linjen øverst, 0.1.1, push).

**Forkastede alternativer:** visningen både i Utforskeren og i Activity Bar (én plass er
enklere; læreren kan selv dra den); linjen ved «Ny karakter» i oppsummeringen (krever endring i
teksten som deles med CLI-et).

## 2026-11-04 — VS Code-utvidelsen 0.2.0: lenke til elevens GitHub Pages

**Bakgrunn:** Lars (2026-11-04): «jeg trenger at det blir linket til gh pages der deltakerne har
lagt til det». Lenke i trevisningen og karakterpanelet, åpnes i nettleseren. Tilsynets
vurdering 2026-11-04 (P2–P9) og Lars' svar (T15 utvidet; hint fra innleveringen droppes; sjekk
bare for eleven læreren velger) ligger i dotfiles (`tilsynet/org/risikovurderinger.md`,
`verkstedet/org/jobblogg.md`).

**Beslutning:**
1. **Sjekk ved valg, ikke for hele oppgaven.** Uautentisert `GET
   https://api.github.com/repos/{eier}/{repo}` bare når en innleveringsnode velges i
   trevisningen (`onDidChangeSelection`) og når panelet bindes. Én gang per eier/repo (store/små
   bokstaver likt), høyst 2 samtidig. Grunn: 60 kall/time per IP uten token, og skolens IP er
   delt.
2. **Ingen token, ingen pålogging** (P4, T18-tanken): ingen `Authorization`, ingen
   `GITHUB_TOKEN`/`gh`/`authentication.getSession`; fast `User-Agent: canvas-clone-vscode`,
   `redirect: "manual"`. Bare 200 med `has_pages` som boolean og 404 tolkes; alt annet (301,
   5xx, nettverk, rar JSON) er «ikke sjekket». `html_url`/`cname` brukes aldri.
3. **Tre tilstander:** `has_pages === true` → «bekreftet» (`· Pages`); `false`/404 → ingen lenke;
   alt annet, også «ikke sjekket ennå» → gjettet lenke merket «ikke sjekket». Også feil (301,
   5xx, nettverk) huskes til «Oppdater», så samme elev ikke gir nye kall ved hvert klikk.
4. **Rate limit:** 429, eller 403 med `x-ratelimit-remaining: 0` (og et 200-svar med
   `x-ratelimit-remaining: 0`), gir en sperre i minnet til `x-ratelimit-reset`, eller 60 min uten
   reset. Annen 403 (f.eks. repo sperret av GitHub) gir «ikke sjekket» bare for det repoet, ingen
   sperre (leveranse-kritiker 2026-11-04, rettingsrunde 1). «Oppdater fra Canvas» tømmer statusene, men løfter
   ikke sperren (Lars 2026-11-04).
5. **Bare i minnet** (P5): én `Map` per vindu (`lagPagesSjekk` i `vscode/src/pages.mjs`), aldri
   `cache.json`, `globalState`, `workspaceState` eller webview-state. `src/cache.js` er uendret.
6. **Ingen hint fra innleveringen:** bare `sub.repo`/`sub.owner` fra `extractRepo` brukes;
   `src/canvas.js` (`listSubmissions`) og `src/github.js` er uendret (Lars 2026-11-04, «2b»).
7. **Én URL-bygger og én åpner** (P2/P3): `pagesMal(eier, repo)` gir `<eier i små bokstaver>.github.io`
   og sti `/` (brukerside `eier/eier.github.io`) eller `/<repo>/` med repo-navnet slik det står
   (stien er følsom for store/små bokstaver, D0-notatet «Pages-funn»). `vscode/src/pages-vindu.js`
   er eneste sted med `openExternal`, og sjekker Uri-en (objekt og tekst) med `erGyldigPagesUri`
   rett før. Kommandoen `canvasClone.apnePages` tar bare node-objekter (`nodeFraArg` med
   typeliste), er skjult i paletten og har ingen `item.command` på noden. Webviewen sender bare
   `{ type: "apnePages", generasjon }`; eier/repo slås opp fra bindingen.
8. **Markeringen regnes ut i `treItem()`** fra statusen der og da, ikke lagret på noden, så
   `karakterSatt` og `klonOppgave` ikke sletter den. `contextValue` er `innlevering.pages` når
   det finnes en lenke; menyene for Klon/Sett karakter matcher begge.
9. **`fetch` slås opp ved hvert kall** (`(...a) => globalThis.fetch(...a)` i `extension.js`), så
   VS Code-testenes falske fetch brukes også om utvidelsen ble aktivert før testfilene ble lastet
   (kritiker 2026-11-04).
10. Bare VS Code; CLI-et og `bin/` er uendret. Versjon 0.2.0.

**Forkastede alternativer:** sjekke alle innleveringer når en oppgave åpnes (bruker opp
60/time); hint fra innleveringsteksten/URL-en (droppet av Lars); lagre status i `globalState`
(P5); `<a href>` i webviewen eller URL i meldingen (P3); `html_url` fra API-et (P2).

## 2026-11-04 — Release-check for `vscode/`: kjent unntak i `npm audit` (glob, minimatch)

**Bakgrunn:** `npm audit --audit-level=moderate` i `vscode/` (release-check steg 2) ble rød
2026-11-04 med 7 moderate funn fra to advisories: glob GHSA-3g3m-2fjr-6pw4 og minimatch
GHSA-g3hv-75wg-m249, via `@vscode/test-cli`, `mocha`, `c8`/`test-exclude` og `@vscode/vsce`.
Alle er devDependencies (byggverktøy og testkjører), ingen er i bundelen, og npm oppgir ingen
fiks (`fixAvailable: false`). Ikke innført av 0.2.0. Lars (2026-11-04): «3 godtar».

**Beslutning:**
1. Steg 2 kjører `npm audit --json` (`vscode/scripts/sjekk-audit.mjs`) og vurderer rapporten mot
   en eksplisitt tillatelsesliste i `vscode/scripts/audit.mjs`: bare de to advisoriene over, med
   pakkenavn og GHSA-id.
2. Release-check feiler fortsatt hvis det finnes en annen advisory på moderate eller høyere,
   hvis en tillatt advisory (eller en pakke den gjør sårbar) ligger i en ikke-dev-avhengighet
   (`dev: true` i `package-lock.json` for hver plassering npm oppgir), eller hvis rapporten ikke
   kan leses.
3. De godtatte skrives ut i loggen, og en tillatt advisory som ikke lenger er i rapporten meldes
   som «kan fjernes».
4. **Unntaket fjernes når oppstrøms fiks finnes** (fjern oppføringen i `TILLATT`).
5. CLI-ets `release-check:cli` (`npm audit --omit=dev --audit-level=moderate`) er uendret.
6. **Maksnivå `moderate` per oppføring** (Lars 2026-11-04, «1a», etter leveranse-kritiker
   runde 1): blir glob- eller minimatch-advisorien oppgradert til high, critical eller et ukjent
   nivå, stopper steg 2 med en melding om at unntaket må vurderes på nytt.
7. **Strammere formatsjekk** (Lars 2026-11-04, «2a»): steg 2 feiler i stedet for å slippe
   gjennom når `auditReportVersion` ikke er 2, når en oppføring på moderate eller høyere har
   `via` som ikke er en ikke-tom liste, når en tekstreferanse i `via` peker på en oppføring som
   ikke finnes, når `metadata.vulnerabilities` mangler, eller når antallet moderate/high/critical
   i `metadata.vulnerabilities` ikke stemmer med oppføringene i `vulnerabilities` (dekker også
   «metadata oppgir funn, men ingen oppføringer ble vurdert»).
8. **Unntaket vurderes på nytt ved hver release** (Lars 2026-11-04, «4 a»). `sjekk-audit.mjs`
   skriver en påminnelse i loggen når noe er godtatt etter unntaket.

**Forkastede alternativer:** `npm audit --omit=dev` i `vscode/` (alt der er dev, så sjekken ville
blitt tom; D7-beslutningen er å revidere hele treet); senke `--audit-level` til high (ville
skjult nye moderate funn); `npm audit fix --force` (bytter hovedversjoner av testverktøyene uten
fiks for disse advisoriene).

## 2026-11-05 — VS Code-utvidelsen 0.3.0: kommentartråden fra Canvas

**Bakgrunn:** Lars (2026-11-05): «vi trenger å kunne se kommentarer fra deltakere … målet er å
slippe å åpne canvas». Svar «1b 2a 3b 4b», «kjør på med alle forslagene» og (2026-11-06) «1-4 går
vi med dine anbefalinger, 5a». Tilsynets vurdering 2026-11-05 med tillegg (K1–K13) og planen
(`.claude/docs/PLAN-0.3.0-kommentarer.md`) ligger i dotfiles (`tilsynet/org/risikovurderinger.md`,
`verkstedet/org/jobblogg.md`). G0-funnene om Canvas-API-et står i
`.claude/docs/D0-vscode-verifisering.md`, «Kommentar-funn».

**Beslutning:**
1. **Ett kall per oppgave, med kommentarer.** Treet (og `klonOppgave` sin ferske henting) kaller
   `listSubmissions(…, { kommentarer: true })`, som legger til `&include[]=submission_comments`.
   Uten valget er URL og retur byte-like med før (CLI og T17). Bulk-kloning og panelets ferske
   henting før sending ber aldri om kommentarer. Quiz: aldri (Lars 2026-11-06).
2. **Hviteliste i `canvas.js`** (`tilKommentarer`, K2): `{ id, fraEleven, forfatternavn, tekst, tid,
   forsok, vedlegg: [{ filnavn, type }], media: { type } | null }`. Aldri `url`, `verifier`, `uuid`,
   `thumbnail_url`, `preview_url`, `avatar_image_url`, `author.html_url`, `media_comment.url`,
   ingen vedleggs-id, aldri `submission_html_comments`/`submission_history`. Kaster aldri;
   ikke-liste gir `null` («ikke hentet»). `fraEleven` = `author_id === user_id`.
3. **Innsnevret PUT-svar:** `gradeSubmission` gir bare `{ grade (når feltet finnes),
   workflow_state, kommentarer }` ut av `canvas.js`, bygget i egen `try` etter `res.json()`, så en
   vellykket PUT aldri meldes som feil. CLI-et leser ikke `submission`. Tråden fra PUT-svaret
   erstatter den gamle bare når den er en liste.
4. **1b-fallback:** feiler kallet med kommentarer (ikke 401/403, K12), hentes innleveringene én
   gang til uten; lykkes det, får oppgaven en info-rad med fast tekst og alle tråder er `null`.
   Statusen lagres per oppgave ved siden av innleveringene (overlever `karakterSatt` og
   `klonOppgave`, glemmes ved «Oppdater»).
5. **«nytt»** = siste melding (sortert på tid, så id, før avkorting) er fra eleven; svar fra
   annen lærer regnes som besvart. Ingenting lagres på disk. Merket er bare tall og faste ord
   (K10).
6. **Ny nodetype `ikkeLevert`:** elever med `unsubmitted` og minst én kommentar (også bare fra
   lærer) vises etter de leverte. Ikke i `KLONBARE`, ingen Pages-sjekk og aldri GitHub-kall (K13),
   aldri karakter (Lars 2026-11-06: bare lese og svare). Åpnes med kommandoen «Vis kommentarer»
   (bare inline på raden). `settKarakter`/`visKommentarer` har eksplisitte typelister
   (kritiker B1). Duplikatnavn (T1a) regnes over leverte og ikke-leverte med tråd.
7. **Panelet:** tråden er egen melding (`trad`) etter `vis` (også etter «klar»), med generasjon,
   uten ID-er/URL-er, de siste 100 meldingene og 4000 tegn per melding med faste merker; bygget
   med `createElement`/`textContent` og `dir="auto"`. CSP uendret.
8. **«Svar»** (`{ type: "svar", generasjon, tekst }`): samme «én om gangen» som karakteren; fersk
   henting uten kommentarer, `vurderFerskSvar` (avbryter bare ved tvetydig/borte; ikke levert og
   endret lenke sendes, endret lenke vises i bekreftelsen, Lars 3b), modal med navnet fra bundet
   user_id, generasjonen sjekkes etter modalen, PUT med bare `comment[text_comment]` (aldri
   `comment[attempt]`). `vurderFersk` for karakter er uendret (kritiker B4).
9. **Etter sending (kritiker B5):** egen `sendt`-melding `{ type, generasjon, felt, karakter,
   status }` med ferdige tekster, som tømmer bare feltet som ble sendt. Valgt fremfor «`vis` med
   samme generasjon beholder feltene», fordi `vis` da fortsatt alltid betyr «nytt, tomt skjema»
   (B4, også etter «klar»), og en `sendt` med feil generasjon ignoreres. Feltene låses i
   webviewen til svaret kommer. Ikke-HTTP-feil etter «Svar» gir «kan være sendt – Oppdater og
   sjekk tråden før du sender igjen» (akseptert risiko R-K6).
10. **«Åpne i Canvas» (K4 revidert):** én knapp per elev, `{ type: "apneCanvas", generasjon }`.
    URL-en bygges i `vscode/src/canvaslenke.mjs` fra lagret Canvas-origin og bindingens ID-er etter
    fast mal `/courses/:k/assignments/:a/submissions/:user_id` (ingen query), og sjekkes rett før
    åpning i `canvaslenke-vindu.js`. **Avvik fra K4s opprinnelige `nr` per vedlegg** (Lars «2a»,
    godtatt av tilsynet 2026-11-05): ingen URL fra Canvas-svaret brukes; vedlegg vises bare med
    filnavn. `openExternal` finnes bare i `canvaslenke-vindu.js` og `pages-vindu.js` (statisk test).
11. **K7 (T15):** ingen nye endepunkter, ingen fil-/media-API, ingen nedlasting eller forhåndsvisning
    av vedlegg i VS Code. Testenes hviteliste for nettkall (`erTillattKall` i
    `vsc-tests/hjelpere/falsk-canvas.js`, kopi i riggen) sjekker metode, sti og eksakt query.
12. **K9:** tråder bare i minnet; «Oppdater» viser panelets tråd som «ikke hentet», oppsett og
    sletting av token løser bindingen. Samme generasjon regnes som samme elev også når
    bindingsobjektet er byttet ut (ny karakter, glemt tråd), så en sending som pågår når «Oppdater»
    trykkes, ikke avbrytes som «annen elev».
13. Bare VS Code; `src/workflow.js` og `bin/` er uendret. Versjon 0.3.0.

**Forkastede alternativer:** egne kall per elev for tråden (mange kall, Lars svar 3); hele oppgaven
feiler når kommentarene ikke kan hentes (bryter Lars' svar 8); vedleggslenker fra Canvas
(`verifier`, K2/K4); SpeedGrader-URL (har query); `innerHTML`/`<a href>` i webviewen (K3); «nytt»
lagret på disk (Lars svar 1); karakter på ikke-leverte (Lars 2026-11-06); «Vis kommentarer» både
inline og ved høyreklikk (Lars 2026-11-06: ett sted).

## 2026-11-13 — Fritak i Canvas (0.4.0, G0): verifisert i kildekode (master), ikke i skyversjon

**Bakgrunn:** Planen for 0.4.0 (`.claude/docs/PLAN-0.4.0-oppgavetekst-fritak.md`, v2 med
rettelser godkjent av Lars 2026-11-13) lar utvidelsen sette complete/incomplete/fritatt.
Tilsynets O5 krever at det som ikke er verifisert, noteres her, og at kildefunnene merkes
«verifisert i kildekode (master), ikke i skyversjon». Funnene med kilder står i
`.claude/docs/D0-vscode-verifisering.md`, «Fritak-funn».

**Verifisert i kildekode (master), ikke i skyversjon:** `excuse=true` + karakter i samme PUT → 400 (`excuse=false` + karakter lov);
fritatt fjerner karakteren; karakter uten `excuse` fjerner fritaket; bare kommentar lar fritaket
stå; ingen sperre mot fritak på ikke-levert; «complete» gir full score også på poengoppgaver
(API-dokumentasjonen).

**Antatt, bekreftes i D8 (for 0.3.0 og 0.4.0 samlet, Lars 9b):**
- skyversjonen oppfører seg som master på punktene over;
- `submitted_at` er `null` for «graded uten innlevering» (on_paper/none med karakter) — grunnlaget for `erLevert` (G3);
- Canvas leser `submission[excuse]=false` som boolsk usann, så `posted_grade` + `excuse=false` godtas (ellers gir all karaktersetting fra utvidelsen 400) — sjekkes i D8;
- `workflow_state`/`submitted_at` for fritatt ikke-levert (`submitted_at: null` forutsatt);
- kommentar sammen med `excuse` virker og lar fritaket stå;
- `submitted_at` settes på alle medlemmer ved gruppeinnlevering — ellers sperres fritatt også på
  individuelt vurderte gruppeoppgaver (tilsynets O5 utvidet);
- betydningen av `grade_group_students_individually`, og at `excused` alltid følger med;
- totalkarakteren endres som forventet ved fritatt på ikke-levert poeng-/bokstavoppgave og på elev
  med «graded» uten innlevering.

Designbeslutningene som bygger på dette (`excuse=false` bare sammen med `posted_grade`, matrisen,
`erLevert`, gruppesperre m.m.) føres inn her i G6.

## 2026-11-13 — VS Code-utvidelsen 0.4.0: oppgavetekst, oppgaveknapp, vurdering og fritak (G1a–G6)

**Bakgrunn:** Lars (2026-11-13): oppgaveteksten i utvidelsen, en knapp for oppgavesiden i Canvas og
karaktersetting med nedtrekksmeny «complete/incomplete/fritatt». Plan v2 med rettelser
(`.claude/docs/PLAN-0.4.0-oppgavetekst-fritak.md`), Lars' svar der og i `verkstedet/org/jobblogg.md`
(dotfiles), og tilsynets punkt a med to tillegg (O1–O12, `tilsynet/org/risikovurderinger.md`).
Kildefunnene om fritak (O5) står i oppføringen over (G0) og i D0-notatet, «Fritak-funn»:
**verifisert i kildekode (master), ikke i skyversjon**; det antatte bekreftes i D8.

**Beslutning:**
1. **Egen tokenizer (`src/oppgavetekst.js`, G1a; O1/O2/O7).** Ingen parser som avhengighet, ingen
   `DOMParser` i webviewen. `tilOppgavetekst(html)` gir en fast modell (overskrift, avsnitt, liste,
   sitat, kode; biter med fet/kursiv) eller fast status (`tom`, `for_stor`, `feil` — `feil` beholdt
   etter Lars «2a»). Kaster aldri. Ingen attributter kopieres, unntatt `alt` på `img` som tekst.
   Grenser: 2 MB rå, 200 kB ferdig tekst, 2000 blokker; nesting i liste/sitat flates ut til nivå 10.
2. **O2-rørledningen, rekkefølgen er et krav:** 1) dekode entiteter; 2) fjerne NUL, C0/C1, bidi- og
   usynlige tegn (også resten av `\p{Cf}`); 3–4) URL-filter på sammenslått tekst per blokk (på tvers
   av biter) og separat på `alt`, på teksten etter NFKC (U+3002/U+FF61 som punktum); treff erstatter
   hele ordet med «[lenke]»; 5) sikkerhetsnett per utgående streng (`verifier`, `://`, `www.`,
   `/files/\d` → «[lenke]»). Testene teller nettet (0 på vaktposter og fuzz) og kjører hvert ledd
   alene (`utenSikkerhetsnett`/`utenUrlFilter`, bare testkroker; produksjonen kaller med ett
   argument, statisk test). Alle kvadratiske trim/regex-steder er erstattet med lineære.
3. **Hva URL-filteret tar (Lars 3a, 2a/1a, tilsynets O2 presisert):**
   - Rent vertsnavn (`vg.no`, `index.html`, `Node.js`) står som tekst. `/`, `@` eller `\` rett etter
     verten, eller `@` foran, gir «[lenke]». **Lars 1a:** `?`, `#` og `:` rett etter en vert gir
     «[lenke]» bare når noe følger etter tegnet (`Node.js?`, `index.html:`, `vert.no#` står;
     `vert.no?token=x`, `vert.no:8080`, `vert.no#x` blir «[lenke]»).
   - `//`, `\\`, `:` eller `:/` foran en vert gir «[lenke]» (`//vert.no`, `http:vert.no`). `\` alene
     foran står (Windows-stier).
   - **`Node.js:18` blir «[lenke]»** (vert + `:` + innhold), og **«verifier» i vanlig tekst blir
     «[lenke]»** (hele ordet). Akseptert: det er strengere enn nødvendig, ikke en lekkasje.
   - **Heltalls-IP** (2^24–2^32−1) regnes som vert bare med `//`, `\\`, `:` eller `:/` foran
     (Lars «a»), så matte som `100000000/3` står. Følgelig står også `@2130706433` og
     `2130706433:80/x` uten slikt prefiks. `[IPv6]` regnes som vert.
4. **Valg i tokenizeren som ikke sto i planen (G1a):**
   - `iframe` behandles som rå tekst: alt fram til `</iframe` hoppes over, og det vises
     «[innebygd innhold]».
   - Innholdet i `video`, `audio` og `object` fjernes (med nesting), og det vises
     «[innebygd innhold]». `svg` fjernes uten merke, `math` blir «[formel]».
   - En overskrift inne i en liste (eller et sitat) blir vanlig tekst i punktet, med linjeskift.
   - En `h1`–`h6` som ikke lukkes, gjør resten av teksten til overskrift på samme nivå (til neste
     avslutning). Bare visning; ingen sikkerhetsbetydning.
5. **`hentOppgave` og `apiGetEn` (G1b; O8/O9):** én `GET /api/v1/courses/:k/assignments/:a` gir
   `{ gradingType, submissionTypes, gruppeSamlet, gruppeoppgave, tekst }`. `description` forlater
   aldri funksjonen (bare som `tilOppgavetekst`-modell); `html_url` leses aldri. `apiGetEn` gir fast
   melding «ugyldig svar fra Canvas (HTTP nnn)» ved feil i `res.json()`, aldri `err.message`.
   `listTeacherCoursesWithAssignments` og `cache.json` er uendret (ingen `gradingType` i cache).
   Eneste nye endepunkt i 0.4.0.
6. **`excuse` i `gradeSubmission` og PUT-ene fra panelet (G1b/G5; O5, rettelse 1 og 5):**
   - `excuse:true` → bare `submission[excuse]=true` (+ evt. kommentar); karakter sammen med
     `excuse:true` kaster. `excuse:false` sendes **bare sammen med `posted_grade`**, og kaster uten
     karakter. Uten `excuse` er PUT-en byte-lik med før (CLI-et, T17).
   - Karakter fra panelet (menyvalg complete/incomplete og fri karakter) sendes med
     **`excuse=false` eksplisitt**, så fritaket fjernes synlig og bevisst (Canvas fjerner det også
     uten). Bekreftelsen sier det når eleven er fritatt.
   - **Bare kommentar sender aldri `excuse`** (fri tilbakemelding uten karakter, og «Svar»):
     fritaket står.
   - **Ved gruppe vurdert samlet sendes aldri `excuse`** (rettelse 5): fri karakter gir samme PUT
     som i 0.3.0. `vurderingArgumenter` kaster ved gruppe vurdert samlet som siste sperre.
   - **`external_tool`-fritekst sender `excuse=false`** som annen fri karakter: `external_tool`
     regnes som quiz-lignende i matrisen (O11), men er ikke klassisk quiz og kan bindes som i
     0.3.0; da gjelder samme regel som for annen karakter. Testtittelen i
     `karakterpanel.vsctest.js` (O11) sier nå «som 0.4.0 (karakter + excuse=false)» i stedet for
     «som 0.3.0».
7. **`erLevert` og `submittedAt` (G3; O4 revidert, kritiker B1, rettelse 2):** én definisjon i
   `vscode/src/levert.mjs`: levert ⇔ `submittedAt` er en ikke-tom streng. `null` = ikke levert;
   `undefined` kaster (glemt `{ levertOgFritak: true }`). Ingen reserveregel via `workflowState`.
   Brukes av treet, bindingen, de ferske sjekkene og matrisen. `listSubmissions(…,
   { levertOgFritak: true })` legger til `submittedAt` og `excused`; uten valget er retur og URL
   byte-like. Før kloning filtrerer utvidelsen `subs.filter(erLevert)` (bulk og én oppgave), så
   treet og QuickPick teller likt; `splitSubmissions` i `src/workflow.js` er urørt (T17).
   «graded» uten innlevering havner derfor under «Ikke levert», klones ikke og står ikke i
   `uten_lenke.txt` i VS Code (CLI-et uendret).
8. **Tre mot kloning ved `submitted_at` satt og `workflow_state: "unsubmitted"`** (leveranse-kritiker
   G3, ansett som usannsynlig fra Canvas): treet viser eleven som levert (`erLevert`), men
   `splitSubmissions`/`selectForBulk` (urørt) tar den ikke med, så den klones ikke. Akseptert;
   rettes ikke uten at D8 viser at tilstanden finnes.
9. **«Ikke levert (N)» (G3; O6 med avvik, Lars 2b/2a):** sammenfoldet gruppe på alle typer unntatt
   quiz-lignende, med `ikke levert`, `ikke levert · fritatt` eller `ikke levert · <karakter>` (aldri
   kommentartekst), ugjennomsiktig `TreeItem.id`. **Avvik fra tilsynets opprinnelige O6** (bare
   pass_fail, ingen karakter): Lars' valg, godtatt av tilsynet i tillegg 2. Én kommando på radene
   («Åpne i karakterpanelet», samme ID som 0.3.0 sin «Vis kommentarer»).
10. **Valideringsmatrisen (`vscode/src/vurderingsregler.mjs`, G5; O4 revidert, Lars 1a/2a/3a/«a»):**
    extension host avgjør på fersk oppgave (`hentOppgave`) og fersk innlevering
    (`listSubmissions`), hentet rett før modalen i egen `try`; feil gir avbrudd, aldri reserve.
    pass_fail: complete/incomplete/fritatt; poeng/bokstav levert: fri karakter; poeng/bokstav ikke
    levert: bare fritatt (kan bare angres i Canvas); quiz-lignende: ingen nye handlinger; gruppe
    vurdert samlet: meny og fritatt sperret med fast tekst; allerede fritatt: fritatt avvist.
    Webviewen får bare et hint regnet med de samme reglene.
11. **Manglende gruppefelt regnes som gruppe** (tilsynet, tillegg 2): `gruppeSamlet !== false` og
    `gruppeoppgave !== false` — bare et eksplisitt `false` er «ikke gruppe». Ukjent svar fra Canvas
    gir altså sperre, ikke åpning. `GRUPPE_FRITAK_SPERRET = true` sperrer fritatt også på
    individuelt vurderte gruppeoppgaver til D8 har bekreftet `submitted_at` for alle medlemmer
    (O5 utvidet). Den sperren har egen grunn `gruppe_d8` og egen tekst («Fritatt er sperret på
    gruppeoppgaver til det er sjekket mot Canvas.»), ikke «Gruppen vurderes samlet»
    (leveranse-kritiker G6). Skjemaet låses ikke med tekst når andre valg står (complete/incomplete
    eller fri karakter); teksten vises bare når ingenting annet er mulig, og som feilmelding.
12. **`type_endret` mot vist hint:** `vurderFerskVurdering` sammenligner oppgaven slik panelet viste
    den (fra vinduets minne-`Map`) med den ferske (`oppgaveEndret`: vurderingstype, quiz-status,
    samlet-status og gruppe-status). Er noe endret, avbrytes sendingen (`type_endret`) i stedet for
    å vurdere på nytt med fersk type, fordi læreren har sett et annet skjema enn det som ville blitt
    sendt. Overgangen individuelt vurdert ↔ samlet er låst med egen test (G6). Endret
    oppgavetekst eller innleveringstype ellers teller ikke.
13. **«Svar» går bevisst utenom matrisen:** bare kommentar endrer ikke vurdering eller fritak, så
    «Svar» følger 0.3.0-regelen (`vurderFerskSvar`: avbryt bare ved tvetydig/borte) på alle typer,
    også quiz-lignende og grupper. Det sender aldri `excuse`.
14. **Falsk Canvas `standardPut` (testene) oppfører seg som master:** `excuse=true` + karakter → 400;
    fritatt nuller karakter og score; karakter (med eller uten `excuse=false`) fjerner fritaket;
    bare kommentar lar fritaket stå; `submitted_at` beholdes; `workflow_state` blir `graded` bare ved
    karakter. `erTillattKall` sjekker også PUT-body (bare tre felt, `excuse` ∈ {true,false}, aldri
    `excuse=true` med karakter, karakter alltid med `excuse=false` unntatt gruppe vurdert samlet,
    aldri `excuse` ved gruppe vurdert samlet). Riggkopien i `provekjoring.mjs` er lik (test).
15. **Oppgavetekst i panelet (G4):** minne-`Map` «k:a» bare ved suksess, samtidige kall slås sammen,
    melding bare til gjeldende generasjon og «k:a»; «Oppdater» glemmer teksten og typen
    (`ikke_hentet`, K9), og skjemaet er låst til typen er kjent og ved feil. Visningen bygges med
    `createElement` (bare navn fra fast tabell) og `textContent`; CSP uendret.
16. **Oppgaveknappen (G2; O3):** fast mal `/courses/\d+/assignments/\d+`; valideringen godtar
    nøyaktig de to ankrede malene (oppgave og innlevering). **G2: tom `?` og tom `#` avvises**
    (`erGyldigCanvasUri`), også for 0.3.0-innleveringsmalen — bare strengere. `openExternal`-lista
    er uendret.
17. Versjon 0.4.0 i `vscode/package.json` og låsefila. `bin/` og `src/workflow.js` er urørt; av
    `src/` er `canvas.js` endret additivt, `oppgavetekst.js` ny og `strings.js` utvidet (to ubrukte
    strenger fra D6 fjernet i G6).

**Forkastede alternativer:** parser som devDependency; `description` fra oppgavelista eller i
`cache.json`; `html_url`; `DOMParser`/`innerHTML` i webviewen; reserveregel i `erLevert`
(skjuler fiksturer uten `submitted_at`); endre `splitSubmissions` (T17); kloning etter
`workflowState` (treet og QuickPick ville telt ulikt); `excused`/`submittedAt` alltid i
`listSubmissions` (bryter CLI-testenes `deepEqual`); `gradingType` i cache; `valg:""`; to
kommandoer på `ikkeLevert`; utvide `vurderFersk` (B4); avvise dyp nesting; `excuse=false` alene
ved bare kommentar (ville fjernet fritaket uten å si fra, kritiker på plan v2).

## 2026-12-09 — Kommentartekst til og fra Canvas (VS Code 0.4.1, CLI 1.0.1)

**Problem (Lars 2026-12-09):** SpeedGrader (RCE i kommentarer) tolker `comment[text_comment]` som
HTML, så en uavsluttet `<h1>`/`<h3>` i en tilbakemelding gjør resten av teksten til overskrift, og
Canvas gjør `ord.ord` (`readme.md`, `test.js`) om til lenker. Ingen Canvas-innstilling slår dette
av. Tilsynets punkt a (H1–H8) og kritikerens funn ligger i dotfiles-loggene; Lars' svar er tatt inn
under.

1. **Escaping ett sted (H1):** ny ren modul `src/kommentartekst.js`. `tilCanvasKommentar` kalles
   bare i `gradeSubmission`, rett før `comment[text_comment]`. Alle sendeveier (CLI interaktivt og
   med flagg, panelets skjema og meny, «Svar») sender rå tekst dit, og bekreftelsen/oppsummeringen
   viser originalen. `&`, `<`, `>` escapes i én gjennomgang overalt, også inne i backticks og URL-er.
   `posted_grade` og `excuse` er byte-like.
2. **U+200B mot auto-lenking:** satt inn på rå tekst (før escaping) rett etter et punktum foran en
   **bokstav** (`\p{L}`), med én lineær regex. Unntak, som egne alternativer som beholdes urørt:
   `https?://` til første mellomrom (ekte lenker virker), kode i enkle backticks på én linje og
   ```` ``` ````-blokker (lat, til neste ```` ``` ````). Ikke foran sifre (`1.5`, `0.4.1`, `kl.10`).
   Lars 2026-12-09: «Spar kode i `backticks`» (kritikerens B1: kopiert kode som `console.log` ble
   ødelagt); `www.vg.no` blir ikke lenger lenke («Greit»); usynlig tegn «Ja, greit». Ubalansert
   backtick beskytter ingenting etter seg (dokumentert i README-ene); enkle spenn går ikke over
   linjeskift, så et feilskrevet apostrof bare rammer sin egen linje.
   **Prisen for B1:** tekst i backticks (f.eks. `` `readme.md` ``) får ikke U+200B og kan derfor
   trolig fortsatt bli lenke i SpeedGrader (dokumentert i README-ene; eget punkt i H5).
   **Kjente kanttilfeller:** doble backticks (``` ``x.y`` ```) beskytter ikke (``` `` ``` leses som et
   tomt spenn, så `x.y` får U+200B); e-postadresser (`ola@skole.no`) får U+200B og blir derfor
   trolig ikke lenker; URL-alternativet går til første mellomrom, så i `https://x.no,readme.md`
   får `readme.md` ikke U+200B.
3. **Dekoding bare ved visning (H2, H3):** `fraCanvasKommentar` (én regex for `&lt;|&gt;|&amp;`, én
   gjennomgang, ingen løkke, ingen DOM; deretter bare U+200B rett etter punktum) kalles i
   `tradModell` (`vscode/src/panel.mjs`) før avkortingen på 4000 tegn, for alle kommentarer med
   `fraEleven !== true`. Det omfatter lærere, men også medelever (fagfellevurdering) og kolleger —
   godtatt av tilsynet som kjent begrensning; står i `vscode/README.md`. Elevens egne kommentarer
   vises uendret. `tilKommentarer`/`frysKommentarer`, webview, CSP og den statiske sink-testen er
   uendret; teksten settes fortsatt med `textContent`.
4. **R-H5 (antakelse, ikke verifisert):** Canvas lagrer og returnerer `comment` slik den ble sendt.
   Falsk Canvas i testene gjør det samme, så rundturtestene koder inn antakelsen. H5-sjekklisten i
   `STATUS.md` er blokkerende før deling/push. Avvik justeres i `src/kommentartekst.js` alene
   (Canvas dekoder selv → dropp entitetsdekodingen; fjerner U+200B → ingen endring; `readme.<U+200B>md`
   blir fortsatt lenke → prøv U+2060, ellers spør Lars om lenkefiksen skal droppes og bare
   HTML-rettingen beholdes; saniterer tagger → revurder med tilsynet).
5. **Bevisst brudd på T17 (H6)** for kommentarfeltet: CLI-ets PUT endres for tekst med `&`, `<`, `>`
   eller punktum foran bokstav. Eksisterende tester var ikke berørt; nye tester låser formen.
6. **K6/H7:** verken rå eller escapet tekst skrives til OutputChannel eller feilmeldinger (test med
   vaktpost i panelet).
7. **O12 (tilsynet 2026-11-13) lukket:** `whoAmI` gir `detail: "HTTP nnn"` ved ugyldig JSON (ikke
   `errInvalidCanvasResponse`: `whoAmI` kjenner ikke språket, og detaljen settes inn i en tekst som
   allerede er på riktig språk). `apiGetAll` har try/catch rundt `res.json()` og kaster
   `errInvalidCanvasResponse(status)` også når siden ikke er en liste (F5; før ga `results.push(...page)`
   en TypeError som `canvasFeil` tolket som nettverksfeil). Ingen nye strenger. I utvidelsen blir
   den faste meldingen fra `apiGetAll` til «?» i `canvasFeil` (uendret filter).
8. **F4 (Lars 2026-12-09: «Ja, si «sendt»»):** svarer Canvas 2xx på PUT, men svaret kan ikke leses
   som JSON, gir `gradeSubmission` `{ ok: true, submission: { kommentarer: null } }`. Kallstedene
   regner det som sendt (CLI: suksess; panelet: tråden beholdes som før, «Oppdater» laster den på
   nytt). Panel og tre beholder da også gammel status (og karakter, når bare kommentar ble sendt;
   ellers karakteren som ble sendt) til «Oppdater». Før: «feil (…)» og fare for dobbel kommentar.
9. Versjoner: `vscode/` 0.4.1, CLI (rot) 1.0.1 (CLI-ets sending og feiltekst endres). Ingen ny
   avhengighet, ingen ny streng, ingen endring i `CLAUDE.md`. E-post/Innboks og Canvas Student-appen
   kan vise entitetene (`&lt;`); Lars 2026-12-09: «Canvas-siden holder».

**Forkastede alternativer:** escaping per kallsted; `he`-biblioteket; `DOMParser`/`innerHTML` for
dekoding; dekoding i `tilKommentarer`; `submission_html_comments`; U+2024 i stedet for punktum;
U+200B også i URL-er; lengdegrense for U+200B (tilsynet godtok å droppe den: lineær regex og
eksisterende grenser holder, ytelsestest på ~100 000 tegn beholdes); fuzz (erstattet av
kanttilfelle-tabell); å rette allerede sendte kommentarer.
