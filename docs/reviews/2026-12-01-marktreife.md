# Bewertung 2026-12-01: Marktreife und fachliche Reichweite

**Stand:** Commit `f0bc8f1` plus nicht committete Arbeit an E53 (35 geänderte Dateien, Migration `202611100003_qualification_levels.sql` noch nicht live) · **Blickwinkel:** neutral, wie eine Prüfung vor der Übergabe an einen Kunden oder vor einem Verkauf · **Maßstab:** professioneller Stand für Unternehmenssoftware (Qualität, Betrieb, Sicherheit, Recht) und der übliche Funktionsumfang etablierter Line-Balancing-Werkzeuge

**Vorgehen:**

- Gelesen: Spezifikation, Entwicklungsplan, offene Entscheidungen, Rechenregeln, Betriebs- und Übergabedokumente sowie die drei bisherigen Prüfberichte.
- Code durchgesehen: Rechenkern, Optimierung, Speicher- und Sperrlogik, Datenbankfunktionen, Anmeldung, CI.
- Heute ausgeführt: Typprüfung, ESLint, Unit-Tests, `npm audit`, `npm outdated` und die Migrationsvorschau (nur lesend).
- **Nicht** ausgeführt: Browser-, Datenbank- und Build-Prüfungen. Laut Entwicklungsplan waren sie zuletzt am 10.11.2026 grün.
- Den Vergleich mit Profi-Werkzeugen (z. B. Siemens Tecnomatix/Teamcenter, Dassault DELMIA, Proplanner, Avix, MTM-TiCon) stützt allgemeines Marktwissen. Die einzelnen Produktversionen wurden nicht nachgeprüft.
- **Nachtrag vom selben Tag:** Die lokalen Importdateien `XT 686 EF - T16-T23 v16` (Ist und Ziel) wurden mit dem neuen Skript `datenqualitaet.ts` des Skills `marktreife-review` ausgewertet. Die Daten sind besser aufbereitet als nach E24 und E35 angenommen. N1 wurde deshalb von Kritisch auf Hoch herabgestuft, L3 und L6 von Hoch auf Mittel.

## Kurzfassung

Die Software ist ein **solides, sorgfältig gebautes Workshopwerkzeug** für einen Pilotkunden. Diese Stärken liegen über dem Niveau typischer Eigenentwicklungen:

- **Fachlicher Kern:** echte Ablaufplanung mit Parallelität, Wartezeiten, Prozesszeiten, gemeinsamen Arbeitsgängen und Springern statt einfacher Summenbalken.
- **Sicherheit:** wird serverseitig in der Datenbank durchgesetzt.
- **Tests und Dokumentation:** dichte Tests und eine lückenlose Dokumentation der Entscheidungen.

**Für eine Übergabe an den Kunden zum Eigenbetrieb ist sie noch nicht bereit.** Vier Befunde blockieren das:

- Änderungen gehen nach einem kurzen Verbindungsabbruch verloren (T1).
- Entwicklung, Tests und Produktion teilen sich eine Datenbank mit Kundendaten (I1).
- Datenschutz und Verträge sind offen (I2).
- Ohne eigenen E-Mail-Versand kommen die Anmeldelinks bei mehreren Nutzern nicht zuverlässig an (I3).

**Für einen Verkauf an weitere Kunden fehlt fachlich und organisatorisch deutlich mehr:**

- **Fachlich:** Die Software bildet heute je Variante eine einzelne Linie ab. Verbesserungen wie kürzere Zeiten lassen sich nur über eine zweite Excel-Datei abbilden, nicht in der App. Was etablierte Werkzeuge ausmacht, fehlt: Mehrmodell-Abtaktung, linienweite automatische Abtaktung und Zonen- und Platzrestriktionen.
- **Organisatorisch:** Firmenanmeldung (SSO), Mandantenverwaltung, Verträge und Support fehlen.

Der größte Hebel für den **Praxisnutzen** liegt nicht im Code, sondern in den Daten (N1):

- Für T16–T23 sind die Daten mit Version v16 gut aufbereitet: 91 % der Arbeitsgänge haben Vorgänger, es gibt gemeinsame Arbeitsgänge und Prozesszeiten, und alle Handzeiten sind zugeordnet.
- Diese Arbeit steckt aber in Excel und fällt für jeden weiteren Linienabschnitt erneut an, denn der Konverter liefert keine Vorgänger (E24).
- Mehrere Zeiten sind noch angenommen (E35).

| Einsatz                                                   | Bewertung                                                                          |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Workshopwerkzeug beim Pilotkunden, begleitet durch NEONEX | **weitgehend einsatzfähig**, nach Stufe 1 (siehe Abschnitt 6)                      |
| Übergabe an den Kunden zum Eigenbetrieb (F41, Basis 27)   | **noch nicht**: 4 kritische Befunde im Betrieb (T1, I1, I2, I3)                    |
| Verkauf an weitere Kunden                                 | **deutlich entfernt**: fachlich (L1, L2, L4, L8) und organisatorisch (I6, I9, I10) |

| Bereich                                    | Stand                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| Fachliche Spezifikation, Entscheidungsdoku | gut                                                                               |
| Rechenkern und Tests                       | gut                                                                               |
| Sicherheit im Code (RLS, F17 in der DB)    | gut                                                                               |
| Oberfläche im Workshop                     | gut, einzelne Kleinbefunde                                                        |
| Robustheit (Verbindungsabbruch, Fehler)    | lückenhaft                                                                        |
| Betrieb, Umgebungen, Auslieferung          | lückenhaft                                                                        |
| Datenschutz, Verträge, Recht               | offen                                                                             |
| Line-Balancing-Funktionsumfang             | Kern solide, gegenüber Profi-Werkzeugen schmal                                    |
| Belastbarkeit der Eingangsdaten            | für T16–T23 gut (v16); Zeiten teils angenommen, Qualifikation noch nicht gepflegt |

## Was die Software heute gut kann

Damit die Bewertung fair bleibt, vorab die Stärken:

- **Rechenkern mit echter Ablaufplanung:** Er plant jeden Mitarbeiter einzeln, beachtet Vorgänger und Parallelität und weist Wartezeiten aus (F90, E3, E5). Hinzu kommen Prozesszeiten ohne Mitarbeiter (F135), gemeinsame Arbeitsgänge (F140) und Mitarbeiter an mehreren Stationen (F134). Viele Excel-Yamazumis und auch manche Kaufprodukte stapeln nur Summen.
- **Rein und testgetrieben:** Der Kern hängt weder an React noch an der Datenbank. Dazu kommen 229 Unit-Tests einschließlich Eigenschaftstests und dem Golden-Test E7, 28 Browsertests und laut Doku 52 Datenbanktests. CI läuft in drei Jobs.
- **Datenintegrität in der Datenbank:**
  - Importierte Zeiten sind per Trigger und Prüfung unveränderlich (F17).
  - RLS gilt auf allen Tabellen, geschrieben wird nur über geprüfte Funktionen.
  - Die Szenariosperre wird in Postgres durchgesetzt (E27).
  - Eine Versionsprüfung verhindert stilles Überschreiben.
- **Workshop-Bedienung:**
  - Drag-and-drop mit Rückfrage bei Regelverstoß, Rückgängig, Ist/Ziel-Vergleich mit Markierung verschobener Arbeitsgänge.
  - Stations- und Mitarbeiteransicht, Tabellenansicht, Vollbild.
  - Export als Excel, PNG, PDF und als Arbeitsfolge je Mitarbeiter.
- **Qualifikationsmatrix mit Stufen (F143)** und ein reproduzierbarer **Verteilungsvorschlag je Station (F142)**, der die Qualifikation einhält.
- **Nachvollziehbarkeit:** Jede fachliche Festlegung hat eine F- oder E-Nummer mit Datum und Begründung. Das ist für eine spätere Übergabe sehr wertvoll.
- **Hosting in der EU** (Supabase Frankfurt, Vercel `fra1`).

## Einstufung

| Kritikalität | Bedeutung                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| **Kritisch** | blockiert Übergabe oder Verkauf, oder Gefahr von Datenverlust, Rechtsverstoß oder fachlich falscher Aussage |
| **Hoch**     | schränkt Betrieb oder Nutzen erheblich ein; vor dem Eigenbetrieb beim Kunden lösen                          |
| **Mittel**   | spürbare Lücke; spätestens vor einem Verkauf lösen                                                          |
| **Niedrig**  | Verbesserung                                                                                                |

**Aufwand** (grob, eine Person): S < 1 Tag · M 1–5 Tage · L 1–4 Wochen · XL > 1 Monat.

**Stufe** gibt an, ab wann ein Befund relevant wird: 1 = Pilot absichern, 2 = Übergabe an den Kunden, 3 = Verkauf an weitere Kunden.

**Entscheidung nötig** heißt: Der Lösungsansatz ändert eine getroffene Festlegung (F-, E- oder A-Nummer) und braucht nach `AGENTS.md` vor der Umsetzung eine Entscheidung des Nutzers.

## Übersicht aller Befunde

Präfixe: **T** Technik und Fehler · **I** IT-Betrieb, Recht, Übergabe · **L** Line-Balancing-Fachlichkeit · **N** Nutzen in der Praxis.

| ID  | Befund                                                                    | Kritikalität | Stufe | Lösungsansatz (kurz)                                                       | Aufwand | Entscheidung nötig      |
| --- | ------------------------------------------------------------------------- | ------------ | ----- | -------------------------------------------------------------------------- | ------- | ----------------------- |
| T1  | Speichern bleibt nach dem ersten Fehler stehen, Änderungen gehen verloren | Kritisch     | 1     | Warteschlange im Browser mit Wiederholung, Warnung beim Schließen (F37)    | M       | nein (F37)              |
| I1  | Eine Datenbank für Entwicklung, Tests, Vorschau und Produktion            | Kritisch     | 1–2   | getrennte Umgebungen Staging/Produktion                                    | M       | nein                    |
| I2  | Datenschutz, Verträge, Löschkonzept offen                                 | Kritisch     | 2     | AVV, Verarbeitungsverzeichnis, Löschfristen, Datenschutzhinweise           | M       | ja (E26, E29)           |
| I3  | Kein produktiver E-Mail-Versand für die Anmeldung                         | Kritisch     | 1     | EU-SMTP mit eigener Absenderdomain, Abnahmetest                            | S–M     | ja (E29)                |
| L1  | Kein Mehrmodell-Balancing (Varianten nur getrennt)                        | Kritisch     | 3     | Modelle in einem Szenario, Modellmix, Kennzahlen je Modell                 | XL      | ja (F12, F14)           |
| T2  | Keine Fehlerseiten, keine Fehlerüberwachung                               | Hoch         | 1     | Fehlerseiten je Bereich, Fehlerüberwachung mit EU-Datenhaltung             | S–M     | nein                    |
| T3  | Datenbankänderung und Auslieferung nicht gekoppelt (akut bei E53)         | Hoch         | 1     | Wartungsfenster; dauerhaft Migration in der Pipeline, abwärtskompatibel    | S / M   | nein                    |
| I4  | Sicherung, Wiederherstellung, Überwachung, Support nicht geregelt         | Hoch         | 2     | Sicherungskonzept mit Probe-Wiederherstellung, Überwachung, Supportprozess | M       | ja (E26, E33)           |
| I5  | Sicherheitsnachweis fehlt (Header, offene Registrierung, Pentest)         | Hoch         | 2     | Sicherheits-Header, Registrierung begrenzen, externer Test                 | M       | nein                    |
| I6  | Keine Firmenanmeldung (SSO), grobe Rollen, keine Mandantenverwaltung      | Hoch         | 3     | SSO (Entra ID), Rollen Lesen/Planen/Verwalten, Mandanten                   | L       | ja (A1, A3)             |
| I7  | Übergabe an den Kunden nicht vorbereitet                                  | Hoch         | 2     | BETRIEB.md, Handbücher, Projektexport, Konfiguration als Datei             | M–L     | ja (E33)                |
| L2  | Automatische Abtaktung nur innerhalb einer Station                        | Hoch         | 2–3   | linienweiter Vorschlag mit Fixierung                                       | L       | ja (E52, E36)           |
| L4  | Keine Zonen-, Platz- und Betriebsmittelrestriktionen                      | Hoch         | 3     | optionale Spalten Zone, feste Station, Verschiebebereich                   | M–L     | ja (F77, E36)           |
| L5  | Zeitdaten: ein Festwert ohne Herkunft und Streuung                        | Hoch         | 2–3   | Zeitquelle je Arbeitsgang, optional Streuung und Taktsicherheit            | M–L     | ja                      |
| L8  | Linienaufbau nur als alphabetische Reihe, keine Wegezeiten                | Hoch         | 3     | Liniengraph mit Vormontagen, Mehrtaktstationen, Wegezeit                   | L       | ja (E1a, E1b, E40)      |
| N1  | Datenaufbereitung je Linienabschnitt aufwendig, nur in Excel              | Hoch         | 1–2   | Datenaufbereitung als Prozess plus Werkzeuge und Datenqualitätsanzeige     | M–L     | teils                   |
| N2  | Fachliche Abnahme und Plausibilisierung fehlen                            | Hoch         | 1     | Abnahme nach 03_TESTS, Abgleich mit gemessenen Taktzeiten                  | M       | nein                    |
| N3  | Mitbestimmung des Betriebsrats nicht berücksichtigt                       | Hoch         | 2     | früh einbinden, Zweck und Pseudonymisierung festlegen                      | M       | ja                      |
| T4  | Speichern schreibt jedes Mal das ganze Szenario; Lasttest fehlt           | Mittel       | 2     | Lasttest F36; danach Speichern als Änderungsliste                          | S / M–L | ja (E32)                |
| T5  | Zentrale Schreibfunktion in 8 Migrationen kopiert                         | Mittel       | 2     | eine Quelle, Migrationen per Diff, Rundreise-Tests                         | M       | nein                    |
| T6  | Abhängigkeiten mit Sicherheitshinweisen                                   | Mittel       | 1     | `next` 16.4.6, `shadcn` als Entwicklungsabhängigkeit, Dependabot           | S       | nein                    |
| I8  | Release-Prozess ohne Freigabestufe                                        | Mittel       | 2     | Pull Requests, Staging, Freigabe, Versionen mit Änderungsprotokoll         | S–M     | nein                    |
| I9  | Rechtliche Produktgrundlagen fehlen (Lizenz, Impressum, OSS-Liste)        | Mittel       | 2–3   | Vertrag, Impressum, Lizenzliste, Haftungshinweis                           | S–M     | ja                      |
| I10 | Kundenspezifisches fest eingebaut (Personalplanung 70 min, Formate)       | Mittel       | 3     | Spaltenzuordnung beim Import, Referenztakt als Einstellung                 | M–L     | ja (E38, E39)           |
| L3  | Vorrangbeziehungen nur als ID-Liste, keine Graphansicht                   | Mittel       | 2–3   | Vorranggraph als Ansicht und Editor, Massenfunktionen                      | L       | ja (E47, E36)           |
| L6  | Verbesserungen nur über eine zweite Excel-Datei, nicht in der App         | Mittel       | 2     | Maßnahmenebene (Zielzeit, ausgeschlossen, neu); Re-Import mit Abgleich     | L       | ja (F17, F29, F83, E41) |
| L7  | Takt nur von Hand, nicht aus Bedarf und Schichtmodell                     | Mittel       | 3     | Taktrechner als Hilfe                                                      | S–M     | ja                      |
| L9  | Keine Ergonomie, keine Streuung, keine Simulation                         | Mittel       | 3     | Belastungspunkte je Arbeitsgang; Simulation über Export                    | M / XL  | ja                      |
| L10 | Kennzahlen ohne wirtschaftliche Bewertung                                 | Mittel       | 2     | Abtaktverlust, Mindestbesetzung, Einsparung in Personen und Euro           | S–M     | ja (F10)                |
| L11 | Fertigungsdokumente, Freigabestände, Historie fehlen                      | Mittel       | 2–3   | PDF-Bericht, Standardarbeitsblatt, Planungsstand „freigegeben“             | M–L     | ja (F45, A6, E17)       |
| L12 | Keine Schnittstellen außer Excel                                          | Mittel       | 3     | Import-/Export-API, später Konnektoren (ERP, PLM, MES)                     | L       | ja                      |
| N4  | Einarbeitung: viele Konzepte, kein Handbuch, keine Hilfe in der App       | Mittel       | 2     | Kurzanleitung, Beispielprojekt, Hilfe an den Feldern                       | M       | nein                    |
| N5  | Nutzen endet mit dem Workshop (keine Umsetzungsverfolgung)                | Mittel       | 3     | Maßnahmenliste, Aushang, Nachmessung                                       | M–L     | ja                      |
| T7  | Unit-Tests brechen in Git Bash ab                                         | Niedrig      | 1     | Ursache klären oder Shell festlegen                                        | S       | nein                    |
| T8  | Kleinbefunde Oberfläche U14–U17, Wünsche E46/E47                          | Niedrig      | 1–2   | wie im Bericht vom 10.11.2026                                              | S–M     | teils                   |
| L13 | Personaleinsatz: keine Absicherungsauswertung, keine Rotation             | Niedrig      | 3     | „mindestens zwei selbstständig“ je Arbeitsgang, Rotationsplan              | M       | ja (E53)                |

---

## 1 · Fehler und technische Schwachstellen (T)

### T1 · Speichern bleibt nach dem ersten Fehler stehen, Änderungen gehen verloren (Kritisch)

- **Wo:**
  - `src/data/scenario-save-queue.ts:11–17`: Die Speicherkette bleibt nach einem Fehler abgelehnt.
  - `src/features/workspace/use-scenario-editor.ts:63–89`: Die Bearbeitung läuft trotzdem weiter.
  - Es gibt keine Warnung beim Schließen des Tabs (kein `beforeunload`).
- **Problem:**
  - Scheitert ein Speichern, auch nur durch einen kurzen WLAN-Aussetzer, scheitern alle folgenden ebenfalls. Die Ansicht zeigt jede weitere Änderung, gespeichert wird keine.
  - Nur Neuladen hilft, und dabei verschwindet alles seit dem Fehler.
  - Dauert der Ausfall länger als 2 Minuten, läuft zusätzlich die Sperre ab (E27). Übernimmt in der Zeit jemand anderes, gibt es keinen Weg, die eigenen Änderungen zu retten.
- **Bezug:**
  - F37 („Änderungen bei Verbindungsproblemen lokal zwischenspeichern und erneut übertragen“) gehört zum MVP und ist nicht erfüllt; der Punkt in `03_TESTS.md` ist offen.
  - Die Lücke ist seit dem 26.10.2026 bekannt (`PHASE2.md`, Prüfbericht vom 26.10.).
- **Folge im Workshop:** In Produktionshallen ist das WLAN oft lückenhaft. Eine halbe Stunde Workshoparbeit kann verloren gehen. Der Status zeigt zwar „Fehler“, das wird im Eifer des Workshops aber leicht übersehen.
- **Lösungsansatz:**
  - Ausstehende Änderungen im Browser ablegen (IndexedDB, `idb-keyval` ist bereits eingebunden).
  - Bei Netzfehlern automatisch und mit wachsendem Abstand erneut senden.
  - Nur bei Versions- oder Sperrkonflikt anhalten und dann „als neues Szenario speichern“ anbieten.
  - Beim Schließen warnen, solange etwas aussteht.
  - Browsertest mit simuliertem Verbindungsabbruch (Playwright `context.setOffline`).
- **Aufwand:** M (3–5 Tage).

### T2 · Keine Fehlerseiten und keine Fehlerüberwachung (Hoch)

- **Wo:** Unter `src/app/` gibt es weder `error.tsx` noch `global-error.tsx`. Laufzeitfehler werden weder protokolliert noch an den Betreiber gemeldet.
- **Folge:**
  - Ein Laufzeitfehler ersetzt die ganze Seite durch die allgemeine Fehlerseite von Next.js. Ein Beispiel ist `InvalidScenarioError` aus `src/domain/model/validate.ts` bei inkonsistenten Daten.
  - Der Nutzer verliert den Arbeitsstand, der Betreiber erfährt nichts davon.
  - Fehler beim Kunden lassen sich nicht nachvollziehen.
- **Lösungsansatz:**
  - Fehlerseiten je Bereich mit „Neu laden“ und dem Hinweis, was gespeichert ist.
  - Fehlerüberwachung mit Datenhaltung in der EU, ohne Produktionsdaten im Fehlerbericht, z. B. Sentry EU oder Weiterleitung der Vercel-Protokolle.
- **Aufwand:** S–M.

### T3 · Datenbankänderung und Auslieferung sind nicht gekoppelt (Hoch, beim nächsten Deployment akut)

- **Wo:**
  - Vercel baut jeden Push auf `main` sofort (`CLOUD_SETUP.md`).
  - Migrationen werden von Hand vom Entwicklerrechner auf die Produktionsdatenbank angewendet (`npm run db:migrate`).
- **Beleg heute:**
  - Die Migrationsvorschau meldet `202611100003_qualification_levels.sql` als ausstehend; der zugehörige Code ist nicht committet.
  - Die ausgelieferte App sendet die Qualifikation als `qualifiedEmployees`, der neue Stand als `qualification`.
  - `write_scenario` setzt die Spalte bei jedem Speichern aus dem gesendeten Dokument.
- **Folge:** In jedem dieser Fälle löscht das nächste automatische Speichern still die Qualifikation des Szenarios:
  - Der Code geht vor der Migration live.
  - Die Migration läuft vor dem Code.
  - Jemand hat während der Umstellung die App offen.
- **Lösungsansatz:**
  - **Kurzfristig:** Migration und Deployment in einem gemeinsamen Wartungsfenster; offene Tabs vorher schließen lassen.
  - **Dauerhaft:**
    - Migrationen laufen in der Pipeline (Staging → Freigabe → Produktion).
    - Änderungen sind abwärtskompatibel: erst erweitern, dann umstellen, dann aufräumen.
    - Beim Speichern prüft die Datenbank die Version der App und lehnt einen veralteten Stand mit klarer Meldung ab.
- **Aufwand:** S (Wartungsfenster), M (Pipeline).

### T4 · Speichern schreibt jedes Mal das ganze Szenario; der Lasttest fehlt (Mittel)

- **Wo:**
  - `write_scenario` (zuletzt `supabase/migrations/202611100003_qualification_levels.sql:46–131`) läuft bei jeder Änderung, auch bei jedem Ziehen. Es löscht und schreibt Mitarbeiter, Kategorien und Vorgänger neu, schreibt alle Arbeitsgänge einzeln und prüft zweimal rekursiv auf Kreise.
  - `get()` in `src/data/cloudScenarioRepository.ts:26–28` lädt alle Szenarien des Projekts, um eines zu öffnen.
- **Folge:**
  - Die Zielgröße F36 (20 Stationen, 500 Arbeitsgänge) ist nicht gemessen, schon gar nicht mit vielen Szenarien je Projekt.
  - Supabase bricht Anfragen nach rund 8 s ab (`PHASE2.md`).
  - E32 (Performance-Schwellen) ist offen, Phase 10 nicht begonnen.
- **Lösungsansatz:**
  - Zuerst messen: Lasttest gegen eine Staging-Datenbank mit 500 Arbeitsgängen, je zwei Vorgängern und 30 Szenarien.
  - Erst bei Bedarf umbauen: Speichern als Änderungsliste (im Entwicklungsplan als `apply_scenario_ops` vorgesehen) und Abruf einzelner Szenarien.
- **Aufwand:** S (Messung), M–L (Umbau).

### T5 · Zentrale Schreibfunktion achtmal kopiert (Mittel)

- **Wo:** `write_scenario` steht vollständig in 8 Migrationen. Jede Erweiterung kopiert rund 60 Zeilen und ändert davon wenige.
- **Folge:** Der kritische Befund K1 vom 26.10.2026 ist genau so entstanden. Mit jeder Erweiterung steigt das Risiko, dass eine Kopie etwas verliert.
- **Lösungsansatz:**
  - Die Funktion in einer eigenen Datei als einzige Quelle führen und Migrationen daraus erzeugen (`supabase db diff`).
  - Datenbanktest „Rundreise“ je Feld: speichern, laden, vergleichen.
- **Aufwand:** M.

### T6 · Abhängigkeiten mit Sicherheitshinweisen (Mittel)

`npm audit --omit=dev` meldet heute 10 Hinweise: 1 kritisch, 9 mittel.

- **`next` 16.4.3:** vier Hinweise, u. a. Cache-Vergiftung bei Cache Components; behoben in 16.4.6. Die App nutzt `cacheComponents`, aber weder `use cache` noch Edge-Routen; ausnutzbar ist das deshalb vermutlich nicht. Aktualisieren sollte man trotzdem.
- **`shadcn`:** Das Kommandozeilenwerkzeug steht unter `dependencies` statt `devDependencies`. Es zieht 7 der 10 gemeldeten Pakete in den Produktionsbaum, darunter `cross-spawn` (kritisch, betrifft nur Befehlsaufrufe unter Windows) und `hono`. Im Browser kommt davon nichts an, aber die Scanner einer Kunden-IT melden es.
- **`exceljs` → `uuid`:** mittel, wie schon am 26.10.; `exceljs` wird kaum noch gepflegt.
- **Lösungsansatz:**
  - `next` auf 16.4.6 aktualisieren und `shadcn` nach `devDependencies` verschieben.
  - Automatische Aktualisierung (Dependabot oder Renovate) und `npm audit` in CI aufnehmen.
  - Eine Alternative zu `exceljs` beobachten.
- **Aufwand:** S.

### T7 · Unit-Tests brechen in Git Bash ab (Niedrig)

- **Beleg:**
  - `npm test` in Git Bash, dreimal wiederholt: 27 von 27 Testdateien brechen mit „Cannot read properties of undefined (reading 'config')“ ab.
  - In PowerShell: 229 von 229 Tests grün.
  - Das erklärt den „einmaligen Vitest-Startfehler“ aus dem Prüfbericht vom 26.10.
- **Lösungsansatz:** Ursache klären (vermutlich die Pfadumwandlung der Shell) oder in der README festhalten, dass Tests in PowerShell laufen.
- **Aufwand:** S.

### T8 · Offene Kleinbefunde der Oberfläche (Niedrig)

- U14–U17 aus [2026-11-10-oberflaeche.md](2026-11-10-oberflaeche.md): Texte, Vollbild am Laptop, kleine Klickflächen.
- Gewünschte Erweiterungen E46 (Einsatz an anderen Stationen sichtbar) und E47 (Vorgänger und Nachfolger im Diagramm).

---

## 2 · Professioneller IT-Stand für Übergabe und Verkauf (I)

### I1 · Eine Datenbank für Entwicklung, Tests, Vorschau und Produktion (Kritisch)

- **Stand:**
  - `npm run dev` arbeitet standardmäßig gegen die Cloud-Datenbank mit den Kundendaten (`PHASE2.md`).
  - `npm run e2e:cloud` legt dort temporäre Konten und Projekte an.
  - Vercel-Vorschauen nutzen dieselben Werte wie die Produktion (`CLOUD_SETUP.md`).
  - Migrationen gehen direkt vom Entwicklerrechner auf die Produktion.
- **Folge:** Ein Fehler in Entwicklung, Test oder einer Vorschau trifft unmittelbar vertrauliche Prozess- und Personaldaten des Kunden (Basis 23). Für eine Kunden-IT ist das in der Regel ein Ausschlusskriterium.
- **Lösungsansatz:**
  - Mindestens zwei Supabase-Projekte: Staging und Produktion.
  - Lokale Entwicklung und Vorschauen arbeiten gegen Staging mit anonymisierten Beispieldaten.
  - Die Produktion wird nur über die Pipeline geändert.
- **Aufwand:** M.

### I2 · Datenschutz, Verträge und Löschkonzept offen (Kritisch)

- **Stand:**
  - E29 ist offen: Unterauftragnehmer, Verarbeitungsregionen, Protokolle, E-Mail-Dienst, Auftragsverarbeitung.
  - Aufbewahrungs- und Backupfristen (E26) sind offen.
  - Die App enthält weder Datenschutzhinweise noch ein Impressum.
- **Personenbezug:**
  - „Mitarbeiter N“ ist **pseudonym, nicht anonym**: Die Zuordnung zu Personen kennt der Teamsprecher.
  - Damit sind Belegung je Mitarbeiter, Überlastmarkierung und Qualifikationsstufen personenbezogene Daten im Sinne der DSGVO.
  - Hinzu kommen die E-Mail-Adressen der Nutzer, die als „zuletzt geändert von“ sichtbar sind.
- **Lösungsansatz:**
  - Verzeichnis der Verarbeitungstätigkeiten.
  - Auftragsverarbeitungsverträge zwischen NEONEX und dem Kunden sowie mit Supabase und Vercel.
  - Technische und organisatorische Maßnahmen dokumentieren.
  - Löschkonzept mit Fristen.
  - Datenschutzhinweise und Impressum in der App. Für einen öffentlich erreichbaren, geschäftsmäßigen Dienst ist das Impressum in der Regel Pflicht (§ 5 DDG).
  - Mit dem Datenschutzbeauftragten abstimmen.
- **Aufwand:** M, überwiegend organisatorisch.

### I3 · Kein produktiver E-Mail-Versand für die Anmeldung (Kritisch)

- **Stand:**
  - Angemeldet wird nur per Magic-Link.
  - Ein eigener SMTP-Versand ist nicht eingerichtet (E29). Der eingebaute Versand von Supabase ist für Tests gedacht und mengenmäßig stark begrenzt.
  - Die Zustellung über die Produktivadresse ist laut `CLOUD_SETUP.md` nicht abgenommen.
- **Folge:** Melden sich in einem Workshop mehrere Kundenmitarbeitende an, bleiben Anmeldelinks aus oder landen im Spamfilter des Kunden. Einen anderen Weg in die App gibt es nicht.
- **Lösungsansatz:**
  - SMTP-Dienst in der EU mit eigener Absenderdomain (SPF, DKIM, DMARC) und deutschen Vorlagen.
  - Abnahmetest mit echten Postfächern, auch hinter dem Spamfilter des Kunden.
- **Aufwand:** S–M.

### I4 · Sicherung, Wiederherstellung, Überwachung und Support nicht geregelt (Hoch)

- **Stand:**
  - `BETRIEB.md` (Phase 10) fehlt.
  - Ob und wie oft gesichert wird, hängt vom Supabase-Tarif ab und ist nicht dokumentiert. Eine Wiederherstellung wurde nie geprobt.
  - Gelöschte Szenarien sind endgültig weg (E26, kein Papierkorb).
  - Es gibt keine Verfügbarkeitsüberwachung, keine Alarmierung und keinen Supportprozess mit Ansprechpartner und Reaktionszeit.
- **Lösungsansatz:**
  - Tarif mit Wiederherstellung auf einen Zeitpunkt (Point-in-Time-Recovery) oder tägliche Sicherung plus eigener Export.
  - Die Wiederherstellung einmal proben und dokumentieren.
  - Verfügbarkeitsüberwachung einrichten.
  - Supportprozess und Reaktionszeiten mit dem Kunden vereinbaren.
- **Aufwand:** M.

### I5 · Sicherheitsnachweis fehlt (Hoch)

- **Vorhanden:**
  - RLS auf allen Tabellen; geschrieben wird nur über geprüfte Funktionen.
  - Begrenzung der Code-Versuche und ein Code mit ausreichender Entropie.
  - Datenbanktests der Rechtematrix.
- **Offen:**
  - Es gab keinen externen Penetrationstest.
  - In `next.config.ts` sind keine Sicherheits-Header gesetzt: weder Content-Security-Policy noch Einbettungsschutz (`frame-ancestors`) noch Referrer-Policy.
  - Die Registrierung ist offen: Jede E-Mail-Adresse kann ein Konto anlegen und Mails auslösen (`signInWithOtp` ohne Einschränkung, `src/features/auth/login-form.tsx:31`).
  - Das Sicherheitsreview aus Phase 10 (Prüfpunkte 3–5) ist nicht abgeschlossen.
- **Lösungsansatz:**
  - Sicherheits-Header setzen.
  - Die Registrierung auf Einladung oder erlaubte Domains begrenzen, alternativ ein CAPTCHA.
  - Externer Test vor der Übergabe.
  - Ein kurzes Sicherheitskonzept als Dokument für die Kunden-IT.
- **Aufwand:** M.

### I6 · Keine Firmenanmeldung (SSO), grobe Rollen, keine Mandantenverwaltung (Hoch, für den Verkauf)

- **Stand:**
  - Angemeldet wird nur per Magic-Link plus Projektcode; der Code muss bei jeder Anmeldung erneut eingegeben werden (A3).
  - Es gibt zwei Rollen, Owner und Editor, ohne Leserolle (A1).
  - Organisationen und Nutzer lassen sich nicht verwalten. Die Firmendomain `neonex.de` steht fest in der Migration.
- **Folge:** Industriekunden erwarten die Anmeldung über ihr Firmenkonto (Microsoft Entra ID per SAML oder OIDC) und eine zentrale Benutzerverwaltung. Gewünscht ist meist auch eine Leserolle, etwa für Management oder Betriebsrat. Die wiederholte Codeeingabe empfinden Kundennutzer als Hürde.
- **Lösungsansatz:**
  - SSO (Supabase bietet SAML in den kostenpflichtigen Tarifen).
  - Rollen Lesen, Planen und Verwalten.
  - Mandantenverwaltung.
  - **Entscheidung nötig**, weil A1 und A3 betroffen sind.
- **Aufwand:** L.

### I7 · Übergabe an den Kunden nicht vorbereitet (Hoch)

- **Stand:** F41 und E33 sind offen.
  - Es gibt weder eine Betriebs- und Übergabedokumentation noch ein Benutzerhandbuch.
  - Ein Gesamtexport eines Projekts fehlt; es gibt nur Excel je Szenario.
  - Einstellungen in Supabase und Vercel (Callback-URLs, Anmeldung, E-Mail) wurden von Hand gesetzt und sind nirgends als Datei festgehalten.
  - Die vorhandene Dokumentation richtet sich an Entwickler und ist teils historisch, z. B. die IPv6-Abschnitte in `CLOUD_SETUP.md`.
- **Lösungsansatz:**
  - `BETRIEB.md` mit Architektur, Geheimnissen, Deployment, Migration, Sicherung und Übergabe.
  - Benutzerhandbuch und Kurzanleitung für Workshops.
  - Projektexport als JSON und Excel.
  - Anmeldeeinstellungen in `supabase/config.toml` festhalten.
- **Aufwand:** M–L.

### I8 · Release-Prozess ohne Freigabestufe (Mittel)

- **Stand:**
  - Die Version steht bei 0.1.0; es gibt weder Versionsstände noch ein Änderungsprotokoll.
  - Ein Push auf `main` geht sofort live. Dass Vercel auf das CI-Ergebnis wartet, ist nicht dokumentiert.
  - 35 Dateien und eine Migration sind nicht committet.
  - Die Dateien des Skills `fullstack-review`, auf die `AGENTS.md` verweist, sind im Arbeitsverzeichnis gelöscht.
- **Lösungsansatz:**
  - Arbeit über Branches und Pull Requests; Vercel wartet auf CI.
  - Freigabe in Staging vor der Produktion.
  - Versionsnummern mit Änderungsprotokoll für den Kunden.
- **Aufwand:** S–M.

### I9 · Rechtliche Produktgrundlagen fehlen (Mittel, für den Verkauf)

- **Es fehlen:**
  - Lizenz- bzw. Nutzungsbedingungen.
  - Eine Klärung der Rechte zwischen NEONEX und dem Kunden, besonders bei der Betriebsübernahme nach F41.
  - Eine Liste der Fremdlizenzen (Open-Source-Compliance).
  - Ein Hinweis zur Haftung für Rechenergebnisse.
- **Lösungsansatz:**
  - Software-Überlassungs- bzw. SaaS-Vertrag.
  - Lizenzliste automatisch erzeugen.
  - Hinweis, dass Planungsergebnisse fachlich zu prüfen sind.
- **Aufwand:** S–M, überwiegend juristisch.

### I10 · Kundenspezifisches fest eingebaut (Mittel, für den Verkauf)

- **Stand:**
  - Die Personalplanung liest genau ein Dateiformat („Personalplanung 1.1.xlsx“) und vergleicht fest gegen 70 Minuten (`src/domain/staffing/model.ts:19`).
  - Der Zeitaufnahme-Konverter kennt nur das Format „Übersicht Zeitaufnahmen“.
  - Die Firmendomain steht in der Migration; Beispiele und Begriffe sind auf Eura Mobil zugeschnitten.
- **Lösungsansatz:**
  - Spaltenzuordnung beim Import (Mapping-Dialog).
  - Referenztakt als Einstellung.
  - Den Konverter als konfigurierbaren Importweg in die App holen.
- **Aufwand:** M–L.

---

## 3 · Line Balancing im Vergleich zu etablierten Werkzeugen (L)

### Vergleich auf einen Blick

| Fähigkeit                                      | In etablierten Werkzeugen üblich                           | Diese Software                                                               |
| ---------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Yamazumi mit Takt, Überlast, Wartezeit         | ja                                                         | **ja**, mit echter Ablaufplanung je Mitarbeiter                              |
| Parallele Mitarbeiter, gemeinsame Arbeitsgänge | teilweise                                                  | **ja** (F134, F140)                                                          |
| Prozess-/Maschinenzeit getrennt von Handzeit   | ja                                                         | **ja** (F135)                                                                |
| Szenarien und Ist/Ziel-Vergleich               | ja                                                         | **ja**                                                                       |
| Qualifikationsmatrix                           | teilweise                                                  | **ja**, mit Stufen (F143)                                                    |
| Mehrmodell/Variantenmix                        | ja, Modellmix, gewichtete und maximale Last je Modell      | **nein**, je Variante getrennt (L1)                                          |
| Automatische Abtaktung                         | linienweit, unter Vorrang-, Zonen- und Taktbedingungen     | **nur innerhalb einer Station** (L2)                                         |
| Vorranggraph                                   | grafisch, mit Editor und Plausibilitätsprüfung             | ID-Liste je Zeile (L3)                                                       |
| Zonen, Betriebsmittel, feste Stationen         | ja                                                         | **nein** (F77, L4)                                                           |
| Zeitdaten (MTM, REFA, Zeitaufnahme, Video)     | Bausteine mit Herkunft, Änderungsdienst                    | ein Festwert je Arbeitsgang (L5)                                             |
| Verbesserungsmaßnahmen im Ziel                 | ja, Zeiten und Inhalte änderbar mit Herkunft               | nur über eine zweite Excel-Datei (L6)                                        |
| Taktermittlung aus Bedarf                      | ja                                                         | nein (L7)                                                                    |
| Linientopologie, Wege, Layout                  | Vormontagen, Mehrtaktstationen, Wegezeiten, 2D-Layout      | alphabetische Reihe, keine Wege (L8)                                         |
| Ergonomie, Streuung, Simulation                | Ergonomiebewertung, Streuung; Simulation in Planungssuiten | nein (L9)                                                                    |
| Wirtschaftliche Kennzahlen                     | Abtaktverlust, Mindestbesetzung, Kosten, Einsparung        | teilweise (L10)                                                              |
| Standardarbeit, Berichte, Freigabestände       | ja                                                         | Arbeitsfolge je MA (Excel), Diagramm-PDF; kein Bericht, keine Historie (L11) |
| Schnittstellen ERP/PLM/MES                     | ja                                                         | nur Excel (L12)                                                              |

### L1 · Kein Mehrmodell-Balancing (Kritisch für den Einsatzfall)

- **Stand:** Je Variante gibt es eine Datei und ein eigenes Balancing (Basis 12, F14). Varianten lassen sich nur nebeneinanderstellen (F137).
- **Grenze:**
  - Auf einer Reisemobil-Linie laufen Modelle und Ausstattungen gemischt. Die Zeitaufnahme XT 686 EF enthält bereits getrennte Diesel- und Gas-Blöcke.
  - Eine Zuordnung, die für jede Variante einzeln aufgeht, ist nicht automatisch gleichzeitig umsetzbar: Ein Arbeitsgang und sein Mitarbeiter müssen für alle Modelle an derselben Station liegen, und die Last schwankt mit der Modellfolge.
  - Die App kann weder den nach Modellmix gewichteten Arbeitsinhalt noch die Spitzenlast je Modell für eine gemeinsame Zuordnung zeigen.
- **Lösungsansatz:**
  - Ein Szenario mit mehreren Modellen: gemeinsame Arbeitsgänge mit Gültigkeit und Zeit je Modell.
  - Modellmix in Prozent.
  - Kennzahlen „gewichteter Mittelwert“ und „Maximum je Modell“; Yamazumi je Modell umschaltbar.
  - **Entscheidung nötig**, weil F12 und F14 betroffen sind.
- **Aufwand:** XL.

### L2 · Automatische Abtaktung nur innerhalb einer Station (Hoch)

- **Stand:** Der Verteilungsvorschlag (E43) verteilt die Arbeitsgänge einer Station auf deren Mitarbeiter. Er verschiebt keine Arbeitsgänge zwischen Stationen und holt keine Mitarbeiter aus anderen Stationen (E52 offen).
- **Üblich:** Linienweite Abtaktung als klassisches Optimierungsproblem (Simple Assembly Line Balancing). Gesucht ist entweder die kleinste Besetzung bei gegebenem Takt oder der kleinste Takt bei gegebener Besetzung, jeweils mit fixierbaren Arbeitsgängen.
- **Lösungsansatz:**
  - E52 entscheiden.
  - Danach einen linienweiten Vorschlag mit Fixierung bauen (E36); das Ergebnis entsteht wie heute als neues Szenario im Vergleich.
- **Aufwand:** L.

### L3 · Vorrangbeziehungen nur als ID-Liste, keine Graphansicht (Mittel)

- **Stand:**
  - Vorgänger stehen als ID-Liste je Zeile. Eine Graphansicht gibt es nicht (E47 offen), und der Konverter setzt keine Vorgänger (E24).
  - Für T16–T23 wurden sie trotzdem gepflegt: In v16 haben 91 % der 129 Arbeitsgänge Vorgänger, eingetragen von Hand in Excel.
- **Folge:**
  - Ohne Vorgänger sind Wartezeiten, Verletzungsprüfung und Verteilungsvorschlag fachlich leer; der Vorschlag verteilt dann beliebig, wie E43 selbst festhält.
  - Für eine ganze Linie mit mehreren Hundert Arbeitsgängen und bei jeder neuen Zeitaufnahme wird die Pflege aufwendig. Die App hilft dabei nicht, und Fehler im Vorranggraph sieht man nicht.
- **Lösungsansatz:**
  - Vorranggraph als Ansicht und als Editor.
  - Massenfunktionen, z. B. „Arbeitsgänge der Station nach Reihenfolge verketten“ oder „Baugruppe vor Baugruppe“ (E36, Option 3).
  - Anteil der Arbeitsgänge ohne Vorgänger als Kennzahl der Datenqualität anzeigen.
- **Aufwand:** L.

### L4 · Keine Zonen-, Platz- und Betriebsmittelrestriktionen (Hoch)

- **Stand:** Räumliche Grenzen beurteilt der Anwender (F77); die Verschiebegrenzen (E36) sind offen.
- **Üblich:**
  - Arbeitsbereiche am Produkt (innen, außen, Dach, Unterboden, links, rechts).
  - Gegenseitige Behinderung mehrerer Mitarbeiter im selben Bereich.
  - An Stationen gebundene Betriebsmittel sowie feste oder verbotene Stationen.
- **Folge:** Ein Ziel kann rechnerisch aufgehen und praktisch unmöglich sein, etwa wenn zwei Mitarbeiter gleichzeitig im Bad arbeiten müssten. Im Workshop fällt das nur auf, wenn jemand daran denkt.
- **Lösungsansatz:**
  - Optionale Importspalten „Zone“, „feste Station“ sowie „früheste und späteste Station“ (E36, Empfehlung 1 + 2).
  - Warnung bei gleichzeitigen Arbeitsgängen in derselben Zone.
  - **Entscheidung nötig**, weil F77 und die Importvorlage betroffen sind.
- **Aufwand:** M–L.

### L5 · Zeitdaten: ein Festwert ohne Herkunft und Streuung (Hoch)

- **Stand:**
  - Je Arbeitsgang gibt es eine Zeit mit zwei Nachkommastellen, unveränderlich, und einen Zuschlag je Szenario.
  - Der Konverter übernimmt ∑t je Arbeitsablauf. Laut E24 sind Stationshöhe, Mitarbeiterzahl und Auslastung damit „nicht aussagekräftig“. Die von Hand aufbereitete Datei v16 für T16–T23 verteilt die Arbeitsgänge dagegen auf mehrere Mitarbeiter.
  - Mehrere Zeiten sind angenommen (E35 offen). Woher eine Zeit stammt, ist in der App nicht sichtbar.
- **Üblich:**
  - Zeitbausteine (MTM, REFA-Planzeiten) oder Zeitaufnahmen mit Herkunft, Leistungsgrad und Verteilzeit nach Art.
  - Streuung, z. B. als 85. Perzentil, für die Taktsicherheit.
  - Ein Änderungsdienst, wenn neue Zeiten kommen.
- **Folge:** Die Ergebnisse sind nur so belastbar wie die Zeiten. Schwankungen wie bei „Begleitpapiere“ (0,43–2,11 min) verschwinden im Mittelwert.
- **Lösungsansatz:**
  - Feld „Zeitquelle“ (gemessen, MTM, geschätzt, angenommen), im Diagramm sichtbar.
  - Optional ein Streuwert und eine Kennzahl „Taktsicherheit“.
  - Ein Re-Import mit Abgleich (siehe L6).
- **Aufwand:** M (Herkunft) bis L (Streuung).

### L6 · Verbesserungen nur über eine zweite Excel-Datei, nicht in der App (Mittel)

- **Stand:**
  - In der App sind Zeiten unveränderlich (F17), neue Arbeitsgänge nicht erlaubt (F29), Ausschließen ist offen (E41).
  - Verbesserungen lassen sich über eine eigene Ziel-Datei abbilden, die als Szenario neben dem Ist steht (E48, F137). Die Dateien v16 für T16–T23 nutzen das bereits: Der Arbeitsinhalt im Ziel ist geringer als im Ist.
  - Ein neuer Import erzeugt ein neues Szenario ohne die bisherigen Zuordnungen (F83).
- **Folge:**
  - Maßnahmen entstehen in Excel, nicht im Workshop am Diagramm. Verschwendung streichen, Zeit durch Hilfsmittel senken oder einen Arbeitsgang in eine Vormontage verlagern geht nur über den Umweg Datei bearbeiten und neu importieren.
  - Warum eine Zeit im Ziel sinkt oder ein Arbeitsgang entfällt, ist in der App nicht nachvollziehbar. Der Vergleich markiert nur verschobene Arbeitsgänge, keine geänderten Zeiten.
  - Ändern sich nach einer neuen Aufnahme die Zeiten, ist die Zuordnungsarbeit der bisherigen Szenarien verloren.
- **Lösungsansatz** (ohne F17 aufzugeben):
  - Eine Maßnahmenebene je Szenario:
    - „Zielzeit“ mit Begründung neben der unveränderten Importzeit.
    - „Ausgeschlossen“ nach E41, Option 1.
    - Neuer Arbeitsgang als Maßnahme gekennzeichnet.
  - Diagramm und Kennzahlen umschaltbar: „Importzeiten“ oder „mit Maßnahmen“.
  - Ein Re-Import, der Zuordnungen über die Arbeitsgang-ID übernimmt und Abweichungen anzeigt.
  - **Entscheidung nötig**, weil F17, F29, F83 und E41 betroffen sind.
- **Aufwand:** L.

### L7 · Takt nur von Hand (Mittel)

- **Üblich:** Der Kundentakt ergibt sich aus Bedarf und Arbeitszeitmodell: Stückzahl je Zeitraum, Schichten, Pausen, geplante Stillstände.
- **Lösungsansatz:**
  - Ein Taktrechner als Hilfe; das Ergebnis bleibt der Takt je Szenario (F59).
  - Szenarien wie „Stückzahl X“ und „Stückzahl Y“ vergleichen.
- **Aufwand:** S–M.

### L8 · Linienaufbau nur als alphabetische Reihe, keine Wegezeiten (Hoch)

- **Stand:**
  - Die alphabetische Reihenfolge der Stationsnamen gilt als Materialfluss (E1b, E14).
  - Jede Station ist ein eigener Taktzyklus ab 0 (E1a).
  - Es gibt keine Wegezeiten (E40) und keine Mehrtakt- oder Doppelstationen.
- **Grenze:**
  - „Vormontagen und Hauptlinie gemeinsam“ (Basis 04) lässt sich nur über die Namensgebung abbilden.
  - Parallele Vormontagen und Zuführpunkte kennt das Modell nicht; die Prüfung über Liniengrenzen hinweg kann deshalb falsch melden oder schweigen.
  - Die Gehwege eines Springers zwischen Stationen fehlen in seiner Belegung.
- **Lösungsansatz:**
  - Ein Liniengraph: Stationen mit Nachfolger und Zuführpunkt.
  - Taktanzahl je Station.
  - Wegezeit je Stationspaar oder pauschal.
  - **Entscheidung nötig**, weil E1a, E1b und E40 betroffen sind.
- **Aufwand:** L.

### L9 · Keine Ergonomie, keine Streuung, keine Simulation (Mittel)

- **Fehlt:**
  - Belastungswerte je Arbeitsgang (z. B. nach EAWS), Auswertung je Mitarbeiter, Rotation.
  - Zeitstreuung, Störungen, Puffer, Modellfolge.
- **Einordnung:** Für ein Workshopwerkzeug ist das vertretbar, gegenüber Planungssuiten eine deutliche Lücke. Ergonomie als zweite Zielgröße ist in der Fahrzeugindustrie verbreitet.
- **Lösungsansatz:**
  - Optionale Spalte „Belastungspunkte“ mit Summe und Grenzwert je Mitarbeiter.
  - Simulation eher über einen Export an Simulationswerkzeuge als selbst bauen.
- **Aufwand:** M (Ergonomie), XL (Simulation).

### L10 · Kennzahlen ohne wirtschaftliche Bewertung (Mittel)

- **Stand:**
  - Vorhanden sind Taktzeit, Mitarbeiterzahl, Personalauslastung, Gesamtarbeitsinhalt und Stationsbelegung.
  - Die theoretische Mindestbesetzung gibt es nur auf der Seite Personalplanung, und zwar fest für 70 Minuten.
- **Üblich:**
  - Bandwirkungsgrad bzw. Abtaktverlust.
  - Mindestbesetzung zum Szenariotakt.
  - Glättungsgrad.
  - Kosten je Einheit sowie Einsparung in Personen und Euro je Jahr zwischen Ist und Ziel.
- **Folge:** Das Ergebnis eines Workshops lässt sich nicht direkt als Business Case zeigen. Gerade das entscheidet beim Kunden über Umsetzung und Folgeaufträge.
- **Lösungsansatz:**
  - Die fehlenden Kennzahlen ergänzen (konfigurierbar nach F10).
  - Stundensatz und Jahresstückzahl als Szenarioeinstellung.
  - Ist/Ziel-Vergleich in Personen und Euro.
- **Aufwand:** S–M.

### L11 · Fertigungsdokumente, Freigabestände und Historie fehlen (Mittel)

- **Stand:**
  - Vorhanden sind die Arbeitsfolge je Mitarbeiter (Excel für A4) und das Diagramm als PNG oder PDF. Der PDF-Bericht ist zurückgestellt (F45).
  - Es fehlen Arbeitsanweisungen mit Bild und eine Standardarbeitskombinationstabelle (Hand-, Maschinen- und Gehzeit).
  - Planungsstände lassen sich nicht freigeben, eine Änderungshistorie fehlt (A6), und Rückgängig wirkt nur in der Sitzung (E17).
- **Lösungsansatz:**
  - PDF-Bericht mit Diagramm, Kennzahlen, Konflikten und Maßnahmen.
  - Standardarbeitsblatt je Mitarbeiter zum Aushang.
  - Planungsstand „freigegeben“ (schreibgeschützt) und eine einfache Versionshistorie je Szenario.
- **Aufwand:** M–L.

### L12 · Keine Schnittstellen außer Excel (Mittel, für den Verkauf Hoch)

- **Fehlt:**
  - Übernahme von Arbeitsplänen aus ERP (z. B. SAP PP) oder PLM.
  - Rückmeldung von Ist-Zeiten aus MES bzw. Betriebsdatenerfassung.
  - Eine programmierbare Schnittstelle (API).
- **Lösungsansatz:** Zuerst eine dokumentierte Import- und Export-Schnittstelle (JSON), später Standardkonnektoren.
- **Aufwand:** L.

### L13 · Personaleinsatz: keine Absicherungsauswertung, keine Rotation (Niedrig)

- **Stand:** Die Qualifikationsmatrix ist gut umgesetzt. Es fehlt eine Auswertung wie „nur eine Person selbstständig“ (in E53 als offen notiert); Rotations- und Einarbeitungsplanung gibt es nicht.
- **Lösungsansatz:** Je Arbeitsgang und Station anzeigen, wie viele Personen ihn selbstständig ausführen können, mit Warnung bei weniger als zwei.
- **Aufwand:** M.

---

## 4 · Grenzen des Rechenmodells

Die folgenden Vereinfachungen sind bewusst so entschieden und sauber umgesetzt. Wer Ergebnisse präsentiert, sollte sie kennen, weil sie bestimmen, was eine Zahl aussagt.

| Annahme                                                                                  | Quelle               | Was das für die Aussage bedeutet                                                                                    |
| ---------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Eine feste Zeit je Arbeitsgang, keine Streuung                                           | F18, F17             | Die Stationshöhe ist der Durchschnittsfall; wie oft der Takt gerissen wird, bleibt unbekannt.                       |
| Zeiten mit zwei Nachkommastellen (0,6 s)                                                 | F84, E21             | Für Arbeitsgänge ausreichend; feine MTM-Bausteine unter 0,01 min sind nicht darstellbar.                            |
| Jede Station ist ein eigener Taktzyklus ab 0; Vorgänger anderer Stationen ohne Wartezeit | E1a                  | Gilt für eine getaktete Fließlinie; Überlappung, Driftbereiche und Taktverbund werden nicht abgebildet.             |
| Fluss = alphabetische Reihenfolge der Stationsnamen                                      | E1b, E14             | Die Namensgebung entscheidet über die Verletzungsprüfung über Stationen hinweg.                                     |
| Mitarbeiter arbeiten nach automatischer Listenplanung                                    | E3                   | Die App legt die Abfolge selbst fest; eine gewollte andere Abfolge lässt sich nur über Vorgänger erzwingen.         |
| Keine Wegezeit zwischen Stationen                                                        | E40                  | Die Belegung von Springern ist zu niedrig, solange Wege nicht als eigener Arbeitsgang erfasst sind.                 |
| Ein Zuschlag je Szenario, nur auf produktive Zeit                                        | P1, E2               | Unterschiedliche Erhol- oder Verteilzeiten je Tätigkeit sind nicht abbildbar; bei Zeiten „mit Vt“ muss er 0 % sein. |
| Nicht zugeordnete Arbeitsgänge zählen nicht                                              | F109, P4             | Bei Unvollständigkeit sehen die Kennzahlen zu gut aus; der Hinweis „unvollständig“ ist daher wichtig.               |
| Mehrere Prozesszeiten einer Station liegen in einer Spur übereinander                    | E44 (offen)          | Bei gleichzeitigem Ablüften mehrerer Teile ist die Darstellung schwer lesbar.                                       |
| Verteilungsvorschlag heuristisch (Simulated Annealing), Suchschritte begrenzt            | E43, RECHENREGELN 6d | Ein guter, kein garantiert bester Vorschlag; über etwa 80 Arbeitsgänge je Station ist die Qualität nicht geprüft.   |
| Personalplanung: Arbeitsinhalt / 70 min                                                  | E38                  | Theoretische Untergrenze, kein Nachweis eines ausführbaren Ablaufs.                                                 |

---

## 5 · Was den Praxisnutzen bremst (N)

### N1 · Datenaufbereitung je Linienabschnitt aufwendig, nur in Excel (Hoch)

- **Stand** (geprüft mit `datenqualitaet.ts`, nur Zählwerte):
  - Die von Hand aufbereiteten Dateien `XT 686 EF - T16-T23 v16` (Ist und Ziel, je 129 Zeilen, 8 Stationen) tragen die Berechnung:
    - 91 % der Arbeitsgänge haben Vorgänger;
    - alle Handzeiten sind einem Mitarbeiter zugeordnet;
    - es gibt 6 bzw. 10 gemeinsame Arbeitsgänge und 5 Prozesszeiten;
    - Importfehler: keine.
  - Die Aufbereitung geschah in Excel. Der Konverter liefert weiterhin keine Vorgänger, legt alle Arbeitsgänge einer Station auf „Mitarbeiter 1“, nutzt ∑t-Zeiten und bildet keine Gruppen (E24, E42). Für weitere Abschnitte, z. B. T01–T11, fällt der Aufwand erneut an.
  - Mehrere Zeiten sind angenommen (E35). Die Qualifikationsmatrix ist nur in einer Testdatei gepflegt.
- **Folge:**
  - Für T16–T23 sind Wartezeiten, Verletzungsprüfung und Verteilungsvorschlag aussagekräftig, solange die angenommenen Zeiten zutreffen.
  - Der Pflegeaufwand für Vorgänger, Mitarbeiter je Zeile, Gruppen und Qualifikation ist die eigentliche Einstiegshürde. Er fällt bei jeder neuen Linie und jedem neuen Kunden wieder an. Ohne diese Pflege liefern die stärksten Funktionen scheinbar genaue, aber nicht belastbare Zahlen.
- **Lösungsansatz:**
  - Datenaufbereitung als eigener Projektschritt mit Verantwortlichem in der Arbeitsvorbereitung.
  - Werkzeuge dafür:
    - automatische Gruppenbildung im Konverter;
    - Vorgänger-Massenfunktionen (L3);
    - eine Anzeige der Datenqualität je Szenario: Anteil mit Vorgängern, Anteil zugeordnet, Zeitquelle.
- **Aufwand:** M–L.

### N2 · Fachliche Abnahme und Plausibilisierung fehlen (Hoch)

- **Stand:** In `03_TESTS.md` ist kein Punkt abgehakt. Pilotabnahme durch die Arbeitsvorbereitung (F47, F53) und die echten Zeiten (E35) stehen aus.
- **Folge:** Ob die errechnete Stationshöhe der beobachteten Wirklichkeit entspricht, ist nicht belegt. Entscheidungen über Personal auf dieser Grundlage wären angreifbar.
- **Lösungsansatz:**
  - Abnahme-Workshop mit der Arbeitsvorbereitung entlang `03_TESTS.md`.
  - Zwei bis drei Stationen gegen gemessene Taktzeiten abgleichen und das Ergebnis dokumentieren.
- **Aufwand:** M.

### N3 · Mitbestimmung des Betriebsrats nicht berücksichtigt (Hoch)

- **Stand:** Die App zeigt Belegung und Überlast je Mitarbeiter und speichert Qualifikationsstufen je Mitarbeiter. Die Pseudonyme lassen sich über den Teamsprecher Personen zuordnen.
- **Folge:** Ein solches System ist geeignet, Leistung oder Verhalten zu überwachen. In Betrieben mit Betriebsrat ist sein Einsatz deshalb in der Regel mitbestimmungspflichtig (§ 87 Abs. 1 Nr. 6 BetrVG). Ohne Betriebsvereinbarung kann der Einsatz gestoppt werden.
- **Lösungsansatz:**
  - Den Betriebsrat früh einbinden.
  - Zweckbindung (Planung, keine Leistungsbeurteilung), Pseudonymisierung und Löschfristen beschreiben (I2).
  - Eine Leserolle für die Mitbestimmung anbieten (I6).
- **Aufwand:** M, organisatorisch.

### N4 · Einarbeitung: viele Konzepte, kein Handbuch, keine Hilfe in der App (Mittel)

- **Stand:** Spuren, Springer, Gruppen, Prozesszeit, Qualifikationsstufen und Ist/Ziel als Rollen setzen Fachwissen und Einweisung voraus. Ein Handbuch gibt es nicht, ebenso wenig ein Beispielprojekt oder Hilfe an den Feldern. Hinzu kommt die Codeeingabe bei jeder Anmeldung.
- **Lösungsansatz:**
  - Kurzanleitung für Workshops und eingebautes Beispielprojekt.
  - Hilfetexte an den Feldern und ein kurzes Schulungsvideo.
- **Aufwand:** M.

### N5 · Der Nutzen endet mit dem Workshop (Mittel)

- **Stand:** Aus einem Zielszenario wird kein Umsetzungsplan.
  - Es gibt keine Maßnahmenliste mit Verantwortlichen und Terminen.
  - Es gibt keinen Aushang zur Standardarbeit (in E49 als Idee notiert).
  - Ob das Ziel nach der Umsetzung erreicht wurde, lässt sich nicht nachmessen.
- **Lösungsansatz:**
  - Maßnahmenliste je Szenario, verbunden mit L6.
  - PDF zum Aushängen an der Station.
  - Ein neues Ist nach der Umsetzung importieren und mit dem Ziel vergleichen (geht heute schon, wird aber nicht als Ablauf angeboten).
- **Aufwand:** M–L.

---

## 6 · Empfohlene Reihenfolge

### Stufe 1 · Pilot absichern (vor dem nächsten Workshop, etwa 2 Wochen)

1. **T3:** E53 in einem Wartungsfenster live nehmen, Migration und Deployment gemeinsam.
2. **T1:** Speichern bei Verbindungsabbruch robust machen (F37).
3. **I3:** Produktiven E-Mail-Versand einrichten und mit echten Postfächern testen.
4. **T6:** `next` aktualisieren und `shadcn` verschieben.
5. **T2:** Fehlerseiten und Fehlerüberwachung einrichten.
6. **I1:** Mindestens eine eigene Entwicklungsdatenbank, damit nicht mehr gegen Kundendaten entwickelt wird.
7. **N2:** Abnahme mit der Arbeitsvorbereitung nach `03_TESTS.md`, mit Abgleich gegen gemessene Taktzeiten.

### Stufe 2 · Übergabe an den Kunden (F41, etwa 1–2 Monate)

- **Betrieb und Recht:** I2, I4, I5, I7, I8, N3.
- **Technik:** T4 (zuerst messen), T5.
- **Daten:** N1 (Datenaufbereitung) und L3 (Vorgängerpflege).
- **Entscheidungen vorab:** L6 (Maßnahmenebene, E41), E17 (Rückgängig über die Sitzung hinaus), E26 (Fristen), E29, E32, E33.

### Stufe 3 · Verkauf an weitere Kunden (eher 6 Monate und mehr)

- **Fachlich:** L1 (Mehrmodell), L2 (linienweite Abtaktung, E52), L4 (Restriktionen, E36), L8 (Linienaufbau), L5, L10, L11, L12.
- **Produkt:** I6 (SSO, Rollen, Mandanten), I9 (Verträge), I10 (Verallgemeinerung).

### Entscheidungen, die vor Stufe 2 fallen sollten

- **Schon als E-Nummer offen:**
  - E17: Rückgängig über die Sitzung hinaus.
  - E26: Aufbewahrungs- und Backupfristen.
  - E29: EU-Verarbeitung und E-Mail-Dienst.
  - E32: Performance-Schwellen.
  - E33: Übergabe.
  - E35: echte Zeiten.
  - E36: Verschiebegrenzen.
  - E41: Ausschließen.
  - E52: stationsübergreifender Vorschlag.
- **Neu zu stellen:**
  - Maßnahmenebene mit Zielzeiten (L6, berührt F17, F29, F83).
  - Mehrmodell-Balancing (L1, berührt F12, F14).
  - Firmenanmeldung und Rollen (I6, berührt A1, A3).
  - Wirtschaftliche Kennzahlen (L10).

---

## Anhang · Prüfergebnisse vom 01.12.2026

| Prüfung                          | Ergebnis                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typprüfung (`npm run typecheck`) | OK                                                                                                                                                  |
| ESLint                           | OK                                                                                                                                                  |
| Unit-Tests                       | 229 von 229 in PowerShell; in Git Bash brechen alle 27 Dateien mit einem Vitest-Startfehler ab (T7)                                                 |
| `npm audit --omit=dev`           | 10 Hinweise (1 kritisch, 9 mittel), überwiegend über `shadcn` (T6)                                                                                  |
| `npm outdated`                   | `next` 16.4.6 verfügbar; sonst kleinere Aktualisierungen                                                                                            |
| Migrationsvorschau (lesend)      | `202611100003_qualification_levels.sql` ausstehend (T3)                                                                                             |
| Git                              | `main` synchron mit `origin/main`; 35 geänderte und 4 neue Dateien nicht committet                                                                  |
| Nicht ausgeführt                 | Browsertests, Datenbanktests, Produktionsbuild (laut Entwicklungsplan zuletzt am 10.11.2026 grün)                                                   |
| Umfang                           | rund 16 500 Zeilen TypeScript in `src/` ohne Tests (rund 20 600 mit Tests), 11 Migrationen, 27 Unit-Testdateien, 17 Browsertestdateien mit 28 Tests |
