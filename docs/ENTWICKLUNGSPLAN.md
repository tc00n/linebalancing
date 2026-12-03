# Entwicklungsplan – NEONEX Line Balancing (MVP)

## Kontext

Für das Projekt Eura Mobil / Arbeitsvorbereitung entsteht eine Line-Balancing-Webanwendung mit Excel-Import, interaktivem Yamazumi, manueller Umverteilung, Szenarien, Vergleich und Export. Verbindlich ist die Spezifikation unter [`spezifikation/`](spezifikation/) (README, 01_ANFORDERUNGEN mit Basis 1–27, F1–F131 und P1–P6, 02_DATENMODELL als Vorschlag, 03_TESTS als Abnahmecheckliste). Die Referenz „NEONEX Workshop Hub“ (Repo Prozesshaus) wird nicht herangezogen (E31 entfällt). Die Anmeldung wird nach der Beschreibung in 01_ANFORDERUNGEN, Abschnitt 7, umgesetzt.

Freigegeben am 26.10.2026. Fachliche Lücken stehen in [`OFFENE_ENTSCHEIDUNGEN.md`](OFFENE_ENTSCHEIDUNGEN.md) und werden nicht eigenmächtig gefüllt.

Leitlinien, die alle Phasen betreffen:

- **Importierte Zeiten sind unveränderlich (F17).** Das wird in der Datenbank durchgesetzt (Trigger und Spaltenrechte), nicht nur in der Oberfläche.
- **Rechenkern zuerst.** Parallelität, Wartezeiten, Stationshöhe und KPIs liegen in einem reinen TypeScript-Modul ohne UI und ohne Datenbank, testgetrieben entwickelt.
- **Sicherheit serverseitig.** RLS, geprüfte `security definer`-Funktionen und Szenariosperren in Postgres. Das Frontend ist nie die einzige Schutzschicht.

---

## 1 · Analyse: Widersprüche und Präzisierungen

### 1a · In der Spezifikation bereits aufgelöst (spätere Entscheidung gilt)

| Früher                                                | Später, gilt                                                          | Auswirkung                                            |
| ----------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------- |
| Basis 09: eine einheitliche Taktzeit                  | F59: Takt pro Szenario                                                | `takt_min` am Szenario                                |
| Basis 13 und F4/F9/F16: Verschiebungsvorschläge       | F43: nicht im MVP                                                     | Phase „Später“                                        |
| Basis 17: Ausgangszustand plus ein Ziel               | F24/F110/F114: beliebig viele Szenarien, Ist/Ziel sind Ansichtsrollen | Reiter mit Dropdown                                   |
| Basis 21: Rollen allgemein                            | A1/F39: genau ein Owner plus Editoren, kein Viewer                    | zwei Rollen                                           |
| Basis 11 und F8: räumliche Grenzen                    | F77: werden vom Anwender beurteilt, nicht modelliert                  | nur Vorgängerprüfung wird automatisiert               |
| F21: Parallelität über Reihenfolge plus Kennzeichnung | F54/F55: explizite Vorgänger-IDs plus Mitarbeiterzuordnung            | keine eigene Parallelitätsspalte im Template          |
| F56: längster Mitarbeitereinsatz                      | F90: inklusive Wartezeit                                              | Höhe = max. Belegungsdauer                            |
| F57: globaler Zuschlag                                | F60/P1: pro Szenario, auf Mitarbeiter-Gesamtzeit                      | siehe offene Entscheidung E2                          |
| F107: Personalauslastung ohne Wartezeit               | F108: inklusive Wartezeit, Nenner = MA-Anzahl × Takt                  | „belegungsbezogene“ Auslastung, im UI so benennen     |
| F113: farbliche Markierung                            | F116: zusätzlich ein Symbol                                           | beides                                                |
| F35: PDF-Bericht                                      | F45: im MVP nur Excel und Diagramm                                    | PDF-Bericht später                                    |
| F23: Ist frei bearbeitbar, F5: Vergleichbarkeit       | F118: in der Vergleichsansicht nur Ziel editierbar                    | Ist bleibt außerhalb der Vergleichsansicht editierbar |

### 1b · Echte Widersprüche und Lücken, die eine Entscheidung brauchen

→ Diese stehen vollständig in [OFFENE_ENTSCHEIDUNGEN.md](OFFENE_ENTSCHEIDUNGEN.md). Die schwerwiegendsten sind:

1. **Zeitachse bei stationsübergreifenden Vorgängern (F62, P3).** In einer Fließlinie läuft eine vorgelagerte Station im vorherigen Takt. Ein Vorgänger an einer _vorgelagerten_ Station ist also erfüllt und darf keine Wartezeit erzeugen. Ein Vorgänger an einer _nachgelagerten_ Station ist dagegen eine Verletzung. Die physische Reihenfolge der Stationen ist aber **nirgends definiert**: F32 sortiert alphabetisch und sagt ausdrücklich „nicht die physische Abfolge“. Zusätzlich gibt es Vormontagen parallel zur Hauptlinie (Basis 04). Ohne Klärung ist weder die Wartezeit noch die Verletzungsprüfung bei stationsübergreifenden Vorgängern eindeutig berechenbar.
2. **Wie entsteht ein zweites Szenario derselben Variante?** F24 erlaubt mehrere Szenarien, F29 verbietet das Anlegen von Schritten in der App, F83 verbietet die „automatische Übernahme aus einem bestehenden Szenario“, und F88 nimmt den Dateinamen als Varianten- _und_ Szenarionamen. Unklar ist damit: (a) ob „Szenario duplizieren“ erlaubt ist (für Ist/Ziel praktisch nötig), (b) ob ein erneuter Import derselben Datei zur bestehenden Variante oder zu einer neuen Variante gehört, (c) was gilt, wenn ein Re-Import andere IDs oder Zeiten enthält. Das widerspricht dem Hinweis im Datenmodell „dieselbe importierte Zeit in allen Szenarien“.
3. **Station mit Mitarbeiter-Lanes oder gestapelter Balken.** F2/F14 verlangen gestapelte Schritte je Station, F90 eine Höhe gleich dem längsten Mitarbeiter, F70 „parallel nicht künstlich nacheinander“. Ein klassisch gestapelter Stationsbalken summiert die Arbeit aller Mitarbeiter und liefert damit die **falsche Höhe**. Korrekt wäre eine Stationsspalte mit nebeneinanderliegenden Mitarbeiter-Lanes. Dann muss aber geklärt werden, worin sich Stations- und Mitarbeiteransicht (F7/F102) unterscheiden.
4. **Bearbeitungsreihenfolge je Mitarbeiter.** `Reihenfolge` ist Pflicht (F30), laut F70 wird die Reihenfolge jedoch aus Vorgängern und Belegung _abgeleitet_. Das betrifft direkt die Berechnung der Wartezeiten.
5. **Strenge Validierung (F81/F84/F86) und Prototyp mit der echten XT-686-EF-Datei (F131).** Die echte Datei hat leere IDs und mehrere Zeitspalten, und Excel-Formelzellen liefern meist mehr als zwei Nachkommastellen. Außerdem ist die Datei nicht im ZIP enthalten.
6. **Hash-Route `/#/join/CODE` (Referenz-SPA) und Next.js App Router.** Technisch lösbar, siehe Phase 2. Das Fragment wird bewusst beibehalten, weil es nicht an Server oder Logs übertragen wird (Prüfpunkt 8).
7. **Datenmodell-Vorschlag mit `owner_email` und `email`.** Prüfpunkt 5 verlangt eine sichere Zuordnung zum verifizierten Auth-Nutzer. Deshalb wird `user_id` (auth.uid) der Schlüssel und die E-Mail nur Anzeige.
8. **Kategorien: Geltungsbereich.** Das Datenmodell sieht sie projektweit (`project_id`), F76/F65 sehen sie je Szenario (inklusive Undo).

---

## 2 · Offene Entscheidungen

Siehe [OFFENE_ENTSCHEIDUNGEN.md](OFFENE_ENTSCHEIDUNGEN.md) (E1–E33, inklusive Rechenbeispiel zur Freigabe). Dort wird der Entscheidungsstatus gepflegt.

---

## 3 · Architektur

### Technik

- **Next.js (App Router), TypeScript strict, Tailwind, shadcn/ui** im NEONEX-Theme.
- **Supabase** in der EU-Region Frankfurt: Auth (Magic-Link PKCE), Postgres, RLS. Anbindung über `@supabase/ssr`, mit Session-Refresh in Middleware bzw. Proxy.
- **Client-State:** Zustand-Store je aktivem Szenario mit Command-Pattern für Undo/Redo, dazu eine eigene Sync-Engine (Outbox).
- **Drag-and-drop:** `@dnd-kit`. **Diagramm:** eigene DOM/SVG-Komponenten, keine Chart-Bibliothek, weil segmentgenaues DnD, Wartesegmente und Lanes mit Recharts und ähnlichen Bibliotheken nicht sauber umsetzbar sind.
- **Excel:** `exceljs` für Lesen (im Browser) und Schreiben. Die SheetJS-Version auf npm ist veraltet.
- **Validierung:** `zod`. **Tests:** Vitest plus `fast-check` (Rechenkern), pgTAP über `supabase test db` (RLS), Playwright (E2E).
- **Datenfluss für EU und Minimierung:** Excel wird im Browser geparst und direkt über RPC an Supabase übertragen. Vercel liefert vor allem die App aus und verarbeitet möglichst keine Produktionsdaten.

### Projektstruktur

```
linebalancing/                     # Repo AUSSERHALB von OneDrive empfohlen (node_modules/Sync)
├─ docs/                           # Spezifikation (kopiert), OFFENE_ENTSCHEIDUNGEN.md, RECHENREGELN.md, BETRIEB.md
├─ supabase/
│  ├─ migrations/                  # 001_auth_projects, 002_scenario_data, 003_functions, 004_locks …
│  ├─ tests/                       # pgTAP: RLS-Matrix je Rolle × Tabelle × Operation
│  └─ seed.sql                     # nur lokal
├─ src/
│  ├─ app/
│  │  ├─ login/  auth/callback/    # Magic-Link, PKCE-Exchange
│  │  ├─ join/                     # liest #CODE client-seitig, entfernt ihn aus der URL
│  │  └─ (app)/projects/
│  │     ├─ page.tsx               # Projektauswahl (E25), Projekt anlegen (Staff)
│  │     └─ [projectId]/
│  │        ├─ layout.tsx          # Mitgliedschafts-Gate
│  │        ├─ page.tsx            # Varianten & Szenarien
│  │        ├─ import/             # Import-Wizard
│  │        ├─ workspace/          # Yamazumi, ?ist=&ziel=&compare=1
│  │        └─ settings/           # Code, Mitglieder, Projekt löschen (Owner)
│  ├─ domain/                      # REIN: kein React, kein Supabase
│  │  ├─ model/                    # Typen: Scenario, Station, Employee, Step, Predecessor, Category
│  │  ├─ calc/                     # schedule.ts, occupancy.ts, allowance.ts, kpis.ts, rounding.ts
│  │  ├─ checks/                   # cycles.ts, predecessorViolations.ts, completeness.ts
│  │  ├─ import/                   # parseWorkbook.ts, germanNumber.ts, validateRows.ts, filename.ts
│  │  ├─ export/                   # excelExport.ts, chartExport.ts
│  │  ├─ compare/                  # matchStations.ts (Label), diffSteps.ts (externe ID)
│  │  └─ ops/                      # Operationen + Inverse (Undo), apply.ts
│  ├─ data/                        # supabase client/server, repositories, sync/outbox.ts, sync/lock.ts
│  ├─ features/
│  │  ├─ auth/  projects/  import/
│  │  ├─ yamazumi/                 # Chart, StationColumn, EmployeeLane, StepSegment, WaitSegment, TaktLine, Axis, DnD
│  │  ├─ workspace/                # Toolbar, ScenarioTabs, KpiBar, FilterBar, DetailPanel, ConflictPanel, SyncStatus
│  │  └─ compare/
│  ├─ components/ui/               # shadcn
│  └─ lib/                         # de-DE-Formatierung, utils
└─ tests/e2e/
```

### Datenbank (Vorschlag; Feldnamen sind technisch)

- `staff_domains(domain)`, `projects(id, name, owner_id, …)`, `project_members(project_id, user_id, role owner|editor, joined_via)`
- `project_codes(project_id, code_hash, created_at)`: **kein SELECT-Grant**, nur über Funktionen erreichbar
- `member_sessions(project_id, user_id, auth_session_id, verified_at)`: setzt **„Code bei jeder Anmeldung“** serverseitig durch (Prüfpunkt 1/A3). RLS prüft `auth.jwt()->>'session_id'`. Nach dem Logout wird für die neue Sitzung wieder der Code verlangt. Owner und Staff sind ausgenommen.
- `code_attempts(user_id, at, success)`: Rate-Limit (E28)
- `variants`, `scenarios(takt_min, allowance_pct, version, updated_at, updated_by)`, `scenario_locks(scenario_id, holder_user_id, holder_session, expires_at)`
- `stations(scenario_id, label)`, `employees(station_id, label)`
- `steps(scenario_id, external_step_id, description, time_min, sequence, imported_station_label, imported_employee_label, station_id, employee_id NULL, category_id, updated_at, updated_by)`, mit `UNIQUE(scenario_id, external_step_id)`
- `step_predecessors(scenario_id, step_id, predecessor_step_id)`, `categories(...)` (Geltungsbereich nach E11)
- Jede Tabelle trägt `project_id` (denormalisiert), damit die RLS-Prüfung einfach und schnell bleibt.

**Unveränderlichkeit (F17):** `REVOKE UPDATE ON steps`, dann nur `GRANT UPDATE(station_id, employee_id, category_id, sequence)`. Zusätzlich ein `BEFORE UPDATE`-Trigger, der jede Änderung an `time_min`, `external_step_id` und `scenario_id` ablehnt. Das gilt auch für `security definer`-Funktionen. Ein pgTAP-Test beweist es.

**Schreibpfad:** Direktes INSERT, UPDATE und DELETE auf Szenariodaten ist für `authenticated` gesperrt. Alle Änderungen laufen über `apply_scenario_ops(scenario_id, expected_version, ops jsonb)`. Die Funktion prüft Mitgliedschaft und Sitzung, **gültige Sperre des Aufrufers** (F51/F58) und `version`. Sie wendet atomar an, erhöht `version` und setzt `updated_by` (F38). Der Import läuft über `import_scenario(...)`, das **serverseitig erneut validiert** (Zeit > 0, IDs eindeutig, Zyklen, Station vorhanden).

---

## 4 · Phasen (klein, aufeinander aufbauend)

Jede Phase endet mit grünen Tests und einem Demo-Stand.

### Phase 0 – Fundament

- Repo außerhalb von OneDrive anlegen, Git, Next.js, Tailwind, shadcn, ESLint/Prettier, Vitest, Playwright, CI (Lint, Typecheck, Test).
- Supabase-Projekt (EU) und lokale Supabase-CLI, Env-Handling (Service-Role-Key nie im Client und nie mit `NEXT_PUBLIC_`).
- `docs/OFFENE_ENTSCHEIDUNGEN.md` aus Abschnitt 2 erstellen, NEONEX-Theme-Tokens (E30).
- **Anforderungen:** Basis 22/24, F41 (Übergabefähigkeit von Anfang an), F46.

### Phase 1 – Rechenkern (rein, testgetrieben)

- Domain-Typen. `schedule()`: Planung je Mitarbeiter nach E1/E3/E5 mit Start- und Endzeiten, Wartesegmenten und Konflikten (Deadlock, Vorgängerverletzung). `occupancy()`, `allowance()` (parametrisiert nach E2), `kpis()` (Stationsbelegung, Personalauslastung nach F108, MA-Anzahl, Gesamtarbeitsinhalt, Unvollständigkeit), `checks/` (Zyklen, unbekannte IDs, Selbstverweise, stationsübergreifende Verletzungen), Rundung nur in der Ausgabe (P2).
- **Property-Tests (fast-check):** Importzeiten bleiben unverändert. Ein Mitarbeiter hat keine überlappenden Schritte (F55). Start ≥ Ende aller (zugeordneten) Vorgänger. Wartezeit ≥ 0. Belegung = produktiv + Wartezeit. Stationshöhe = max. Belegung, Wartezeit nicht doppelt gezählt (F90). Nicht zugeordnete Schritte beeinflussen keine KPI (F109). Das Ergebnis ist unabhängig von der Eingabereihenfolge der Arrays.
- **Golden-Tests:** Das Rechenbeispiel aus Abschnitt 2 plus die Sollwerte der Arbeitsvorbereitung (E7).
- **Anforderungen:** F6, F13, F44, F50 (Berechnung), F54, F55, F56/F90, F57/F60/P1, F62, F63/F66, F70 (Ablaufreihenfolge), F107/F108, F109/F117/P4, P2, P3.

### Phase 2 – Datenbank, Auth und RLS (analog Workshop Hub)

- Migrationen wie oben. Funktionen: `create_project` (nur Staff-Domains), `redeem_project_code` (Rate-Limit, ergibt Editor plus `member_sessions`), `rotate_code` (entzieht allen Code-Mitgliedern die Mitgliedschaft), `get_project_code` (nur Owner), `remove_member` (Owner), `leave_project`, `delete_project` (Owner, Bestätigung durch Eingabe des Projektnamens, F40).
- RLS für SELECT, INSERT, UPDATE und DELETE auf **allen** Tabellen. Die pgTAP-Matrix prüft Owner, Editor, Nicht-Mitglied, Editor ohne Code-Sitzung und anonym.
- Frontend: Login mit E-Mail und Code, `/auth/callback` (PKCE, gleicher Browser), `/join#CODE` mit Vorbelegung, wobei der Code nach Einlösung per `history.replaceState` entfernt wird. Gate, Projektliste und Projektwechsel, Logout, Erhalt von Sitzung und aktivem Projekt nach Reload. Der lokale Dev-Modus ist nur hinter einem Env-Flag aktiv und im Build für Produktion ausgeschlossen.
- **Anforderungen:** Basis 21/23/25, F39, F40 (Grundgerüst), A1/A3, Prüfpunkte 1–5 und 8, E25.

### Phase 3 – Excel-Import

- Template-Download mit den Blättern `Arbeitsgänge` und `Ausfüllanleitung` (F89). Den Template-Entwurf zur Freigabe vorlegen (E23).
- Parser: deutsches Komma sowie numerische Zellen (F80), Prüfung auf zwei Nachkommastellen (F84/E21), Zeit > 0 (F85), Station Pflicht (F86), IDs eindeutig je Variante (F69), Vorgänger mit `;` (F74), Zyklen, Selbstverweise und unbekannte IDs (F79/F87), MA optional mit Warnung (F78), MA-Anzahl je Station ableiten (F82), Dateiname als Name (F88).
- Vorschau-Tabelle mit Zeilen- und Feldbezug, Inline-Korrektur, erneute Prüfung und Übernahme erst ohne blockierende Fehler (F31/F79/F81/F87).
- `import_scenario`-RPC mit serverseitiger Neuvalidierung. Jeder Import erzeugt ein neues Szenario (F22/F83), Hierarchie nach E20.
- **Anforderungen:** Basis 05–08/12, F12 (Import), F14, F18–F20, F22, F29, F30, F31, F68, F69, F72–F89, F131 (nach E24).

### Phase 4 – Yamazumi lesend

- Horizontal scrollbare Fläche, Stationen sortiert (F32/E14), sticky Stationsköpfe, Zeitachse und Taktlinie mit Wert (F91/F94), MA-Anzahl unter der Station (F105).
- Stationsansicht und Mitarbeiteransicht (F7/F92/F102/E9), Wartesegmente optisch eigenständig (F63/F66/F97), nicht zugeordnete Schritte in Warnfarbe (F67/E10), Überlast rot (F3/F106).
- Separate Regler für Breite und Skala (F98), konfigurierbare Segmentlabels (F71), Tooltip (F99).
- KPI-Leiste mit Szenarioname plus 3–4 Haupt-KPIs, weitere aufklappbar und konfigurierbar (F10/F101/F124/F130), Unvollständigkeitshinweis (P4).
- Detailpanel als Overlay rechts, Zeit schreibgeschützt (F33/F123/F126). Layout: Navigation, dann Filter und KPIs, dann Diagramm (F120).
- **Anforderungen:** Basis 14/16, F2, F3, F7, F10, F32, F33 (lesend), F63, F66, F67, F70 (Darstellung), F71, F91, F92, F94, F97–F99, F101, F102, F105, F106, F120, F123, F124, F126, F130.

### Phase 5 – Bearbeiten, Sperre, Autosave

- Szenariosperre: Erwerb beim Öffnen zur Bearbeitung, Heartbeat-Lease, Freigabe beim Verlassen (`pagehide` plus explizit), Ablauf serverseitig (F58/F64/E27). Ein zweiter Nutzer wird gewarnt und schreibgeschützt (F51).
- Operationen: Station wechseln, wodurch der MA entfernt wird (F61/F95), MA zuweisen (F100), Vorgänger bearbeiten (F12), Reihenfolge (E3), Kategorie und Farbe (F27/F93/F97), Takt (F59), Zuschlag mit Validierung (F60).
- DnD zwischen Stationen ohne Dialog, außer bei verletzten Vorgängerbeziehungen: dann Rückfrage vor dem Verschieben (E50/F139). Beim Ziehen werden alle Ziele markiert, Ziele mit Restriktionsproblemen gesondert (F28/F95/F129). Sofortige Neuberechnung (F11/F50).
- Konfliktübersicht und Kennzeichnung „Szenario konfliktbehaftet“ (F8/F15). Keine UI zum Anlegen von Stationen oder Schritten (F29).
- Autosave über `apply_scenario_ops` mit Versionsprüfung (F25). Statussymbole gespeichert, ausstehend, Fehler, gesperrt (F119). Letzte Änderung mit Bearbeiter (F38).
- **Anforderungen:** Basis 10/11/15/19/20, F1, F8, F11, F12, F15, F17 (UI), F23, F25, F27, F28, F48, F50, F51, F58, F59, F60, F61, F64, F93, F95, F97, F100, F119, F127, F129.

### Phase 6 – Undo/Redo und Offline-Robustheit

- Command-Stack je Szenario (F26/F65 inklusive Kategorie, Takt und Zuschlag; Geltung nach E17). Undo erzeugt Inverse-Operationen, die normal gespeichert werden.
- Outbox in IndexedDB: Änderungen als „ausstehend“ markieren, Retry mit Backoff. Erfolg wird erst nach Serverbestätigung angezeigt (F37). Bei Versions- oder Sperrkonflikt wird **nicht überschrieben**: Die Änderung bleibt ungesendet und der Nutzer wird informiert (F51/F37).
- **Anforderungen:** F26, F37, F65, F119.

### Phase 7 – Szenarien und Vergleich

- Szenarioliste je Variante, Umbenennen (F24), ggf. Duplizieren (E20). Ist- und Ziel-Reiter mit je einem Dropdown, gleiche Auswahl erlaubt und sichtbar gekennzeichnet (F103/F110/F114/F115).
- Vergleichsansicht über einen Button (F122): zwei Diagramme, gemeinsame Skala über max. Höhe und beide Taktlinien (F112), synchrones horizontales Scrollen (F104), Abgleich der Stationen über die Bezeichnung mit leeren Lücken (F111), Verschiebungsfarbe plus Symbol (F113/F116), Ist schreibgeschützt und Ziel editierbar (F118). Es wird nur das aktiv bearbeitete Szenario gesperrt.
- **Anforderungen:** Basis 17, F5, F24, F48, F49, F103, F104, F110–F118, F122.

### Phase 8 – Suche, Filter, Vollbild, Responsiv

- Suche nach ID und Beschreibung, kombinierte Filter (Station, MA, Kategorie), aktive Filter als Chips mit Zurücksetzen (F96/F121). Gefilterte Ansicht deutlich gekennzeichnet, KPI-Bezug nach E8 (F128).
- Vollbild mit ausblendbaren Bedienelementen und KPIs (F34). Layouts für Laptop, Desktop und Workshop-Bildschirm (F125).
- **Anforderungen:** F34, F96, F121, F125, F128.

### Phase 9 – Export

- Excel-Export mit aktualisierten Stations- und MA-Zuordnungen, Zeiten unverändert (F35/E19).
- Diagrammexport als PNG und/oder PDF mit Stationsbezeichnungen und numerischer Taktlinie (F45/F52/E18).
- **Anforderungen:** Basis 18, F35 (MVP-Teil), F45, F52.

### Phase 10 – Härtung, Betrieb, Abnahme

- Performance-Test mit 20 Stationen und 500 Schritten (F36/E32). Sicherheitsreview (RLS-Matrix, Code-Brute-Force, Sitzungen, E-Mail-Wechsel; Prüfpunkte 3–5). Produktiver SMTP-Versand.
- EU-Datenflüsse dokumentieren (E29), Lösch- und Backupkonzept (E26). `BETRIEB.md` mit Übergabe, Geheimnissen, Migration und Datenexport (F41).
- Praxistest und Freigabe durch die Arbeitsvorbereitung anhand von `03_TESTS.md` als Abnahmeprotokoll (F47/F53/P5).
- **Anforderungen:** Basis 26/27, F36, F40 (Endausbau), F41, F47, F53, P5, Sicherheitsprüfpunkte 1–8.

### Später (nicht MVP)

F4/F9/F16/F43 (Verschiebungsvorschläge), F35 PDF-Bericht, komplexe Ressourcenabhängigkeiten (F44), Revisionshistorie (A6).

---

## 5 · Zuordnung der Abnahmecheckliste (03_TESTS) zu den Phasen

| Block in 03_TESTS                     | Phase                                    |
| ------------------------------------- | ---------------------------------------- |
| Excel-Import                          | 3                                        |
| Berechnung                            | 1 (Logik), 4 (Anzeige)                   |
| Yamazumi und Workshop-Bedienung       | 4, 5, 8                                  |
| Szenarien und Vergleich               | 5, 6, 7                                  |
| Benutzer, Sicherheit, Datenintegrität | 2, 5, 10                                 |
| Export und Pilot-Freigabe             | 9, 10                                    |
| „Vor Abnahme explizit entscheiden“    | E2, E7, E27, vor Ende von Phase 1 bzw. 5 |

## 6 · Verifikation

- `npm run test`: Vitest (Rechenkern mit Golden- und Property-Tests, Import-Validierung, Ops/Undo).
- `supabase test db`: pgTAP-RLS-Matrix, Unveränderlichkeit von `time_min`, Sperr- und Versionsprüfung in `apply_scenario_ops`, Rate-Limit.
- `npx playwright test`: Login-Flow (lokal mit Inbucket/Mailpit), Import mit Fehlervorschau, DnD mit anschließender Neuberechnung, zweiter Browser-Kontext wird durch die Sperre blockiert, Offline-Simulation mit Outbox, Vergleichsansicht, Exporte.
- Manuelle Abnahme mit der Arbeitsvorbereitung anhand von `03_TESTS.md`.

## 7 · Nächster Schritt nach Freigabe

Stand 26.10.2026: Phase 0 und Phase 1 (Rechenkern) sind abgeschlossen; E1–E7, E14 und E34 sind entschieden, siehe [`RECHENREGELN.md`](RECHENREGELN.md).

**Geänderte Reihenfolge (Entscheidung 26.10.2026):** Die App wird zunächst nur von einer Person genutzt. Deshalb folgen jetzt **Phase 3 (Import) und Phase 4 (Yamazumi lesend) ohne Datenbank**; Szenarien werden bis dahin nur im Browser des Geräts gespeichert (IndexedDB). Danach folgt Phase 2 mit einem Supabase-Cloud-Projekt in Frankfurt als Entwicklungsdatenbank (Docker ist nicht verfügbar). Die Browser-Speicherung wird dann abgelöst. Der Datenzugriff wird hinter einer Schnittstelle gekapselt, damit der Wechsel ohne Umbau der Oberfläche möglich ist.

Stand 26.10.2026, später: Phase 3 (Import) und Phase 4 (Yamazumi lesend) sind ohne Datenbank umgesetzt, ebenso der Konverter für Zeitaufnahmen (E24, `scripts/zeitaufnahme/`). Für die XT-686-EF-Daten liegt eine Testdatei mit angenommenen Zeiten vor (E35). Nächste Schritte nach Wahl: Phase 5 (Bearbeiten: Drag-and-drop, Mitarbeiterzuordnung, Takt/Zuschlag ändern) oder Phase 2 (Supabase).

Stand 26.10.2026, Phase 5: Drag-and-drop zwischen Stationen mit Markierung problematischer Ziele (F28, F61, F95, F129), Mitarbeiterzuordnung per Spur oder Detailpanel (F100), Bearbeitung von Station, Mitarbeiter, Kategorie, Reihenfolge und Vorgängern mit Kreisschutz (E13, E3), Mitarbeiter hinzufügen/entfernen (E12), Takt und Zuschlag (F59, F60), Kategorien mit änderbaren Farben (E11, F93), automatisches Speichern mit Status (F25, F119) sowie Rückgängig/Wiederholen innerhalb der Sitzung (F26, F65; Geltung über die Sitzung hinaus weiter offen, E17). **Noch nicht umgesetzt:** Szenariosperre und Konfliktbehandlung bei mehreren Bearbeitern (F51, F58, F64) – sie setzen die Datenbank aus Phase 2 voraus. Die Ablage der Undo-Historie (Phase 6) und die Offline-Warteschlange (F37) folgen ebenfalls mit Phase 2.

Stand 26.10.2026, Phase 7: Szenarien sind nach Varianten gruppiert, lassen sich duplizieren und umbenennen (E20, F24); beim Import wählbar: neue Variante oder weiteres Szenario einer Variante mit identischen Arbeitsgang-IDs (E20). Reiter Ist/Ziel mit Szenarioauswahl je Rolle (F103, F110, F114, F115), Vergleichsansicht mit zwei Diagrammen nebeneinander, gemeinsamer Skala und gekoppeltem Scrollen (F104, F112, F122), Stationsabgleich über die Bezeichnung mit Leerplätzen (F111), Markierung verschobener Arbeitsgänge relativ zum Ist (F113, F116, E15), Kennzahlenvergleich mit Veränderung und schreibgeschütztem Ist (F118). Nächste Schritte laut Empfehlung: Phase 9 (Export), danach Phase 2 (Supabase).

Entscheidung 26.10.2026: **Phase 9 (Export) wird zurückgestellt**; E18 und E19 bleiben offen. Der Export gehört weiterhin zum MVP (F42, F45) und muss vor der Abnahme umgesetzt sein.

Entscheidung 26.10.2026: Neue Anforderung **F132 Tabellenansicht mit Bearbeitung** (eigene Seite je Szenario, Felder wie im Detailpanel). Gehört zum MVP und wird als **Phase 8b** direkt nach Phase 8 umgesetzt.

Stand 26.10.2026, Phase 8: Suche mit Hervorhebung (F96, E37), kombinierbare Filter nach Station, Mitarbeiter und Kategorie mit Chips und Zurücksetzen (F96, F121), gefilterte Ansicht nach E8 mit deutlichem Hinweis und Gesamtkennzahlen (F128), Vollbild mit ausblendbaren Kennzahlen und Bedienelementen (F34), „An Fenster anpassen“ und erweiterter Breitenregler (F98, F125, Backlog), Anzeigeeinstellungen je Gerät gespeichert (E16). Darstellung auf Laptop, Desktop und großem Bildschirm per Screenshot geprüft; die Abnahme auf dem echten Workshop-Bildschirm steht aus (F125).

Stand 26.10.2026, Phase 8b: Tabellenansicht als eigene Seite je Szenario (F132), erreichbar aus dem Diagramm und zurück zur selben Ansicht. Editierbar wie das Detailpanel (Station, Mitarbeiter, Kategorie, Reihenfolge, Vorgänger mit „;“), ID/Beschreibung/Zeit gesperrt; berechnete Start-/Endzeiten, Wartezeit und Hinweise je Zeile; sortierbare Spalten; dieselbe Filterleiste, wobei die Suche in der Tabelle Zeilen ausblendet. Gleiche Operationen, automatisches Speichern und Rückgängig wie im Diagramm. Dabei behoben: Next.js hält verlassene Seiten versteckt vor; ohne Gegenmaßnahme hätte das Diagramm nach Änderungen in der Tabelle einen veralteten Stand gezeigt und bei der nächsten Änderung gespeichert. Der Bearbeitungszustand wird jetzt neu aufgebaut, sobald der gespeicherte Stand neuer ist (per E2E-Test und Gegenprobe belegt).

Stand 26.10.2026, Phase 2: Supabase-Auth (PKCE), Projektliste und Projektwechsel, Staff-Domain neonex.de (vom Nutzer freigegeben), Owner-/Editor-Verwaltung, sitzungsbezogene Codefreigabe mit Rate-Limit, RLS und serverseitig geprüfte Import-/Speicherfunktionen umgesetzt. Migration 202610260001_phase2.sql auf Frankfurt-Projekt angewendet. Cloud-Repository, explizite Browserdatenübernahme und Versionsschutz integriert. Details, Prüfungen und noch erforderliche Dashboard-/Postfach-Abnahme in [PHASE2.md](PHASE2.md). Szenariosperren/Lease (Phase 5, E27), persistente Offline-Outbox (Phase 6) und Betriebsfreigaben sind noch offen.

Stand 26.10.2026, F133/E38: Personalplanung als projektbezogene Referenz ergänzt. Eigene Seite /personalplanung mit produktivem Stations-/Kostenstellenabgleich bei Referenztakt 70 Minuten, separatem Brutto-/Bestandsabgleich, klarer Abdeckung und Quellwarnungen. Originaldatei in EURA Mobil übernommen. Migration …0003 und Claudes Review-Migration …0002 sind in der Cloud-Historie verifiziert. Übergabe und Tests: [PERSONALPLANUNG.md](PERSONALPLANUNG.md). Andere offene Phasen bleiben unverändert.

Stand 26.10.2026, F134/E40: Mitarbeiter an mehreren Stationen. Mitarbeiter laufen über die Linie durchnummeriert (Konverter, „Mitarbeiter hinzufügen“), ein Mitarbeiter kann an mehreren Stationen arbeiten. Rechenkern plant gemeinsam über alle Stationen (Person nie zweimal gleichzeitig), Kopfzahl je Station anteilig, Überlast an der Gesamtbelegung; ohne Springer per Eigenschaftstest identisch zur bisherigen Planung. Auswahl aller Mitarbeiter der Linie mit ihren Stationen in Detailpanel und Tabelle, Zeit an anderen Stationen als Abwesenheit im Diagramm; kein eigener Springer-Status. Personen-ID in der Datenbank per Migration `202610260004_springer.sql`, am 26.10.2026 vom Nutzer live angewendet; 35 Datenbanktests gegen das Live-Schema bestanden. Regeln: [RECHENREGELN.md](RECHENREGELN.md), Abschnitt 6a.

Stand 26.10.2026, Gesamtprüfung: Bericht [reviews/2026-10-26-review.md](reviews/2026-10-26-review.md). Behoben: Reihenfolge darf Dezimalstellen haben (z. B. 2,5), negative Werte werden in App und Import mit Meldung abgelehnt; Datenbank per Migration `202610260005_sequence_numeric.sql` (K1; am 26.10.2026 nach Bestätigung des Nutzers live angewendet, 36 Datenbanktests gegen das Live-Schema bestanden). Importvorschau warnt einmal je Mitarbeiter, der an mehreren Stationen vorkommt, Ausfüllanleitung und IMPORTTEMPLATE.md nennen die Regel aus E40 (H1). Personalauslastung einer Station mit Mitarbeiterzahl 0 ist „–“ statt NaN (M1).

Stand 26.10.2026, Wunsch des Nutzers: Die Mitarbeiterauswahl im Detailpanel und in der Tabelle bietet am Ende „+ Mitarbeiter N hinzufügen“. Das legt den nächsten linienweit nummerierten Mitarbeiter an der Station des Arbeitsgangs an und weist ihn zu (E12, F100); Anlegen und Zuweisen sind eine Änderung und werden mit einem Rückgängig zusammen zurückgenommen (Operation `assignNewEmployee`, Browsertest `add-employee.spec.ts`).

Stand 26.10.2026, Gestaltungsprüfung mit Skill `frontend-design` (`.claude/skills/frontend-design/`, NEONEX-Design hat Vorrang): Bericht [reviews/2026-10-26-gestaltung.md](reviews/2026-10-26-gestaltung.md). **Offen, noch nicht freigegeben:** G1 Kopf des Arbeitsbereichs verdichten (Laptop zeigt kaum Diagramm), G2 Diagramm beim Öffnen ans Fenster anpassen (ändert Voreinstellung aus E16, Entscheidung des Nutzers nötig), G3 Stationsvorsatz in der ID-Beschriftung weglassen, G4 Tabelle am Laptop (Hinweise-Spalte), G5–G7 Kleinigkeiten. Empfohlene Reihenfolge: G3, G4, dann G1.

Stand 27.10.2026, Gestaltungsbefunde: G1, G3 und G4 behoben (Details und Messwerte im [Bericht](reviews/2026-10-26-gestaltung.md)). Der Kopf des Arbeitsbereichs ist verdichtet; das Diagramm beginnt bei 1366 × 768 bei 376 px statt 600 px. Das Diagramm zeigt die Arbeitsgang-ID ohne Stationsvorsatz, die Tabelle zeigt Hinweise in einer Zeile unter dem Arbeitsgang. G2 ist erledigt: Einpassen beim Öffnen gibt es bereits; nach einer Fensteränderung wird laut Entscheidung des Nutzers nicht automatisch nachgeführt, dafür gibt es „An Fenster anpassen“. G5–G7 sind ebenfalls behoben (Dateiknopf und Tabellen der Personalplanung, Fokusring auf den Balken, Schreibweisen). Damit sind alle Befunde der Gestaltungsprüfung erledigt.

Stand 27.10.2026, E26: Szenarien lassen sich auch in der Cloud löschen. Owner und Editoren löschen nach einer Rückfrage endgültig; mit dem letzten Szenario entfällt die Variante. Datenbankfunktion `delete_scenario` in Migration `202610270001_delete_scenario.sql` mit vier neuen Datenbanktests (40 bestanden in der Rollback-Prüfung), Cloud-Browsertest löscht als Editor die Kopie. Offen: Aufbewahrungs- und Backupfristen (E26).

Stand 27.10.2026, Szenariosperre (Phase 5, E27): Sperre beim Öffnen je Browser-Tab, 2 Minuten gültig und alle 30 s erneuert, Freigabe beim Verlassen (Navigation) und beim Schließen des Tabs (`navigator.sendBeacon` an `/api/scenario-lock/release`), Ablauf nach Absturz. Andere sehen das Szenario schreibgeschützt mit Hinweis auf den Bearbeiter und Knopf „Bearbeitung übernehmen“ (Rückfrage); der bisherige Bearbeiter sieht „… hat die Bearbeitung übernommen“. Wird das Szenario frei, erhält ein wartender Tab die Sperre beim nächsten Erneuern und lädt den aktuellen Stand. Statussymbol „schreibgeschützt“ (F119). Diagramm und Tabelle teilen die Sperre eines Tabs; Umbenennen in der Liste nimmt sie kurz. Durchsetzung in Postgres (`acquire_scenario_lock`, `release_scenario_lock`, `save_scenario` mit Sperrkennung, `delete_scenario` mit Löschschutz). Prüfungen: 49 Datenbanktests, 6 Unit-Tests für die Sperrverwaltung, Cloud-Browsertest mit zwei Nutzern (Warnung, Schreibschutz, Übernahme, Löschschutz, Freigabe beim Schließen). Nächster Schritt laut Reihenfolge: Export (E18, E19).

Stand 27.10.2026, Phase 9 Export (E18, E19): Menü „Export“ im Arbeitsbereich (Excel, Diagramm als PNG, Diagramm als PDF) und in der Tabellenansicht (Excel). Excel im Format der Importvorlage mit aktueller Zuordnung, unveränderten Zeiten und Zusatzspalten Szenario, Stand, Warnungen; Unit-Test belegt das Wiedereinlesen über den normalen Import. Diagramm als eigene SVG-Grafik aus den Layoutdaten (`src/features/export/chart-svg.ts`), daraus PNG und ein einseitiges PDF A4 quer mit verlustfreiem Bild, ohne zusätzliche Bibliothek (`pdf.ts`). Prüfungen: 9 Unit-Tests (Excel, Grafik, PDF-Aufbau), Browsertest `export.spec.ts` lädt alle drei Dateien herunter und prüft den Inhalt; PNG und PDF per Sichtprüfung kontrolliert. Hinweis: Bei sehr vielen Stationen wird das PDF entsprechend klein; das PNG behält die volle Auflösung. Nächster Schritt laut Reihenfolge: Offline-Warteschlange (Phase 6, F37).

Stand 28.10.2026, F135/E44: Prozesszeiten ohne Mitarbeiter (z. B. Ablüften). Zeitart Hand/Prozess je Arbeitsgang, Kennzeichen „hält Station“ (Vorgabe nein). Rechenkern plant Prozesszeiten ohne Mitarbeiter ein, Nachfolger warten auf ihr Ende; nicht im Arbeitsinhalt, kein „unvollständig“; Stationshöhe nur bei „hält Station“ (RECHENREGELN 6b). Import mit optionalen Spalten „Zeitart“ und „Hält Station“, alte Dateien bleiben gültig. Umstellung in Detailpanel und Tabelle, gestrichelte Prozessspur im Diagramm und im PNG/PDF, Excel-Export mit beiden Spalten. Migration `202610280001_process_time.sql` angelegt, **noch nicht live angewendet** (Bestätigung des Nutzers ausstehend); Datenbanktest dafür ergänzt.

Stand 28.10.2026: Migration `202610280001_process_time.sql` nach Bestätigung des Nutzers live angewendet, Migrationsvorschau ohne ausstehende Migration, 50 Datenbanktests gegen das Live-Schema bestanden. **Nächster Wunsch des Nutzers:** Mitarbeiteransicht umsetzen (E45, Umfang noch zu klären).

Stand 28.10.2026, F136/E45: Mitarbeiteransicht als Bedienerbalkendiagramm. Die bisherige Mitarbeiteransicht ist jetzt die Stationsansicht (Spuren mit „MA N“). Die neue Mitarbeiteransicht zeigt einen Balken je Person mit Stationsleiste. Umschaltbar sind Summe/zeitlich und Linie/Belegung. Ziehen auf einen anderen Balken ordnet um, die Station bleibt (Springer nach E40). Balken „ohne MA“ und „Prozess“ stehen am Ende. Ist/Ziel-Vergleich, PNG/PDF-Export und Filter nach E8 sind umgesetzt. Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, 171 Unit-Tests und alle 14 Browsertests grün.

Stand 09.11.2026, F137/E48: Ist und Ziel sind aus allen Varianten des Projekts wählbar, damit getrennt importierte Ist- und Ziel-Dateien verglichen werden können. Die Auswahl ist nach Variante gruppiert, ein Hinweis zeigt verschiedene Varianten an. Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, 171 Unit-Tests und alle 15 Browsertests grün.

Stand 10.11.2026, F138/E49: Export „Arbeitsfolge je Mitarbeiter (Excel)“ im Arbeitsbereich und in der Tabellenansicht. Je Mitarbeiter die Arbeitsgänge in zeitlicher Reihenfolge mit Station, Start, Ende und Wartezeit; nicht zugeordnete Arbeitsgänge und Prozesszeiten am Ende. Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, 175 Unit-Tests und alle 15 Browsertests grün.

Stand 10.11.2026, F139/E50: Würde ein Stationswechsel Vorgängerbeziehungen verletzen, fragt die App vor dem Verschieben nach („Trotzdem verschieben?“); Abbrechen ändert nichts. Gilt für Drag-and-drop, Detailpanel und Tabellenansicht. Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, 176 Unit-Tests und alle 15 Browsertests grün.

Stand 10.11.2026, F140/E42: Gemeinsame Arbeitsgänge mehrerer Mitarbeiter über die Spalte bzw. das Feld „Gruppe“. Gemeinsamer Start, danach ist jeder frei; Verschieben nimmt die Gruppe mit; Widersprüche werden in Import, App und Datenbank abgelehnt. Migration `202611100001_shared_steps.sql`. Prüfungen: Typprüfung, ESLint, 191 Unit-Tests, 51 Datenbanktests (in Testtransaktion) und alle 16 Browsertests grün.

Stand 10.11.2026, F141/E51: Qualifikation je Arbeitsgang (Spalte bzw. Feld „Qualifiziert“), Rückfrage und Warnung bei nicht qualifizierten Mitarbeitern. Migration `202611100002_qualification.sql`. Prüfungen: Typprüfung, ESLint, 196 Unit-Tests, 52 Datenbanktests (in Testtransaktion) und alle 17 Browsertests grün. Nächster Schritt: Optimierung (E43).

Stand 10.11.2026, F142/E43: Verteilungsvorschlag je Station (Simulated Annealing auf der vorbereiteten Ablaufplanung `compileSchedule`), Panel „Verteilung vorschlagen“, Ergebnis als neues Szenario im Vergleich. Die Ablaufplanung der App läuft seitdem über dieselbe vorbereitete Form; alle bisherigen Rechenergebnisse unverändert (Golden-Test und Zufallstests grün). Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, 203 Unit-Tests und alle 18 Browsertests grün. Beobachtung: `employee-view.spec.ts` schlug zweimal direkt nach Codeänderungen fehl (vermutlich Neuübersetzung des Dev-Servers), in drei folgenden Gesamtläufen grün.

Stand 10.11.2026, Oberflächenprüfung mit neuem Skill `ui-review` (`.claude/skills/ui-review/`): Bericht [reviews/2026-11-10-oberflaeche.md](reviews/2026-11-10-oberflaeche.md). Alle hohen und mittleren Befunde U1–U13 behoben: mitwachsende Diagrammschrift für den Workshop-Bildschirm, lesbare Mitarbeiter- und Spurnamen, ID-Beschriftung mit unterscheidendem Ende, kompakter Kennzahlenvergleich, gestaltete Rückfragen statt Browser-Dialoge (`src/components/confirm-dialog.tsx`), Warnecke für Arbeitsgänge mit Hinweis, Meldung bei ungültiger Takt-/Zuschlagseingabe, stärkere Kontraste für Warn- und Überlastwerte, Export über die volle Bildbreite, Tabelle ohne Scrollen bei 1366 px, einheitlich gestaltete native Bedienelemente, Hauptnavigation in der Kopfzeile (`src/components/app-nav.tsx`). Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, Prettier, 217 Unit-Tests und alle 18 Browsertests grün; automatischer Lauf und Abläufe von `ui-review` ohne Abbruch. **Offen:** niedrige Befunde U14–U17; Entscheidung, ob Mitarbeiterwechsel im Vergleich markiert werden (E15) und ob „1.5“ als 1,5 gelesen wird (F80).

Stand 10.11.2026, F143/E53: Qualifikationsstufen 0–3 als Matrix je Mitarbeiter statt der Spalte „Qualifiziert“; qualifiziert sind Stufe 2 und 3, leere Zellen gelten als 0 und werden hervorgehoben, „Ohne Qualifizierung möglich“. Migration `202611100003_qualification_levels.sql` (bestehende Einträge als Stufe 2). Prüfungen: Typprüfung, ESLint, Unit-Tests und alle 19 Browsertests grün; Datenbanktests nach der Migration.

Stand 01.12.2026, Bewertung von Marktreife und fachlicher Reichweite: Bericht [reviews/2026-12-01-marktreife.md](reviews/2026-12-01-marktreife.md). Kritisch für eine Übergabe sind T1 (Speichern hört nach einem Verbindungsfehler auf, F37), I1 (eine Datenbank für Entwicklung, Tests und Produktion), I2 (Datenschutz und Verträge, E29) und I3 (kein produktiver E-Mail-Versand). Fachlich kritisch ist L1 (kein Mehrmodell-Balancing). Akut ist T3: Migration `202611100003` ist noch nicht live. Code und Migration nur gemeinsam ausliefern, sonst löscht das nächste Speichern die Qualifikation. Empfohlene Reihenfolge in drei Stufen im Bericht. Noch nichts behoben.

Stand 01.12.2026, Skill `marktreife-review` (`.claude/skills/marktreife-review/`): Die Prüfung ist als wiederholbarer Ablauf angelegt, mit Checkliste, fachlichem Vergleichsmaßstab, Berichtsvorlage und zwei Skripten. `run-checks.mjs` sammelt die automatischen Hinweise, `datenqualitaet.ts` liefert Zählwerte zu einer Importdatei. Die Auswertung der Dateien v16 für T16–T23 hat den Bericht korrigiert: 91 % der Arbeitsgänge haben Vorgänger, es gibt Gruppen und Prozesszeiten, alles ist zugeordnet. N1 ist deshalb von Kritisch auf Hoch herabgestuft, L3 und L6 von Hoch auf Mittel. Verbesserungen werden heute über eine zweite Excel-Datei abgebildet (E48).

Stand 01.12.2026, F144/E54: Neue Seite „Abhängigkeiten“ zur grafischen Pflege der Vorgänger je Station. Arbeitsgänge stehen in Stufen, Pfeile zeigen „muss vorher fertig sein“, Vorgänger werden per Klick gesetzt. Kreise werden verhindert, überflüssige Pfeile lassen sich in einem Schritt entfernen. Erreichbar aus Diagramm und Tabelle. Grundlage ist ein Entwurf des Nutzers (ZIP mit Patch), der konfliktfrei auf den Arbeitsstand passte. Beim Einbau ergänzt: Einzahl/Mehrzahl in den Stufenköpfen, über die Kartenhöhe verteilte Pfeilanschlüsse (überflüssige Pfeile lagen sonst auf anderen) und der Browsertest `dependencies.spec.ts`. Keine Datenbankänderung. Prüfungen: Typprüfung, ESLint, Prettier, 239 Unit-Tests und alle 20 Browsertests grün. Hinweis zur Testumgebung: Vitest scheitert aus der Git-Bash heraus beim Laden aller Dateien, aus PowerShell läuft es.

Stand 01.12.2026, Sicherheitsupdate Next.js 16.4.3 → 16.4.6 (Teil von T6 im Marktreife-Bericht): 16.0.0 bis 16.4.4 sind von sieben Sicherheitsmeldungen betroffen (u. a. Cache-Leck bei `use cache`, Umgehung der SVG-Sperre in der Bildoptimierung). `eslint-config-next` ist auf dieselbe Version nachgezogen. Vorher beendete sich `next dev` bei jedem zweiten Start, um den Hinweis zu zeigen; das ist behoben. Prüfungen: Typprüfung, ESLint, 239 Unit-Tests und alle 20 Browsertests grün mit einem Worker (`--workers=1`). Mit vier Workern und einem zusätzlich laufenden Dev-Server gab es in zwei Läufen Zeitüberschreitungen bei der ersten Übersetzung einzelner Seiten, jedes Mal in anderen Tests. Ein Lauf mit vier Workern ohne zweiten Server steht noch aus. Weitere `npm audit`-Meldungen (u. a. `cross-spawn`, `hono`, `uuid` über `exceljs`) sind noch offen. Zum Ausprobieren lokal immer `$env:LINEBALANCING_LOCAL_DEV='1'` vor `npm run dev` setzen (docs/PHASE2.md). Solange Migration `202611100003` nicht live ist, löscht Speichern gegen die Cloud-Datenbank mit dem aktuellen Arbeitsstand sonst die Qualifikation (T3).

Stand 02.12.2026, F145/E55: Navigation im Szenario umgebaut, nach Rückmeldung des Nutzers. Diagramm, Vergleich, Tabelle und Abhängigkeiten stehen jetzt in der Kopfleiste, die beim Scrollen stehen bleibt. Die Links an den einzelnen Seiten entfallen. Ein Klick auf den Reiter Ist oder Ziel beendet den Vergleich; vorher geschah dabei sichtbar nichts. Die Personalplanung hat vorerst keinen Einstieg mehr; die Seite bleibt über die Adresse erreichbar. Geprüft: Typprüfung, ESLint, 245 Unit-Tests und 20 Browsertests (1 Worker) grün. Skript der Oberflächenprüfung (`capture.spec.ts`) angepasst, aber nicht neu durchlaufen. Nicht committet.

Stand 02.12.2026, Oberflächenprüfung mit Schwerpunkt Gesamtaufbau: Bericht [reviews/2026-12-02-oberflaeche.md](reviews/2026-12-02-oberflaeche.md), Befunde U18–U25. Offene Fragen an den Nutzer: E57 (ein offenes Szenario statt Reiter Ist/Ziel) und E58 (importiertes Ausgangsszenario schützen).

Stand 02.12.2026, F146/E56 „Stufe 1“ umgesetzt. Seitenaufbau nach Ebenen:

- gemeinsamer, stehenbleibender Szenariokopf für Diagramm, Tabelle und Abhängigkeiten;
- Vergleich als Schalter bei Ist/Ziel;
- Takt und Zuschlag in der Kennzahlenleiste;
- eine Statuszeile statt zweier Meldungsleisten;
- Hinweise im Seitenpanel;
- Darstellungsregler unter „Darstellung“;
- „Verteilung vorschlagen“ als einzige Hauptaktion;
- Export auf allen drei Seiten an derselben Stelle.

Behoben sind U18–U23 und U15. Geprüft: Typprüfung, ESLint, 245 Unit-Tests und 20 Browsertests (1 Worker) grün. Tests und Skript der Oberflächenprüfung sind angepasst. Nicht committet.

Stand 02.12.2026, E49 nachgebessert: Die Arbeitsfolge je Mitarbeiter (Excel) druckt mit Tabellenraster. Jede Zelle von Kopfzeile und Arbeitsgängen hat einen dünnen grauen Rand, auf der Gesamtliste und auf jedem Mitarbeiterblatt. Unit-Test ergänzt; Export-Tests grün; Datei über die Oberfläche heruntergeladen und geprüft. Nicht committet.

Stand 03.12.2026, Auslieferung im Wartungsfenster (nach Freigabe des Nutzers):

- Live sind das Next.js-Sicherheitsupdate 16.4.6, die Qualifikationsstufen (E53), die Seite Abhängigkeiten (E54) und der neue Seitenaufbau (E55, E56).
- Die Migration `202611100003_qualification_levels.sql` wurde um 09:35 angewendet, direkt danach folgte der Push. Ab 09:37 war der neue Stand auf Vercel live. Damit ist T3 aus dem Marktreife-Bericht für E53 erledigt; die dauerhafte Kopplung von Migration und Auslieferung bleibt offen.
- Vorher geprüft: Typprüfung, ESLint, Formatprüfung, 246 Unit-Tests, 20 Browsertests, 5 Anmeldetests und Produktions-Build.
- Nachher: 53 Datenbanktests gegen das Live-Schema bestanden (Transaktion zurückgerollt); Live-Seiten antworten.
- Die Skills `frontend-design` und `fullstack-review` waren im Arbeitsstand ohne erkennbaren Grund gelöscht und sind wiederhergestellt.
