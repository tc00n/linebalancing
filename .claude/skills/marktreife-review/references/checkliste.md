# Checkliste Marktreife-Prüfung

Je Prüfpunkt steht hier, wo du nachsiehst, woran du die Lücke erkennst und wie sie im letzten Bericht bewertet wurde (Kennung aus [2026-12-01-marktreife.md](../../../../docs/reviews/2026-12-01-marktreife.md)). Der letzte Stand ist ein Startpunkt, kein Ergebnis: Prüfe neu, ob er noch gilt.

Inhalt:

- [T · Technik und Fehler](#t--technik-und-fehler)
- [I · IT-Betrieb, Recht und Übergabe](#i--it-betrieb-recht-und-übergabe)
- [L · Fachlichkeit](#l--fachlichkeit)
- [N · Praxisnutzen](#n--praxisnutzen)

---

## T · Technik und Fehler

Leitfrage: **Wo verliert die Software Daten, zeigt Falsches an oder fällt aus, und zwar so, dass es Übergabe oder Workshop gefährdet?** Einzelne Codefehler ohne diese Folge gehören in `fullstack-review`.

### T-a · Speichern bei schlechter Verbindung (Stand: T1, Kritisch)

- **Wo:**
  - `src/data/scenario-save-queue.ts`: Was passiert mit der Kette nach einem Fehler?
  - `src/features/workspace/use-scenario-editor.ts`, Funktion `persist`: Läuft die Bearbeitung nach einem Fehler weiter?
  - `src/features/workspace/use-scenario-lock.ts`: Was passiert nach 2 Minuten ohne Verbindung (E27)?
  - Suche nach `beforeunload`, `online`/`offline`-Ereignissen und einer Warteschlange in IndexedDB.
- **Woran erkennbar:**
  - Nach einem Fehler wird nicht automatisch erneut gesendet.
  - Beim Schließen des Tabs kommt keine Warnung.
  - Verlorene Änderungen lassen sich nicht retten.
  - F37 und der entsprechende Punkt in `03_TESTS.md` sind offen.
- **Warum wichtig:** Produktionshallen haben oft lückenhaftes WLAN. Datenverlust im Workshop beschädigt das Vertrauen in das Werkzeug dauerhaft.

### T-b · Fehlerseiten und Fehlerüberwachung (Stand: T2, Hoch)

- **Wo:**
  - `src/app/**/error.tsx`, `global-error.tsx`, `not-found.tsx`.
  - `package.json`: Sentry, OpenTelemetry, Log-Weiterleitung.
  - Wo `InvalidScenarioError` (`src/domain/model/validate.ts`) geworfen und ob er irgendwo abgefangen wird.
- **Woran erkennbar:** Ein Laufzeitfehler zeigt die allgemeine Next.js-Seite, und niemand erfährt davon.

### T-c · Datenbank und Auslieferung gekoppelt? (Stand: T3, Hoch, akut bei offener Migration)

- **Wo:**
  - Migrationsvorschau aus `run-checks.mjs`.
  - `git status` für nicht committete Migrationen und Code.
  - Feldnamen in der neuesten `app_private.scenario_document` und `app_private.write_scenario` mit `src/domain/model/types.ts` im ausgelieferten Commit (`git show HEAD:…`) vergleichen.
- **Woran erkennbar:**
  - Code und Schema passen nur in einer Reihenfolge zusammen.
  - `write_scenario` überschreibt Spalten aus dem Dokument, sodass ein fehlendes Feld still `null` wird.
  - Es gibt keine Prüfung der Schemaversion.
- **Folge prüfen:** Was löscht das nächste automatische Speichern, wenn alter Code auf neues Schema trifft oder umgekehrt? Und was passiert mit Tabs, die während der Umstellung offen sind?

### T-d · Leistung bei Zielgröße (Stand: T4, Mittel)

- **Wo:**
  - F36 (20 Stationen, 500 Arbeitsgänge), E32 (Schwellen offen).
  - `write_scenario`: Schreibt es bei jedem Speichern alles neu?
  - `src/data/cloudScenarioRepository.ts`: Lädt `get()` das ganze Projekt?
- **Billig messbar:** Rechenzeit von `evaluateScenario` und `optimizeStation` mit 500 Arbeitsgängen per Skript im Scratchpad (`npx tsx`, Bausteine aus `src/domain/testing/builders.ts`). Datenbankzeiten nicht gegen Produktion messen, nur gegen Staging oder in einer Rollback-Transaktion.

### T-e · Wartbarkeit mit Fehlerfolge (Stand: T5, Mittel)

- **Wo:**
  - Wie oft `write_scenario` vollständig in `supabase/migrations/` steht (das Skript zählt es).
  - Sehr große Komponenten (`workspace.tsx`, `yamazumi-chart.tsx` > 1000 Zeilen).
  - Logik, die in Datenbank und App doppelt geprüft wird (Gruppen, Qualifikation).
- **Woran erkennbar:** Kopierte Funktionsrümpfe; frühere Fehler, die genau so entstanden sind (K1 vom 26.10.2026).

### T-f · Abhängigkeiten (Stand: T6, Mittel)

- **Wo:** `npm audit --omit=dev` und `npm outdated` (beide im Skript); `dependencies` vs. `devDependencies` in `package.json`.
- **Bewerten:**
  - Ist die Lücke im Betrieb erreichbar? Ein Werkzeug wie `shadcn` läuft z. B. nie im Browser.
  - Gibt es ein Patch-Update?
  - Wird das Paket noch gepflegt (`exceljs`)?
  - Die Scanner einer Kunden-IT melden alles im Produktionsbaum, auch Unerreichbares.

### T-g · Werkzeugkette (Stand: T7, Niedrig)

- **Wo:** Unit-Tests in Git Bash und in PowerShell (am 01.12.2026: in Git Bash brechen alle 27 Dateien mit einem Vitest-Startfehler ab, in PowerShell sind alle 229 Tests grün); CI-Status (`gh run list`); welche Browser Playwright testet.

### T-h · Offene Kleinbefunde (Stand: T8, Niedrig)

- **Wo:** offene U-Befunde im neuesten `*-oberflaeche.md`, offene Befunde im neuesten `*-review.md`, `docs/BACKLOG.md`.

---

## I · IT-Betrieb, Recht und Übergabe

Leitfrage: **Würde die IT eines mittelständischen Industriekunden die Software so in Betrieb nehmen und verantworten? Und könnte NEONEX sie so an einen zweiten Kunden verkaufen?**

### I-a · Getrennte Umgebungen (Stand: I1, Kritisch)

- **Wo:**
  - `docs/CLOUD_SETUP.md` (Vercel-Variablen für Production und Preview), `docs/PHASE2.md` (wogegen `npm run dev` und `e2e:cloud` laufen).
  - `.env.example` (nur Variablennamen, nie Werte ausgeben).
  - `scripts/phase2/migrate.mjs` (von wo migriert wird).
- **Woran erkennbar:** Entwicklung, Tests, Vorschauen und Produktion nutzen dasselbe Supabase-Projekt mit Kundendaten.

### I-b · Datenschutz, Verträge, Löschkonzept (Stand: I2, Kritisch)

- **Wo:**
  - E29 und E26 in `OFFENE_ENTSCHEIDUNGEN.md`.
  - Seiten oder Links zu Impressum und Datenschutz in `src/app/`.
  - Welche personenbezogenen Daten gespeichert sind:
    - E-Mail-Adressen;
    - Belegung je Mitarbeiter;
    - Qualifikationsstufen;
    - `updatedByLabel` (zeigt die E-Mail-Adresse des letzten Bearbeiters).
- **Bewerten:**
  - „Mitarbeiter N“ ist ein Pseudonym und nicht anonym, solange jemand die Zuordnung kennt.
  - Es braucht Auftragsverarbeitungsverträge (NEONEX und Kunde; Supabase; Vercel), ein Verarbeitungsverzeichnis, technische und organisatorische Maßnahmen und Löschfristen.
  - Impressumspflicht für einen öffentlich erreichbaren, geschäftsmäßigen Dienst nach § 5 DDG.
  - Als Risiko mit Zuständigkeit formulieren, nicht als Rechtsurteil.

### I-c · Anmeldung im Betrieb (Stand: I3, Kritisch)

- **Wo:**
  - E29 (SMTP); `docs/CLOUD_SETUP.md` (Zustellung über die Produktivadresse abgenommen?).
  - `src/features/auth/login-form.tsx` (`signInWithOtp`; ist die Registrierung offen?).
  - `supabase/config.toml` (Auth-Einstellungen als Datei?).
- **Woran erkennbar:**
  - Magic-Link ist der einzige Zugang.
  - Ohne eigenen SMTP-Dienst greift der stark mengenbegrenzte Testversand von Supabase.
  - Die Zustellung in Kundenpostfächer ist nicht getestet.

### I-d · Betrieb: Sicherung, Überwachung, Support (Stand: I4, Hoch)

- **Wo:**
  - Gibt es `docs/BETRIEB.md`?
  - Sind Supabase-Tarif und Sicherung (Point-in-Time-Recovery) dokumentiert?
  - Wurde eine Wiederherstellung geprobt?
  - Löschen ist endgültig (E26, kein Papierkorb).
  - Gibt es eine Verfügbarkeitsüberwachung und einen Supportprozess?
- **Woran erkennbar:** Fragen wie „Was tun wir, wenn ein Szenario versehentlich gelöscht wurde?“ oder „Wer merkt, dass die App nicht erreichbar ist?“ hat niemand beantwortet.

### I-e · Sicherheitsnachweis (Stand: I5, Hoch)

- **Wo:**
  - Header in `next.config.ts` und `src/proxy.ts`: Content-Security-Policy, `frame-ancestors`, Referrer-Policy.
  - Offene Registrierung (siehe I-c).
  - Begrenzung der Code-Versuche (E28) und Länge des Codes (`app_private.new_code`).
  - Externer Penetrationstest, Sicherheitsreview aus Phase 10, Prüfpunkte 1–8 in `01_ANFORDERUNGEN.md` Abschnitt 7.
- **Positiv würdigen, wenn vorhanden:** RLS auf allen Tabellen, Schreiben nur über geprüfte Funktionen, Datenbanktests der Rechtematrix, F17 in der Datenbank.

### I-f · Anmeldung, Rollen, Mandanten (Stand: I6, Hoch für Stufe 3)

- **Wo:**
  - `signInWithSSO` oder SAML im Code.
  - Rollen in `project_members` (A1: Owner und Editor, keine Leserolle).
  - Codeeingabe bei jeder Anmeldung (A3).
  - Firmendomain fest in der Migration (`staff_domains`).
  - Gibt es eine Verwaltungsoberfläche für Nutzer und Organisationen?
- **Bewerten:** Industriekunden erwarten Anmeldung über das Firmenkonto (z. B. Microsoft Entra ID), zentrale Benutzerverwaltung und eine Leserolle. Änderungen berühren A1 und A3 → **Entscheidung nötig**.

### I-g · Übergabe an den Kunden (Stand: I7, Hoch)

- **Wo:**
  - F41, E33.
  - Betriebs- und Übergabedokumentation, Benutzerhandbuch.
  - Gesamtexport eines Projekts (heute nur Excel je Szenario).
  - Einstellungen in Supabase und Vercel als Datei oder nur von Hand gesetzt?
  - Ist die Doku aktuell oder teils historisch (z. B. die IPv6-Abschnitte in `CLOUD_SETUP.md`)?
- **Leitfrage:** Könnte ein fremder Dienstleister die App mit den vorhandenen Unterlagen übernehmen, betreiben und aktualisieren?

### I-h · Release-Prozess (Stand: I8, Mittel)

- **Wo:**
  - Versionsnummer in `package.json`, Git-Tags, `CHANGELOG.md`.
  - Geht ein Push auf `main` ohne Freigabe live (`CLOUD_SETUP.md`)?
  - Wartet Vercel auf CI?
  - Nicht committete Arbeit; Verweise in `AGENTS.md` auf Dateien, die es nicht mehr gibt.

### I-i · Rechtliche Produktgrundlagen (Stand: I9, Mittel)

- **Wo:**
  - `LICENSE` bzw. Nutzungsbedingungen.
  - Liste der Fremdlizenzen.
  - Wem gehören die Rechte bei einer Betriebsübernahme durch den Kunden (F41, Basis 27)?
  - Haftungshinweis für Planungsergebnisse.

### I-j · Kundenspezifisches fest eingebaut (Stand: I10, Mittel für Stufe 3)

- **Wo:**
  - `src/domain/staffing/model.ts` (Referenztakt 70), `src/features/staffing/workbook.ts` (ein Dateiformat).
  - `scripts/zeitaufnahme/` (ein Quellformat).
  - `staff_domains` in den Migrationen.
  - Begriffe, Beispiele und Texte, die nur für Eura Mobil passen.
- **Leitfrage:** Was müsste geändert werden, damit ein zweiter Kunde mit anderen Excel-Formaten und anderem Takt die App nutzen kann?

### I-k · Browser und Barrierefreiheit (bisher ohne eigenen Befund)

- **Wo:** `projects` in `playwright*.config.ts` (am 01.12.2026 nur Chromium); Tastaturbedienung und Kontraste laut letztem `*-oberflaeche.md`.
- **Bewerten:** Kunden-IT fragt nach unterstützten Browsern (Edge, Firefox) und Geräten (Tablet im Workshop?). Nur aufnehmen, wenn es eine konkrete Folge hat.

---

## L · Fachlichkeit

Leitfrage: **Bildet die Software eine reale Montagelinie so ab, dass Planer damit bessere Entscheidungen treffen als mit Excel? Und wie weit liegt sie hinter dem, was etablierte Werkzeuge können?**

Der Vergleichsmaßstab mit allen Fähigkeiten, Kennzahlformeln und dem Einsatzkontext steht in [massstab-line-balancing.md](massstab-line-balancing.md). Prüfe dort jede Fähigkeit. Hier steht nur, wo in dieser App nachzusehen ist und wie sie zuletzt bewertet wurde.

| Fähigkeit                                    | Wo in der App nachsehen                                                                        | Stand 01.12.2026                 |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------- |
| Mehrmodell, Variantenmix                     | Basis 12, F14, F137; ein Szenario = eine Variante                                              | L1 Kritisch                      |
| Automatische Abtaktung                       | `src/domain/optimize/optimize.ts` (nur eine Station), E43, E52                                 | L2 Hoch                          |
| Vorranggraph, Pflege der Vorgänger           | Vorgänger als ID-Liste, E47 (Graph), E36 Option 3, Konverter setzt keine Vorgänger (E24)       | L3 Mittel (v16 zu 91 % gepflegt) |
| Zonen, Betriebsmittel, feste Stationen       | F77, E36                                                                                       | L4 Hoch                          |
| Zeitdaten, Herkunft, Streuung                | F17, F18, F84, E21, E24 (∑t), E35 (angenommene Zeiten)                                         | L5 Hoch                          |
| Verbesserungen im Ziel abbilden              | F17, F29, F83, E41; Umweg über eine eigene Ziel-Datei (E48, F137)                              | L6 Mittel (Umweg über Excel)     |
| Takt aus Bedarf                              | F59 (Takt von Hand)                                                                            | L7 Mittel                        |
| Linienaufbau, Wege, Mehrtaktstationen        | E1a, E1b, E14, E40, Basis 04                                                                   | L8 Hoch                          |
| Ergonomie, Streuung, Simulation              | keine Felder dafür                                                                             | L9 Mittel                        |
| Wirtschaftliche Kennzahlen                   | `src/features/workspace/kpi-bar.tsx`, `src/domain/calc/evaluate.ts`, Personalplanung (fest 70) | L10 Mittel                       |
| Standardarbeit, Berichte, Freigabe, Historie | `src/features/export/`, F45, A6, E17                                                           | L11 Mittel                       |
| Schnittstellen                               | nur Excel                                                                                      | L12 Mittel (für Verkauf hoch)    |
| Personaleinsatz, Qualifikation               | F141, F143, E53 („Absicherung“ offen)                                                          | L13 Niedrig                      |
| Ablaufplanung, Parallelität, Prozesszeiten   | `src/domain/calc/schedule.ts`, F134, F135, F140, RECHENREGELN                                  | Stärke                           |
| Szenarien, Vergleich, Export                 | F110–F118, F137, E18, E19, E49                                                                 | Stärke                           |

Prüfe außerdem neue F-Nummern seit dem letzten Bericht: Schließen sie eine Lücke ganz, teilweise oder gar nicht? Eine Lücke, die nur teilweise geschlossen ist, bleibt offen, und der Befund nennt den neuen Stand.

**Kritikalität fachlicher Lücken** richtet sich nach dem Einsatzfall (siehe Abschnitt „Einsatzkontext“ im Maßstab), nicht nach dem Marktstandard allein. Eine Lücke ist kritisch, wenn die App ohne die Fähigkeit für den Kunden **falsche oder nicht umsetzbare Ergebnisse** liefert. Fehlender Komfort macht sie nicht kritisch.

---

## N · Praxisnutzen

Leitfrage: **Angenommen, die Software ist fehlerfrei: Wird sie beim Kunden tatsächlich genutzt, und entsteht ein messbarer Mehrwert?**

### N-a · Belastbarkeit der Eingangsdaten (Stand: N1, Hoch)

Am 01.12.2026 war die Datei v16 für T16–T23 gut aufbereitet: 91 % der Arbeitsgänge mit Vorgängern, Gruppen und Prozesszeiten, alles zugeordnet. Die Pflege geschah aber von Hand in Excel.

- **Wo:**
  - E24 (Konverter: ∑t, alles auf Mitarbeiter 1, keine Vorgänger), E35 (angenommene Zeiten), E42 (Gruppen nicht automatisch).
  - **Immer zuerst messen statt aus der Doku schließen.** Liegen Importdateien lokal vor, werte jede aktuelle Datei mit `scripts/datenqualitaet.ts` aus. Die Doku beschreibt den Konverterstand; von Hand nachgepflegte Dateien können viel besser sein. Am 01.12.2026 führte genau diese Verwechslung zunächst zu einer zu strengen Einstufung.
- **Bewerten:**
  - Ohne Vorgänger sind Wartezeiten, Verletzungsprüfung und Verteilungsvorschlag fachlich leer.
  - Ohne echte Zeiten je Mitarbeiter sind Stationshöhe (F90) und Personalauslastung nicht aussagekräftig.
  - Den Pflegeaufwand je Linie schätzen, denn er ist die eigentliche Einstiegshürde.

### N-b · Fachliche Abnahme (Stand: N2, Hoch)

- **Wo:** abgehakte Punkte in `03_TESTS.md` (das Skript zählt sie), F47, F53; gibt es einen dokumentierten Abgleich errechneter Stationshöhen mit gemessenen Taktzeiten?
- **Bewerten:** Ohne Abnahme und Plausibilisierung sind Personalentscheidungen auf Basis der App angreifbar.

### N-c · Mitbestimmung und Akzeptanz (Stand: N3, Hoch)

- **Wo:** Welche Auswertungen je Mitarbeiter es gibt: Belegung, Überlast, Qualifikationsstufe, Arbeitsfolge je Mitarbeiter.
- **Bewerten:** Eine technische Einrichtung, die geeignet ist, Leistung oder Verhalten zu überwachen, ist in Betrieben mit Betriebsrat in der Regel mitbestimmungspflichtig (§ 87 Abs. 1 Nr. 6 BetrVG). Als Risiko mit Zuständigkeit formulieren.

### N-d · Einarbeitung (Stand: N4, Mittel)

- **Wo:**
  - Gibt es ein Benutzerhandbuch, eine Kurzanleitung, Hilfetexte in der App oder ein Beispielprojekt?
  - Wie viele Fachbegriffe muss ein neuer Nutzer kennen (Spur, Springer, Gruppe, Prozesszeit, Stufen, Ist/Ziel-Rolle)?
  - Wie hoch sind die Hürden bei der Anmeldung (Codeeingabe bei jeder Anmeldung)?

### N-e · Nutzen über den Workshop hinaus (Stand: N5, Mittel)

- **Wo:**
  - Wird aus einem Zielszenario ein Umsetzungsplan (Maßnahmen, Verantwortliche, Termine)?
  - Gibt es einen Aushang zur Standardarbeit?
  - Kann man nach der Umsetzung nachmessen (neues Ist importieren und mit dem Ziel vergleichen)?

### N-f · Wirtschaftlicher Nachweis (bisher in L10 enthalten)

- **Leitfrage:** Kann der Projektverantwortliche nach dem Workshop in einem Satz sagen, was das Ergebnis wert ist, in Personen und in Euro je Jahr? Wenn nicht, fehlt der Hebel für Umsetzung und Folgeaufträge.
