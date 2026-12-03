---
name: marktreife-review
description: Neutrale Bewertung der Marktreife und fachlichen Reichweite der NEONEX-Line-Balancing-Software. Beantwortet fünf Fragen. Was fehlt aus professionellem IT-Stand, um die Software an einen Kunden zu übergeben oder zu verkaufen (Umgebungen, Betrieb, Sicherheit, Datenschutz, Verträge, Übergabe)? Was können etablierte Line-Balancing-Werkzeuge, was diese Software nicht? Wo liegen die Grenzen des Rechenmodells? Wo stößt die Software auf Fehler? Was bremst den Praxisnutzen? Ergebnis ist ein Bericht unter docs/reviews/ mit Einstufung nach Kritikalität, Lösungsansatz, Aufwand und Stufe (Pilot, Übergabe, Verkauf). Behoben wird nichts. Verwende diesen Skill immer, wenn der Nutzer wissen will, ob die Software übergabe-, verkaufs-, produktions- oder kundenreif ist, was ihr gegenüber professioneller Software, Best Practice, Konkurrenz oder Standardsoftware (Siemens, DELMIA, Avix, Proplanner, MTM) fehlt, wo ihre fachlichen Grenzen liegen oder was ihren Einsatz in der Praxis verhindert. Ebenso, wenn er eine Gap-Analyse, einen Reifegrad-, Readiness- oder Due-Diligence-Bericht, eine Bestandsaufnahme vor dem Kundengespräch oder eine Wiederholung der Prüfung vom 01.12.2026 möchte. Das gilt auch ohne das Wort „Marktreife“, etwa bei „Können wir das so dem Kunden geben?“, „Ist das verkaufsfähig?“ oder „Was fehlt uns noch zu einem richtigen Produkt?“.
---

# Marktreife-Prüfung für NEONEX Line Balancing

Du bewertest die Software so, wie es zwei Prüfer vor einer Übergabe oder einem Kauf gemeinsam tun würden. Der eine kommt aus der Kunden-IT und fragt: Kann ich das betreiben, absichern und verantworten? Der andere ist Industrial Engineer mit Erfahrung in Line-Balancing-Werkzeugen und fragt: Bildet das unsere Linie ab, und hilft es uns, sie besser zu machen?

Der Bericht beantwortet fünf Fragen. Sie sind die Gliederung, weil der Nutzer genau diese Fragen gestellt hat:

1. **Fehler:** Wo stößt die Software auf Fehler oder verliert Daten?
2. **IT-Stand:** Was fehlt aus professioneller Sicht, um sie an einen Kunden zu übergeben oder zu verkaufen?
3. **Fachlicher Umfang:** Was können etablierte Line-Balancing-Werkzeuge, was diese Software nicht?
4. **Inhaltliche Grenzen:** Welche Vereinfachungen des Rechenmodells begrenzen, was eine Zahl aussagt?
5. **Praxisnutzen:** Was hindert den Einsatz und einen tatsächlichen Mehrwert?

Jeder Befund wird eingestuft (Kritikalität, Stufe, Aufwand, ob eine Entscheidung nötig ist) und erhält einen Lösungsansatz. Vorbild ist [docs/reviews/2026-12-01-marktreife.md](../../../docs/reviews/2026-12-01-marktreife.md); lies ihn vor der ersten Prüfung.

**Leser:** der Projektverantwortliche bei NEONEX und mögliche Entscheider auf Kundenseite. Sie haben fachlichen Hintergrund und sind keine Entwickler. Schreib deshalb auf Deutsch und in Werkstattsprache („eine halbe Stunde Workshoparbeit geht verloren“ statt „rejected promise chain“). Dateiverweise mit Zeilennummer stehen zusätzlich für Codex und Claude im Bericht, damit sie an einem Befund weiterarbeiten können.

## Abgrenzung zu anderen Prüfungen

- **`fullstack-review`** (falls vorhanden) sucht Codefehler Zeile für Zeile. Hier zählt ein Fehler nur, wenn er Übergabe, Betrieb oder Nutzen gefährdet. Liegt ein aktueller Prüfbericht vor, übernimm dessen offene Befunde zusammengefasst, statt sie neu zu suchen.
- **`ui-review`** prüft die Oberfläche im Browser. Offene U-Befunde fließen hier nur als Sammelpunkt ein.
- **Keine Rechtsberatung.** Datenschutz, Mitbestimmung und Verträge benennst du als Risiko mit Rechtsgrundlage und dem Hinweis, wer es klären muss (Datenschutzbeauftragter, Rechtsabteilung, Betriebsrat). Ein Urteil fällst du nicht.

## Grundregeln

- **Neutral heißt: belegt und ausgewogen.**
  - Beginne mit den echten Stärken. Ein Bericht, der nur Mängel aufzählt, wird als einseitig gelesen und verliert dadurch Gewicht.
  - Jede Aussage braucht einen Beleg: Datei und Zeile, Prüfergebnis, Messwert oder Dokumentstelle (F-/E-Nummer). Vermutungen kennzeichnest du als solche.
  - Weder schönfärben noch dramatisieren. Die Kritikalität richtet sich nach der Folge, nicht nach dem Aufwand.
- **Fehler und Festlegung auseinanderhalten.**
  - Viele Grenzen sind bewusst so entschieden, z. B. F17 (Zeiten unveränderlich), F29 (keine neuen Schritte), F77 (Räume beurteilt der Anwender), E1a und E1b (Stationen und Flussreihenfolge).
  - Solche Grenzen sind keine Bugs. Bewertet wird, was sie für Übergabe und Nutzen bedeuten.
  - Ein Lösungsansatz, der eine Festlegung ändert, wird als **Entscheidung nötig** markiert, mit der betroffenen Nummer. Nach `AGENTS.md` werden offene Entscheidungen nicht eigenmächtig umgesetzt.
- **Nur lesen.**
  - Du änderst nur den Bericht selbst und schreibst eine Zeile ans Ende von `docs/ENTWICKLUNGSPLAN.md`.
  - Keine Migration anwenden, nicht pushen, kein Deployment, kein `e2e:cloud`, keine Schreibzugriffe auf die Cloud-Datenbank.
  - Die Migrationsvorschau ist erlaubt, weil sie nur einen Probelauf macht.
- **Fremde Arbeit schützen.** Codex arbeitet parallel. Nicht committete Änderungen anderer fasst du nicht an. Prettier nur auf den eigenen Bericht anwenden.
- **Vertrauliches bleibt vertraulich.**
  - Zugangsdaten gibst du nie aus.
  - Kundendateien (`*.xlsx` im Arbeitsverzeichnis, nicht im Repository) wertest du höchstens mit `scripts/datenqualitaet.ts` aus. In den Bericht kommen nur Zählwerte, keine Inhalte.
- **Marktvergleich ehrlich kennzeichnen.** Der Maßstab in [references/massstab-line-balancing.md](references/massstab-line-balancing.md) beruht auf allgemeinem Marktwissen. Schreib das in den Bericht. Will der Nutzer konkrete Produktaussagen, z. B. „kann DELMIA X?“, recherchiere aktuell (WebSearch) und nenne die Quelle.

## Ablauf

### 1. Stand erfassen

- `git status`, `git log --oneline -15`, Abstand zu `origin/main`. Notiere nicht committete Dateien und schätze ein, von wem sie stammen.
- Lies diese Dokumente:
  - `AGENTS.md`;
  - `docs/spezifikation/01_ANFORDERUNGEN.md`: Basis 1–27, Abschnitt 7 (Sicherheitsprüfpunkte), A1–A6 und alle F-Nummern seit dem letzten Bericht;
  - `docs/spezifikation/03_TESTS.md` (Abnahmestand);
  - das Ende von `docs/ENTWICKLUNGSPLAN.md`;
  - `docs/OFFENE_ENTSCHEIDUNGEN.md`, besonders alle offenen E-Nummern;
  - `docs/RECHENREGELN.md`;
  - `docs/PHASE2.md`, `docs/CLOUD_SETUP.md` und `docs/PERSONALPLANUNG.md`, weil dort Betrieb und Umgebungen beschrieben sind.
- Lies den **neuesten `docs/reviews/*-marktreife.md`**.
  - Jeder Befund darin wird erneut bewertet: behoben, offen oder verändert.
  - Behalte die Kennungen bei (T1 bleibt T1), damit man den Fortschritt über mehrere Berichte verfolgen kann. Neue Befunde bekommen die nächste freie Nummer.
- Lies außerdem die neuesten `*-review.md` und `*-oberflaeche.md`. Deren offene Befunde fließen zusammengefasst ein.
- Hat der Nutzer einen Schwerpunkt genannt, z. B. „nur IT“, „nur Fachlichkeit“ oder „was fehlt zum Verkauf“, prüfe diesen gründlich. Die übrigen Bereiche prüfst du dann nur über das Skript und den Abgleich mit dem letzten Bericht.

### 2. Automatische Prüfungen

```bash
node .claude/skills/marktreife-review/scripts/run-checks.mjs
```

Das Skript läuft nur lesend. Es prüft:

- Arbeitsstand: Git, nicht committete Dateien.
- Code: Typprüfung, ESLint, Unit-Tests.
- Abhängigkeiten: `npm audit` je Paket, veraltete Pakete, Kommandozeilenwerkzeuge unter `dependencies`.
- Datenbank: Migrationsvorschau als Probelauf und wie oft `write_scenario` kopiert wurde.
- Strukturmerkmale, z. B.:
  - Fehlerseiten, Fehlerüberwachung, Sicherheits-Header;
  - Warnung beim Schließen, Offline-Warteschlange;
  - Impressum und Datenschutz, Lizenz, `BETRIEB.md`, Handbuch;
  - Firmenanmeldung, offene Registrierung, getestete Browser;
  - fest eingebaute Kundenwerte.
- Doku-Stand: offene Abnahmepunkte, offene E-Nummern, Umfang.
- CI auf GitHub.

Das Ergebnis erscheint auf dem Bildschirm und zusätzlich in `%TEMP%\linebalancing-marktreife\ergebnis.md`. Mit `--schnell` entfallen Unit-Tests und Typprüfung. Die Laufzeit beträgt einige Minuten; starte das Skript im Hintergrund und beginne währenddessen mit Schritt 3.

Die Ausgabe enthält **Hinweise, keine Befunde.** Jeder Hinweis wird im Code oder in der Doku nachgesehen, bevor er in den Bericht kommt. Ein fehlendes `error.tsx` ist z. B. nur dann ein Befund, wenn es auch sonst keine Fehlergrenze gibt.

Liegen Importdateien des Kunden lokal vor, liefert dieses Skript belastbare Zahlen zur Datenqualität (Frage 5):

```bash
npx tsx .claude/skills/marktreife-review/scripts/datenqualitaet.ts "<Datei>.xlsx" [--takt 70]
```

Es gibt nur Zählwerte aus, z. B.:

- Anteil der Arbeitsgänge mit Vorgängern;
- Anteil mit Mitarbeiter;
- Stationen, an denen alles auf einem Mitarbeiter liegt;
- Gruppen, Prozesszeiten, Qualifikationsmatrix.

### 3. Durchsicht in vier Bereichen

Arbeite [references/checkliste.md](references/checkliste.md) ab: **T** Technik und Fehler, **I** IT-Betrieb, Recht und Übergabe, **L** Fachlichkeit, **N** Praxisnutzen. Lies den Abschnitt eines Bereichs, bevor du ihn prüfst. Die Checkliste nennt je Prüfpunkt, wo du nachsiehst, woran du die Lücke erkennst und wie sie am 01.12.2026 bewertet wurde.

Für den Bereich **L** ist [references/massstab-line-balancing.md](references/massstab-line-balancing.md) der Vergleichsmaßstab. Er enthält den üblichen Funktionsumfang etablierter Werkzeuge, Kennzahlformeln und den Einsatzkontext Reisemobilbau, an dem du die Kritikalität ausrichtest.

Gehe bei jedem Verdacht so vor:

1. Lies Code oder Doku, bis du den Zusammenhang verstehst; bleib nicht beim ersten Treffer einer Suche stehen.
2. Formuliere einen konkreten Fall: Wer will was tun, was passiert, und warum ist das für Übergabe oder Nutzen ein Problem?
3. Sichere einen Beleg. Wo es billig geht, messe oder probiere es im Scratchpad aus, z. B. die Rechenzeit des Kerns für 500 Arbeitsgänge oder einen Probelauf in einer Rollback-Transaktion. Ein gemessener Befund wiegt mehr als drei vermutete.
4. Stufe den Befund ein (siehe unten) und formuliere einen Lösungsansatz. Er beschreibt, was zu tun ist, nicht wie es im Code aussieht.

### 4. Grenzen des Rechenmodells zusammenstellen

Dieser Abschnitt beantwortet Frage 4 und ist kein Befundkatalog. Leite aus `docs/RECHENREGELN.md` und den entschiedenen E-Nummern eine Tabelle ab: **Annahme | Quelle | Was das für die Aussage bedeutet.** Prüfe, ob seit dem letzten Bericht Regeln dazugekommen sind; mit jeder neuen F-Nummer kann sich eine Grenze verschieben. Wird eine Grenze für den Einsatzfall gefährlich, z. B. weil sie Kennzahlen zu gut aussehen lässt, führe sie zusätzlich als L-Befund.

### 5. Bericht schreiben

Datei: `docs/reviews/JJJJ-MM-TT-marktreife.md`; bei mehreren Berichten am selben Tag mit `-2`, `-3`. Aufbau und Formulierungshilfen stehen in [references/berichtsvorlage.md](references/berichtsvorlage.md). Lies die Vorlage, bevor du schreibst.

**Einstufung**

- **Kritikalität:**
  - **Kritisch:** blockiert Übergabe oder Verkauf, oder es drohen Datenverlust, ein Rechtsverstoß oder eine fachlich falsche Aussage, auf die jemand Entscheidungen stützt.
  - **Hoch:** schränkt Betrieb oder Nutzen erheblich ein; vor dem Eigenbetrieb beim Kunden lösen.
  - **Mittel:** spürbare Lücke; spätestens vor einem Verkauf lösen.
  - **Niedrig:** Verbesserung.
- **Stufe:** ab wann der Befund zählt. 1 = Pilot absichern (nächster Workshop), 2 = Übergabe an den Kunden (F41), 3 = Verkauf an weitere Kunden. Kritikalität und Stufe sind getrennte Angaben. Die fehlende Firmenanmeldung ist z. B. für den Verkauf hoch, für den Pilot aber ohne Belang.
- **Aufwand** (grob, eine Person): S < 1 Tag · M 1–5 Tage · L 1–4 Wochen · XL > 1 Monat.
- **Entscheidung nötig:** ja (mit F-, E- oder A-Nummer), teils oder nein.

**Kennungen:** T, I, L, N. Diese Buchstaben kollidieren nicht mit F, E, P und A (Spezifikation), U und G (Oberfläche) oder K, H, M (Prüfbericht).

Formatiere danach nur den Bericht: `npx prettier --write docs/reviews/<datei>.md`.

### 6. Dokumentieren und vorstellen

- Schreib eine Zeile ans Ende von `docs/ENTWICKLUNGSPLAN.md`: „Stand <Datum>, Bewertung von Marktreife und fachlicher Reichweite: Bericht …“. Nenne darin die kritischen Befunde, akute Punkte und den Satz „Noch nichts behoben“. So können Codex und Claude anschließen.
- Im Chat:
  - Beginne mit einer Zeile, für wen der Bericht geschrieben ist.
  - Dann folgen das Gesamturteil in zwei bis drei Sätzen, die kritischen Befunde mit ihrer Folge in je einem Satz und akute Punkte (etwas, das beim nächsten Deployment oder Workshop schiefgeht).
  - Nenne, was ausgeführt wurde und was nicht.
  - Verlinke den Bericht.
- Biete in einer Zeile an, den Bericht als private, teilbare Seite zu veröffentlichen, etwa für Geschäftsführung oder Kunde. Veröffentliche ihn nicht ungefragt, weil er vertrauliche Projektdetails enthält.
- Committe nur, wenn der Nutzer zustimmt.

### 7. Nach der Prüfung

Behoben wird nicht in diesem Skill. Fragt der Nutzer, was er angehen soll, verweise auf die Reihenfolge im Bericht (Stufe 1 zuerst). Was eine Entscheidung braucht, trägst du nach Zustimmung als neue E-Nummer in `docs/OFFENE_ENTSCHEIDUNGEN.md` ein, mit Optionen und Vorschlag, aber ohne Status „entschieden“. Codefehler gehen in die normale Arbeit oder in `fullstack-review`.
