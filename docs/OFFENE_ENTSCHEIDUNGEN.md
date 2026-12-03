# Offene Entscheidungen

**Stand:** 26.10.2026 · **Quelle:** Analyse der Spezifikation in [`spezifikation/`](spezifikation/), siehe [`ENTWICKLUNGSPLAN.md`](ENTWICKLUNGSPLAN.md).

Regeln für dieses Dokument:

- Ein **Vorschlag** ist eine Empfehlung des Entwicklungsteams, **keine** fachliche Entscheidung. Er wird erst nach Freigabe umgesetzt.
- Nach einer Entscheidung den Status auf `entschieden` setzen und die Entscheidung mit Datum eintragen. Verbindliche fachliche Entscheidungen zusätzlich in `spezifikation/01_ANFORDERUNGEN.md` nachtragen.
- **blockiert** nennt die Phase, die ohne Entscheidung nicht abnahmefähig abgeschlossen werden kann.

## Rechenkern

E1–E7, E14 und E34 wurden am 26.10.2026 entschieden. Die daraus folgenden Rechenregeln stehen vollständig in [`RECHENREGELN.md`](RECHENREGELN.md).

| ID  | Frage                                                                                                 | Entscheidung (26.10.2026)                                                                                                                                                                                                                                                                                                                    | Status      |
| --- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| E1a | Erzeugen stationsübergreifende Vorgänger Wartezeit (F62, P3)?                                         | **Nein.** Jede Station wird als eigener Taktzyklus ab 0 eingeplant (Fließlinie: die vorgelagerte Station hat das Produkt im vorherigen Takt bearbeitet). Nur Vorgänger in derselben Station erzeugen Wartezeit.                                                                                                                              | entschieden |
| E1b | Woran erkennt die App, dass ein stationsübergreifender Vorgänger verletzt ist?                        | **Alphabetische Stationsreihenfolge gilt als Flussreihenfolge.** Liegt der Vorgänger an einer Station, die in der Sortierung _nach_ der Station des Nachfolgers kommt, ist das eine Verletzung. Vormontagen müssen so benannt sein, dass sie vor der belieferten Station einsortiert werden. Die genaue Sortierung regelt E14.               | entschieden |
| E2  | Worauf wird der Zuschlag je Mitarbeiter angewendet (P1)?                                              | **Nur auf die produktive Zeit.** Belegung = Summe der Tätigkeitszeiten × (1 + Zuschlag) + Wartezeit. Der Zuschlag verschiebt keine Startzeiten und erscheint als eigenes Segment „Zuschlag“. Hinweis: Enthält die importierte Zeit bereits Verteilzeit („Zeit T mit Vt“), ist der Zuschlag auf 0 % zu setzen, um Doppelzählung zu vermeiden. | entschieden |
| E3  | In welcher Reihenfolge arbeitet ein Mitarbeiter seine Tätigkeiten ab?                                 | **Automatische Listenplanung.** Der Mitarbeiter beginnt jeweils die früheste ausführbare Tätigkeit; die Spalte `Reihenfolge` entscheidet nur bei Gleichstand. Vorgänger-Kreise sind deshalb auch bei der Bearbeitung in der App zu verhindern.                                                                                               | entschieden |
| E4  | Was gilt, wenn ein Vorgänger nicht zugeordnet ist (F109)?                                             | **Nachfolger wird eingeplant**, als gäbe es diesen Vorgänger nicht, und erhält die Warnung „Startzeit unsicher – Vorgänger nicht zugeordnet“.                                                                                                                                                                                                | entschieden |
| E5  | Grundregeln der Ablaufplanung                                                                         | **Bestätigt:** Start = max(Mitarbeiter frei, Ende aller zugeordneten Vorgänger derselben Station), Beginn bei 0, Wartezeit = Lücke vor einer Tätigkeit, Leerlauf nach der letzten Tätigkeit ist keine Wartezeit.                                                                                                                             | entschieden |
| E6a | Zählt ein Mitarbeiter ohne Tätigkeit bei Mitarbeiterzahl und im Nenner der Personalauslastung (F108)? | **Ja**, er zählt mit.                                                                                                                                                                                                                                                                                                                        | entschieden |
| E6b | Gesamtarbeitsinhalt (F101/F130) mit oder ohne Zuschlag?                                               | **Ohne Zuschlag:** Summe der importierten Zeiten aller zugeordneten Schritte. Nicht zugeordnete Schritte werden gesondert ausgewiesen.                                                                                                                                                                                                       | entschieden |
| E7  | Sollwerte für die Abnahme                                                                             | **Das Rechenbeispiel unten ist der verbindliche Sollwert** (Golden-Test). Weitere Sollwerte werden vor der Abnahme nicht verlangt.                                                                                                                                                                                                           | entschieden |
| E14 | Stationssortierung (F32); wirkt seit E1b auch auf die Verletzungsprüfung                              | **Natürliche Sortierung** nach deutscher Collation mit numerischem Vergleich: „Station 2“ vor „Station 10“, Groß-/Kleinschreibung ohne Einfluss. Gilt für Anzeige und Flussreihenfolge.                                                                                                                                                      | entschieden |
| E34 | Rundungsart für die Ausgabe (P2 legt nur „zwei Nachkommastellen“ fest)                                | **Kaufmännisch runden** (ab 5 vom Betrag her aufrunden). Gleitkommafehler dürfen das Ergebnis nicht verfälschen: 101,875 % ergibt 101,88 %.                                                                                                                                                                                                  | entschieden |

Abgeleitet aus F108, ohne eigene Entscheidung: Die Personalauslastung des Szenarios ist die Summe der Belegungen aller Mitarbeiter geteilt durch (Mitarbeiterzahl des Szenarios × Takt).

### Verbindliches Rechenbeispiel (E7)

Station S1, Takt 4,00 min, Zuschlag 10 %. Mitarbeiter 1: A (2,00), C (1,50, Vorgänger B). Mitarbeiter 2: B (3,00).

| Tätigkeit | Mitarbeiter | Start | Ende | Wartezeit davor |
| --------- | ----------- | ----- | ---- | --------------- |
| A         | MA 1        | 0,00  | 2,00 | 0,00            |
| B         | MA 2        | 0,00  | 3,00 | 0,00            |
| C         | MA 1        | 3,00  | 4,50 | 1,00            |

| Kennzahl           | ohne Zuschlag | mit 10 % Zuschlag |
| ------------------ | ------------- | ----------------- |
| Belegung MA 1      | 4,50          | 4,85              |
| Belegung MA 2      | 3,00          | 3,30              |
| Stationshöhe       | 4,50          | 4,85              |
| Stationsbelegung   | 112,50 %      | 121,25 %          |
| Personalauslastung | 93,75 %       | 101,88 %          |
| Arbeitsinhalt      | 6,50          | 6,50              |

## Noch offen: Berechnung

| ID  | Frage                                                                                                                                                          | Vorschlag                                                                                                 | blockiert | Status                                                                                                                                                                                                                                                                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E8  | Filter (F128): Wird der Ablauf auf der gefilterten Teilmenge neu berechnet oder werden nur Segmente ausgeblendet? Welche KPIs gelten gefiltert, welche gesamt? | Ablauf immer auf dem Gesamtbestand, Filter blendet aus. KPIs gesamt, gefilterte Summen separat ausweisen. | 8         | **entschieden (26.10.2026):** Berechnung immer mit allen Arbeitsgängen. In der gefilterten Ansicht stehen nur passende Arbeitsgänge lückenlos gestapelt in ihrer Spur; Balkenhöhe = ihre Summe, Warte- und Zuschlagssegmente ausgeblendet. Kennzahlen bleiben Gesamtwerte; ein Hinweis nennt Anzahl und Summe der sichtbaren Arbeitsgänge. |
| E37 | Wirkung der Suche nach Arbeitsgang-ID/Beschreibung (F96)                                                                                                       | Treffer hervorheben, Rest abschwächen                                                                     | 8         | **entschieden (26.10.2026): wie Vorschlag**; Trefferzahl neben dem Suchfeld, keine Änderung der Balken.                                                                                                                                                                                                                                    |

## Darstellung und Bedienung

| ID  | Frage                                                                                                                                                                                                           | Vorschlag                                                                                                                                  | blockiert | Status                                                                                                                                                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E9  | Stationsansicht: Ein gestapelter Balken summiert alle Mitarbeiter und widerspricht F90/F70. Spalte mit Mitarbeiter-Lanes (Höhe = längste Lane)? Worin unterscheidet sich dann die Mitarbeiteransicht (F7/F102)? | Stationsansicht: kompakte Lanes je Station mit Stationshöhe. Mitarbeiteransicht: breite Einzelbalken je Mitarbeiter, rot über Takt (F106). | 4         | **entschieden (26.10.2026): wie Vorschlag** – Station mit Mitarbeiter-Spuren, zeitlich korrekt                                                                                                                                                                                                                        |
| E10 | Darstellung nicht zugeordneter Schritte (F67)                                                                                                                                                                   | eigene schraffierte Warn-Lane „nicht zugeordnet“, nicht in der Stationshöhe enthalten                                                      | 4         | **entschieden (26.10.2026): wie Vorschlag**                                                                                                                                                                                                                                                                           |
| E11 | Kategorien projekt- oder szenarioweit (Datenmodell: Projekt; F76/F65: Szenario)? Darf ein importierter Schritt die Kategorie „Wartezeit“ (F97) erhalten?                                                        | szenarioweit; berechnete Wartesegmente optisch eigenständig                                                                                | 5         | **entschieden (26.10.2026):** je Szenario (solange es keine Projekte gibt). Importierte Arbeitsgänge starten als **Wertschöpfend**. Alle drei Kategorien sind wählbar, auch „Wartezeit“; ein so markierter Arbeitsgang zählt rechnerisch weiter als Tätigkeit und ist von der berechneten Wartezeit optisch getrennt. |
| E12 | Dürfen Mitarbeiter in der App zu einer Station hinzugefügt oder entfernt werden (F11/F82)? F29 verbietet nur neue Stationen und Schritte.                                                                       | ohne Freigabe nur die importierten Mitarbeiter                                                                                             | 5         | **entschieden (26.10.2026):** Mitarbeiter dürfen hinzugefügt werden („Mitarbeiter N+1“ der Station); entfernt werden nur Mitarbeiter ohne zugeordneten Arbeitsgang.                                                                                                                                                   |
| E13 | Welche Felder sind im Detailpanel editierbar (F127)?                                                                                                                                                            | Station, Mitarbeiter, Kategorie, Vorgänger, Reihenfolge. Beschreibung nur nach Freigabe. Zeit und Arbeitsgang-ID nie.                      | 5         | **entschieden (26.10.2026): wie Vorschlag**, Beschreibung bleibt wie importiert.                                                                                                                                                                                                                                      |
| E15 | Bezug von „verschoben“ (F113/F116): relativ zur Ist-Seite oder zum Importzustand? Vergleich über Variantengrenzen erlaubt?                                                                                      | Vergleich nur innerhalb einer Variante, „verschoben“ relativ zur Ist-Seite. Import-Station wird zusätzlich gespeichert.                    | 7         | **entschieden (26.10.2026):** Ein Arbeitsgang gilt im Ziel als verschoben, wenn er dort an einer anderen Station (Abgleich über die Stationsbezeichnung) liegt als im gewählten Ist-Szenario; Abgleich über die Arbeitsgang-ID. Auswählbar sind nur Szenarien derselben Variante.                                     |
| E16 | Anzeigeeinstellungen (F98 Zoom, F71 Labels, F10 KPI-Auswahl) pro Nutzer oder pro Szenario speichern?                                                                                                            | pro Nutzer und Gerät, nicht Teil von Undo/Redo                                                                                             | 4         | **entschieden (26.10.2026):** je Gerät im Browser gespeichert (Ansicht, Breite, Beschriftung; Zeitskala je Szenario); nicht Teil des Szenarios und nicht in Rückgängig/Wiederholen. Filter und Suche starten immer leer.                                                                                              |
| E17 | Undo/Redo (F26/F65): nur innerhalb der Sitzung oder über Neustart hinweg? Verhalten beim Szenariowechsel?                                                                                                       | pro Szenario und Sitzung im Client; Undo erzeugt eine inverse Änderung, die normal gespeichert wird                                        | 6         | offen                                                                                                                                                                                                                                                                                                                 |
| E18 | Diagrammexport (F45/F52): PNG, PDF oder beides? Seitenformat bei 20 Stationen?                                                                                                                                  | PNG und einseitiges PDF quer, auf Breite skaliert                                                                                          | 9         | **entschieden (27.10.2026): wie Vorschlag.** PNG (doppelte Auflösung) und einseitiges PDF A4 quer, auf die Breite skaliert; Inhalt wie die aktuelle Ansicht (Stationen oder Mitarbeiter, ggf. gefiltert) mit Kopfzeile, Hinweisen, Taktlinie mit Wert und Legende.                                                    |
| E19 | Excel-Export (F35): im Importtemplate-Format (wieder importierbar) oder eigenes Format?                                                                                                                         | Template-Format plus Zusatzspalten (Szenario, Stand, Warnungen)                                                                            | 9         | **entschieden (27.10.2026): wie Vorschlag.** Blatt „Arbeitsgänge“ mit den Spalten der Importvorlage (aktuelle Station und Mitarbeiter, Zeiten unverändert), dahinter Szenario, Stand und Warnungen; über den normalen Import wieder einlesbar.                                                                        |

## Import

| ID  | Frage                                                                                                                                                                                                                                                                                                                | Vorschlag                                                                                                                              | blockiert | Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E20 | Varianten-/Szenario-Hierarchie (F14/F22/F24/F83/F88): Gehört ein erneuter Import zur bestehenden Variante oder wird eine neue angelegt? Was gilt bei abweichenden IDs oder Zeiten? Namenskonflikte? Ist „Szenario duplizieren“ erlaubt (für Ist/Ziel praktisch nötig, F83 verbietet nur die automatische Übernahme)? | Auswahl im Import-Dialog: „neue Variante“ oder „neues Szenario zu Variante X“ (nur bei identischem ID-Bestand). Duplizieren freigeben. | 3, 7      | **entschieden (26.10.2026): wie Vorschlag.** Duplizieren legt eine Kopie mit allen Zuordnungen, Takt, Zuschlag und Farben in derselben Variante an (frei umbenennbar, F24). Beim Import wählbar: neue Variante oder neues Szenario zu einer bestehenden Variante – letzteres nur bei identischen Arbeitsgang-IDs, sonst Hinweis und neue Variante.                                                                                                                                                                                                                                                                                        |
| E21 | Zeiten mit mehr als zwei Nachkommastellen (z. B. Formelwert 1,2533): ablehnen oder exakt übernehmen? F84 verbietet stilles Runden.                                                                                                                                                                                   | blockierender Fehler in der Vorschau mit Korrekturmöglichkeit                                                                          | 3         | **entschieden (26.10.2026): kaufmännisch auf zwei Stellen runden und die Rundung in der Vorschau als Warnung zeigen**, bevor importiert wird. Gespeichert wird der gerundete Wert.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| E22 | Dürfen Zeiten in der Importvorschau korrigiert werden (F31/F81) oder nur in Excel?                                                                                                                                                                                                                                   | in der Vorschau erlaubt; F17 gilt erst ab Übernahme                                                                                    | 3         | **entschieden (26.10.2026): alle Felder außer Zeiten** sind in der Vorschau korrigierbar. Zeitfehler werden in Excel behoben und die Datei neu hochgeladen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| E23 | Verbindliche Spaltennamen; Pflicht der Spalte `Vorgänger-IDs` („bedingt“); doppelte Mitarbeiterbezeichnungen                                                                                                                                                                                                         | Template-Entwurf in Phase 3 zur Freigabe vorlegen                                                                                      | 3         | **entschieden (26.10.2026):** Template siehe [`IMPORTTEMPLATE.md`](IMPORTTEMPLATE.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| E24 | F131: Nutzung der echten XT-686-EF-Zeitaufnahme, die die Pflichtfelder nicht erfüllt und nicht im Repo liegt                                                                                                                                                                                                         | Arbeitsvorbereitung überträgt die Daten ins Template; kein Sonder-Importer, keine erfundenen Vorgänger                                 | 3, 10     | **entschieden (26.10.2026): einmaliger Konverter** `scripts/zeitaufnahme/` (Aufruf siehe README). Quelle ist das Diagrammblatt: Zeit = ∑t (Summe aller Mitarbeiter je Arbeitsablauf, mit Vt), alle Schritte einer Station auf „Mitarbeiter 1“ der Station (auch T23), Reihenfolge = Zeilenreihenfolge, Vorgänger leer, Zeilen ohne ∑t mit leerer Zeit (Import blockiert bis zur Nachpflege), ID = Station + AA. **Bewusste Einschränkung:** Mit ∑t sind Stationshöhe nach F90, Mitarbeiterzahl (F82), Parallelität und Personalauslastung für diese Daten nicht aussagekräftig; die Stationshöhe entspricht der Summe des Arbeitsinhalts. |

## Betrieb, Sicherheit und Organisation

| ID              | Frage                                                                                                   | Vorschlag                                                                                                           | blockiert | Status                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E25 (A2)        | Mehrere Kundenprojekte je Nutzer; Auswahl                                                               | ja, Projektliste nach Login und Projektwechsel                                                                      | 2         | **entschieden (26.10.2026): wie Vorschlag**                                                                                                                                                                                                                                                                                                                                                                                                          |
| E26 (A5/F40)    | Wer darf Varianten und Szenarien löschen? Löschumfang, Aufbewahrungs- und Backupfristen                 | Owner und Editoren löschen einzelne Szenarien nach Rückfrage; Variante entfällt mit dem letzten Szenario; endgültig | 10        | **entschieden (27.10.2026) für das Löschen von Szenarien: wie Vorschlag.** Owner und Editoren dürfen einzelne Szenarien nach einer Rückfrage mit dem Szenarionamen endgültig löschen (kein Papierkorb); mit dem letzten Szenario einer Variante entfällt die Variante. Ein gerade bearbeitetes Szenario wird nicht gelöscht (seit E27). Umsetzung: Migration `202610270001_delete_scenario.sql`. **Weiter offen:** Aufbewahrungs- und Backupfristen. |
| E27 (F64)       | Lease-Dauer und Heartbeat der Szenariosperre; Übernahme einer abgelaufenen Sperre                       | 2 Min. Lease, 30 s Heartbeat                                                                                        | 5         | **entschieden (27.10.2026): wie Vorschlag.** Sperre beim Öffnen, 2 Minuten gültig, alle 30 s erneuert; nach Absturz oder Verbindungsverlust läuft sie serverseitig ab. Jeder mit Projektzugang kann eine fremde Sperre nach Rückfrage übernehmen; der bisherige Bearbeiter wird schreibgeschützt. Sperre je Browser-Tab. Umsetzung: Migration `202610270002_scenario_locks.sql`.                                                                     |
| E28             | Rate-Limit und Monitoring der Code-Einlösung (Prüfpunkt 3)                                              | 5 Fehlversuche je 15 Min. je Nutzer                                                                                 | 2         | **entschieden (26.10.2026): wie Vorschlag**                                                                                                                                                                                                                                                                                                                                                                                                          |
| E29             | EU-Verarbeitung: SMTP-Anbieter, Vercel-Region, Logs, Subprozessoren, Auftragsverarbeitung (Prüfpunkt 7) | Supabase Frankfurt, Vercel-Functions `fra1`                                                                         | 10        | offen                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| E30             | NEONEX Corporate Design (F46): Farben, Schriften, Logo als Dateien                                      | –                                                                                                                   | 4         | **geliefert (26.10.2026):** NEONEX Design System (Folien-Export). Übernommen: Markenfarben, Diagrammpalette, Schatten, Logo; Schriften für digitale Produkte Inter und Albert Sans (Ersatz für Soleil).                                                                                                                                                                                                                                              |
| E31             | Zugang zum Referenz-Repo Prozesshaus                                                                    | –                                                                                                                   | –         | entfällt (26.10.2026): Auth wird nach der Beschreibung in 01_ANFORDERUNGEN, Abschnitt 7, umgesetzt                                                                                                                                                                                                                                                                                                                                                   |
| E32             | Performance-Schwellen für 20 Stationen und 500 Schritte (F36)                                           | Neuberechnung plus Re-Render nach Drop < 100 ms, Initial-Load < 2 s                                                 | 10        | offen                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| E33 (A4/A6/F41) | Übergabe an den Kunden; keine Revisionshistorie über F38 hinaus                                         | –                                                                                                                   | 10        | offen                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## Nach dem MVP

| ID  | Frage                                                                                                                                                                                                                                  | Optionen (Stand 26.10.2026)                                                                                                                                                                                                                                                                                                                                                                                            | blockiert    | Status                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------- |
| E36 | Wie werden Verschiebegrenzen von Arbeitsgängen abgebildet, ohne jede Abhängigkeit einzeln als Vorgänger zu pflegen? Heute warnt die App nur bei explizit eingetragenen Vorgängern; räumliche Grenzen beurteilt der Anwender (F77, F8). | (1) „Fixiert“-Kennzeichen je Arbeitsgang; (2) Verschiebebereich je Arbeitsgang (früheste/späteste Station), z. B. als optionale Template-Spalten; (3) Vorgänger auf Baugruppenebene (z. B. OPN); (4) Einzelvorgänger wie heute für Sonderfälle. Empfehlung: 1 + 2, gepflegt im Excel-Template; weiterhin Warnung statt Sperre. Ändert F77 und das Importtemplate (E23), daher mit der Arbeitsvorbereitung abzustimmen. | – (nach MVP) | offen; für den MVP bleibt es bei F77/F8 (Entscheidung 26.10.2026) |

## Testdaten XT 686 EF

| ID  | Frage                                                                                                                          | Stand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | blockiert    | Status |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | ------ |
| E35 | Die Arbeitsvorbereitung liefert die richtigen Zeiten für Arbeitsgänge, die in der Zeitaufnahme XT 686 EF keinen ∑t-Wert haben. | Für Tests liegt `XT 686 EF - Testdaten.xlsx` im OneDrive-Projektordner (nicht im Repo). Angenommene bzw. nachberechnete Zeiten sind dort gelb markiert und im Blatt „Testannahmen“ mit Herleitung dokumentiert: T22-AA475 und T23-AA475 = 1,06 (Mittelwert „Begleitpapiere“ der anderen Stationen; laut Fachbereich sollte die Zeit überall gleich sein), T23-AA485 = 0,67, T19-AA060 = 14,17, T20-AA020 = 1,94, T21-AA040 = 10,00 (freie Annahme), T21-AA020 = 4,08 (aus Messwerten des Hauptblatts nachberechnet). T19-Z56 gelöscht (Fachbereich, 26.10.2026). Außerdem prüfen: Summenzeile T22 im Diagrammblatt (211,98 statt 114,40) und die stark schwankenden Zeiten „Begleitpapiere“ (0,43–2,11). T01–T11 (Zeitaufnahme vom 27.10.2026): je Heizungsvariante eine Datei, `XT 686 EF Diesel - T01-T11 - Testdaten.xlsx` und `XT 686 EF Gas - T01-T11 - Testdaten.xlsx`; „T01 (SA)“ (Sonderausstattung) als eigene Station. Annahmen: T03-AA012 Schutzwachs = 5,00 (freie Annahme), T03-AA014 Begleitpapiere = 1,06 (Median je Mitarbeiter T01–T11), T04-AA002, T05-AA002, T11-AA002 FZ vortakten = 0,98 (Mittelwert je Mitarbeiter). Gelöscht: die Zeile „Oberboden mit Kran … (2 MA)“ ohne Messung (Diesel T08-AA014, Gas T08-AA012), weil die Zeit beider Mitarbeiter schon im Hauptschritt steckt; vom Fachbereich zu bestätigen. | 10 (Abnahme) | offen  |

## Personalplanung

**E38 – entschieden (26.10.2026):** Nutzer bestätigt: „Ja, produktiv vergleichen; Brutto separat“. Vergleichsbasis ist „Abschätzung 70/ Min“ der Datei „Personalplanung 1.1.xlsx“. Bruttobedarf mit Ausfallreserve und vorhandenes Personal je Kostenstelle werden in einem separaten Abgleich angezeigt. Teilbesetzungen bleiben Dezimalwerte. Quelle, erkannte Summenabweichung und Umsetzung siehe [PERSONALPLANUNG.md](PERSONALPLANUNG.md).

**E39 – Umfang bestätigt, Umsetzung zurückgestellt (26.10.2026):** Die Personalreferenz soll künftig modellabhängige Sollbesetzungen je Station und Kostenstelle ermöglichen. Unterschiedliche Modelle können unterschiedliche Besetzungen erfordern. Nutzer verlangt ausdrücklich, dies jetzt noch nicht zu implementieren. Aktuell bleibt die Referenz projektbezogen; die Tool-Berechnung erfolgt für das ausgewählte Szenario. Datenstruktur und Zuordnung zu Modellen werden erst bei späterer Umsetzung geklärt. Siehe [PERSONALPLANUNG.md](PERSONALPLANUNG.md).

## Mitarbeiter an mehreren Stationen

**E40 – entschieden und umgesetzt (26.10.2026):** Mitarbeiter werden über die Linie durchnummeriert (T17 → Mitarbeiter 1, T18 → Mitarbeiter 2 …), und jeder Mitarbeiter kann Arbeitsgänge an mehreren Stationen übernehmen (F134), ohne dafür eigens als Springer gekennzeichnet zu sein. Nutzerentscheidungen: Arbeitsgänge eines Mitarbeiters laufen nacheinander, auch über Stationen hinweg; keine Wegezeit; Verschieben auf eine andere Station entfernt den Mitarbeiter weiterhin (F61); Mitarbeiter an mehreren Stationen zählen bei der Mitarbeiterzahl je Station anteilig nach Belegung, im Szenario einmal. Im Import ist dieselbe Bezeichnung an mehreren Stationen dieselbe Person. Szenarien vor E40 rechnen unverändert (jede Spur eine eigene Person). Rechenregeln: [RECHENREGELN.md](RECHENREGELN.md), Abschnitt 6a. Datenbank: Migration `202610260004_springer.sql`.

## Arbeitsgänge ausschließen oder löschen

**E41 – offen (27.10.2026):** Nutzer wünscht, Arbeitsgänge in der App ausschließen oder löschen zu können; die Umsetzung ist noch nicht festgelegt. Anlass aus dem Workshop XT 686 EF: „Klebeflächen reinigen + primern“ (T17-AA005) und die Ablüftzeit (T17-AA006) gehören fachlich zu T16, stehen aber in der Datei für T17–T23. Vorerst bleiben sie an T17.

Heute gibt es dafür keinen Weg in der App: Neue Schritte nur per Import (F29), ID und Zeit unveränderlich (E13). Behelf: Mitarbeiterzuordnung entfernen. Der Schritt wird dann nicht eingeplant (F109), alle Kennzahlen tragen aber den Hinweis „unvollständig“.

Optionen:

1. **Ausschließen:** Kennzeichen „ausgeschlossen“ je Arbeitsgang und Szenario. Der Schritt bleibt sichtbar (z. B. ausgegraut oder in einer eigenen Liste), zählt nicht in Zeiten und Kennzahlen, löst keinen Hinweis „unvollständig“ aus und lässt sich wieder einschließen. Verweise anderer Schritte auf ihn werden mit Hinweis ignoriert.
2. **Löschen im Szenario:** Schritt endgültig aus dem Szenario entfernen (Rückgängig nur im Rahmen von E17). Verweise in den Vorgänger-IDs anderer Schritte müssen bereinigt werden.
3. **Nur über Excel:** Zeile in der Datei entfernen und neu importieren. Ist heute schon möglich, verliert aber alle Zuordnungen des Szenarios.

Vorschlag: Option 1, weil umkehrbar und nachvollziehbar und ohne Widerspruch zu F17/F29. Mitzuklären: Behandlung im Excel-Export (E19) und im Ist/Ziel-Vergleich (E15). Das Verschieben an eine Station außerhalb der Datei (hier T16) ist eine eigene Frage, weil Stationen nur per Import entstehen (F29).

## Gemeinsame Arbeitsgänge mehrerer Mitarbeiter

**E42 – entschieden und umgesetzt (10.11.2026; Wunsch vom 27.10.2026):** Nutzer wünscht, dass die App Arbeitsgänge kennt, die mehrere Mitarbeiter gleichzeitig ausführen (z. B. T17 „SWD FS auf Unterboden setzen“ mit Mitarbeiter 1, 8 und 12). Heute wird ein solcher Arbeitsgang nach F19 in eine Zeile je Mitarbeiter aufgeteilt (`-U1`, `-U2`), und jede Zeile wird unabhängig eingeplant. Dass die Zeilen gleichzeitig laufen müssen, weiß die App nicht. Ein Helfer kann seinen Anteil deshalb rechnerisch lange vor oder nach dem Hauptmitarbeiter erledigen, ohne Warnung.

Behelf bis zur Umsetzung: Alle Zeilen der gemeinsamen Tätigkeit erhalten dieselben Vorgänger, und der Folgeschritt nennt alle Zeilen als Vorgänger. Gleichzeitiger Start ist damit nur gesichert, wenn alle Beteiligten zu dem Zeitpunkt frei sind.

Vorschlag: optionale Template-Spalte „Gruppe“ (Parallelitätskennzeichen nach F21). Alle Zeilen einer Gruppe starten gemeinsam, sobald der letzte Beteiligte frei ist und alle Vorgänger fertig sind; Folgeschritte warten auf das Ende der ganzen Gruppe. Die Wartezeit der früher freien Beteiligten erscheint als Wartezeit. Ändert das Importtemplate (E23) und die Rechenregeln ([RECHENREGELN.md](RECHENREGELN.md), Abschnitte 3 und 6a); Verschieben einzelner Gruppenzeilen auf andere Stationen ist mitzuklären.

Nutzerentscheidung vom 10.11.2026, neue Anforderung F140, Regeln in [RECHENREGELN.md](RECHENREGELN.md) Abschnitt 6c:

- Optionale Spalte „Gruppe“ im Importtemplate, in der App im Detailpanel und in der Tabelle änderbar.
- Die Zeilen einer Gruppe starten gemeinsam. Danach ist jeder Beteiligte nach seiner eigenen Zeit frei; Nachfolger warten nur auf die Zeilen, die sie als Vorgänger nennen (Nutzer: die unterstützenden Mitarbeiter können schon etwas anderes machen, das nicht von der Hauptarbeit abhängt).
- Verschieben einer Zeile nimmt die ganze Gruppe mit. Nur die gezogene Zeile verliert ihren Mitarbeiter (F61); die übrigen behalten ihn und arbeiten an der neuen Station (Spur nach E40).
- Zeilen ohne Mitarbeiter werden nicht eingeplant, der Rest startet gemeinsam.
- Eine Person darf in einer Gruppe nur einmal vorkommen (Rückfrage des Nutzers: Die Hauptarbeit auf den unterstützenden Mitarbeiter zu legen, geht nicht). Ebenso abgelehnt: Prozesszeit in einer Gruppe, Zeilen an mehreren Stationen, Vorgänger innerhalb der Gruppe, auch über Umwege.

Umsetzung: Prüfungen in `src/domain/model/groups.ts`, Planung in `src/domain/calc/schedule.ts`, Operation `setGroup` und Verschieben in `src/domain/ops/operations.ts`, Import in `validateRows.ts`. Tooltip und Detailpanel zeigen „startet gemeinsam mit …“. Excel-Export im Importformat mit Spalte „Gruppe“. Migration `202611100001_shared_steps.sql` mit Datenbanktest. Tests: `evaluate.test.ts`, `operations.test.ts`, `import.test.ts`, Browsertest `tests/e2e/shared-steps.spec.ts`.

Nicht umgesetzt (mögliche Ergänzungen): eigene Markierung gemeinsamer Arbeitsgänge im Diagramm und im PNG/PDF-Export, Hinweis in der Arbeitsfolge je Mitarbeiter (E49), automatische Gruppenbildung im Zeitaufnahme-Konverter (`scripts/zeitaufnahme/`) aus den Zeilen `-U1`, `-U2`.

## Automatischer Verteilungsvorschlag

**E43 – entschieden und umgesetzt (10.11.2026; Wunsch vom 27.10.2026):** Nutzer wünscht eine Funktion, die für eine Station (oder die Linie) automatisch eine Verteilung der Arbeitsgänge auf die Mitarbeiter vorschlägt. Heute verteilt der Anwender von Hand.

Machbarkeit am 27.10.2026 außerhalb der App erprobt (Skript, nicht im Repo): T17 mit den Abhängigkeiten aus dem Workshop und Platzhalterzeiten für Teilpositionen. Stationshöhe 135,4 → 85,3 min mit Mitarbeiter 1, 8 und 12 (Untergrenze Arbeitsinhalt/3 = 69,0); Variante ohne Primern und Ablüften (gehört zu T16, siehe E41) 73,6 min. Die App rechnet das Ergebnis nach dem Import identisch nach. Verfahren: Ablaufplanung wie in der App (frühester Start, Gleichstand nach Reihenfolge) plus gleichzeitiger Start gemeinsamer Arbeitsgänge (E42), Suche über Zuordnung und Reihenfolge per Simulated Annealing; Laufzeit rund 2 Minuten in Python.

Vorschlag: Schaltfläche „Verteilung vorschlagen“ je Station; Ergebnis als neues Szenario derselben Variante, damit es im Ist/Ziel-Vergleich (F110, E15) neben dem Ausgangsstand steht. Zu klären:

- Ziel: kleinste Stationshöhe mit vorhandenem Personal oder kleinste Mitarbeiterzahl unter Takt?
- Randbedingungen: Arbeitsgänge, die bei einem Mitarbeiter bleiben müssen (Fixierung, vgl. E36), Qualifikation (wer darf was), Springer zwischen Stationen (E40).
- Voraussetzung: belastbare Vorgänger und gemeinsame Arbeitsgänge (E42); ohne Vorgänger verteilt die Optimierung beliebig.
- Technik: Rechnung im Browser per Web Worker oder serverseitig; Ziel unter 10 s für eine Station.

Stand 10.11.2026, Nutzerentscheidungen zur Optimierung, neue Anforderung F142, Regeln in [RECHENREGELN.md](RECHENREGELN.md) Abschnitt 6d:

- Ziel wählbar: kleinste Stationshöhe mit dem vorhandenen Personal oder möglichst wenige Mitarbeiter, sodass die Station den Takt hält.
- Umfang: Zuordnung der Arbeitsgänge auf die Mitarbeiter derselben Station und die Reihenfolge; nicht stationsübergreifend.
- Qualifikation (E51) ist harte Randbedingung.
- Bisheriger Test (27.10.) war ein Algorithmus (Simulated Annealing), keine KI zur Laufzeit; so auch in der App.

Umsetzung: Schaltfläche „Verteilung vorschlagen“ neben „Duplizieren“. Seitenpanel mit Station (Vorauswahl: höchste Station), Ziel, Fortschritt und Abbrechen; Rechnung im Browser per Web Worker. Ergebnis vorher/Vorschlag (Stationshöhe, Mitarbeiter, ohne Mitarbeiter) und Zahl der Änderungen; „Als neues Szenario anlegen und vergleichen“ legt „<Szenario> – Vorschlag <Station>“ in derselben Variante an und öffnet den Ist/Ziel-Vergleich. Ohne Verbesserung: Hinweis „Keine bessere Verteilung gefunden“, kein Anlegen. Code: `src/domain/optimize/optimize.ts` (Tests `optimize.test.ts`), vorbereitete Ablaufplanung `compileSchedule` in `src/domain/calc/schedule.ts` (dieselbe Planung wie in der App), Panel `src/features/optimize/`. Browsertest `tests/e2e/optimize.spec.ts`. Keine Datenbankänderung.

Ausgestaltung durch das Entwicklungsteam (Änderungswünsche offen): Nicht zugeordnete Arbeitsgänge der Station werden mitverteilt. Beim Ziel „wenigste Mitarbeiter“ entfallen frei gewordene Spuren der Station, damit die Mitarbeiterzahl sinkt. Bei gleichwertigen Lösungen gewinnt die mit den wenigsten Änderungen. Gleiche Eingabe liefert dasselbe Ergebnis. Laufzeit gemessen: 40 Arbeitsgänge/6 Mitarbeiter rund 1,5 s, Ergebnis 0,01 min über der rechnerischen Untergrenze; Suchschritte so begrenzt, dass auch 80 Arbeitsgänge unter 10 s bleiben.

Nachbesserung 10.11.2026 (Rückmeldung des Nutzers: nachträglich eingetragene Qualifikation änderte beim Neuberechnen nichts): Zuordnungen, die der Qualifikation oder einer Gruppe widersprechen, werden vor der Suche bereinigt; das zählt als Verbesserung. Das Ergebnis zeigt „nicht qualifiziert zugeordnet“ vorher/Vorschlag. Ist an der Station niemand qualifiziert, bleibt die Zuordnung (die Zeit verschwindet nicht aus der Station) und das Panel weist darauf hin.

Mögliche Ergänzungen: Fixieren einzelner Arbeitsgänge (vgl. E36), stationsübergreifende Verteilung, mehrere Stationen in einem Lauf.

## Prozesszeiten ohne Mitarbeiter

**E44 – entschieden und umgesetzt (28.10.2026):** Zeiten wie das Ablüften (T17-AA006) binden keinen Mitarbeiter; er kann währenddessen andere Tätigkeiten ausführen, die nicht davon abhängen. Neue Anforderung F135.

Übliche Darstellung (Standardarbeit nach TPS, REFA): Jeder Schritt hat eine Zeitart. Im Standardarbeitskombinationsblatt sind Handzeit (durchgezogen), Prozess-/Maschinenzeit (gestrichelt) und Gehzeit (Wellenlinie) getrennte Linien auf der Zeitachse. Im Yamazumi werden nur Handzeiten je Mitarbeiter gestapelt, Prozesszeiten erscheinen als eigene Spur.

Nutzerentscheidungen:

- Neue Zeitart „Prozesszeit“, gekennzeichnet über die optionale Importspalte „Zeitart“ (Hand/Prozess).
- Je Prozesszeit ein Kennzeichen „hält Station“; **Vorgabe: nein** (Ablüften läuft beim Weitertakten weiter). Nicht pauschal für alle Prozesszeiten festgelegt.
- Zeitart und Kennzeichen sind in der App änderbar (Detailpanel, Tabelle).

Umsetzung: Rechenregeln in [RECHENREGELN.md](RECHENREGELN.md), Abschnitt 6b; Importspalten in [IMPORTTEMPLATE.md](IMPORTTEMPLATE.md). Prozessspur gestrichelt rechts neben den Mitarbeitern, auch im PNG/PDF-Export; Excel-Export mit beiden Spalten. Datenbank: Migration `202610280001_process_time.sql` (Spalten `time_kind`, `holds_station` mit Prüfungen; bestehende Schritte werden Handzeiten), am 28.10.2026 nach Bestätigung des Nutzers live angewendet; 50 Datenbanktests gegen das Live-Schema bestanden.

Offen: Mehrere gleichzeitige Prozesszeiten einer Station liegen in derselben Spur übereinander. Der Konverter für Zeitaufnahmen setzt keine Zeitart; Ablüftzeiten sind nach dem Import in der App oder in der Datei umzustellen.

## Mitarbeiteransicht

**E45 – entschieden und umgesetzt (28.10.2026):** Nutzer möchte die Mitarbeiteransicht umsetzen (zunächst zurückgestellt, weil neue Zeiten vorlagen; am selben Tag wieder aufgenommen). Neue Anforderung F136.

Festlegungen des Nutzers (ändern E9):

- Die heutige Mitarbeiteransicht (Spuren je Station mit „MA N“) wird die **Stationsansicht**; die MA-Beschriftung bleibt.
- Neue **Mitarbeiteransicht** als Bedienerbalkendiagramm: ein Balken je Mitarbeiter, Höhe = Belegung gegen den Takt, die Stationen gliedern den Balken.
- Balkenaufbau **umschaltbar**: gestapelte Summe (Arbeitsgänge lückenlos, oben Wartezeit und Zuschlag) oder zeitlich korrekt (Arbeitsgänge an ihrer Startzeit).
- Segmente: einzelne Arbeitsgänge in Kategoriefarbe, nach Station gruppiert mit Trennlinie und Beschriftung, anklickbar.
- Reihenfolge: Linienreihenfolge (MA 1, MA 2 …), per Schalter nach Belegung absteigend.
- Bearbeiten: Arbeitsgang auf einen anderen Mitarbeiterbalken ziehen = Umzuordnung, die Station bleibt.

Restfragen am 28.10.2026 vom Nutzer entschieden (jeweils wie Vorschlag):

- Nicht zugeordnete Arbeitsgänge und Prozesszeiten (E44) stehen als eigene Balken rechts neben den Mitarbeitern: „ohne Mitarbeiter“ schraffiert, „Prozesszeiten“ gestrichelt, beide nicht eingerechnet. Aus dem Balken „ohne Mitarbeiter“ lässt sich ein Arbeitsgang auf einen Mitarbeiter ziehen.
- Auch im Ist/Ziel-Vergleich: Der Umschalter gilt für beide Diagramme mit gemeinsamer Skala; Abgleich der Mitarbeiter über ihre Bezeichnung, fehlende Mitarbeiter als Leerplatz; Markierung verschobener Arbeitsgänge wie bisher.
- PNG/PDF-Export zeigt die aktuelle Ansicht (wie E18), also auch die Mitarbeiteransicht mit Balkenaufbau, Sortierung und Filter.
- Filter wie E8: Berechnung mit allen Arbeitsgängen; je Mitarbeiter nur passende Arbeitsgänge lückenlos gestapelt, Wartezeit und Zuschlag ausgeblendet; Mitarbeiter ohne Treffer ausgeblendet.

Umsetzung: Balken aus `src/features/yamazumi/employee-layout.ts` (rein, Unit-Tests `employee-layout.test.ts`), Darstellung in `yamazumi-chart.tsx`, Umschalter „Summe | Zeitlich“ und „Linie | Belegung“ im Arbeitsbereich (je Gerät gespeichert, E16). Stationsleiste links am Balken zeigt, welcher Abschnitt zu welcher Station gehört; im zeitlich korrekten Aufbau entsteht je Stationswechsel eines Springers ein eigener Abschnitt. Prozesszeiten und „ohne Mitarbeiter“ sind in beiden Aufbauten gestapelt, weil sie keiner Person folgen und sich Prozesszeiten mehrerer Stationen überlappen. Bei gleich benannten Personen (Szenarien vor E40) trägt der Balken die Stationen im Namen, z. B. „Mitarbeiter 1 (T17)“. „An Fenster anpassen“ begrenzt die Balkenbreite in der Mitarbeiteransicht auf 140 px. Prüfungen: 12 Unit-Tests für das Layout, 1 für den Export, Browsertest `employee-view.spec.ts` (Ziehen, Sortierung, Aufbau, Filter, Vergleich mit Leerplatz).

Nicht umgesetzt (nicht verlangt): Ablegen auf dem Balken „ohne Mitarbeiter“ entfernt keine Zuordnung; Mitarbeiter hinzufügen oder entfernen geht weiterhin in der Stationsansicht.

## Einsatz an anderen Stationen sichtbar machen

**E46 – offen, als zukünftige Anpassung gewünscht (29.10.2026):** Nutzer möchte in der Stationsansicht besser sehen, wann und wo ein Mitarbeiter an anderen Stationen arbeitet (Springer nach E40). Heute ist die Zeit an anderen Stationen nur als Lücke mit gestrichelten Seitenlinien und durchsichtigem Hintergrund dargestellt (Segment „absence“); welche Station es ist, steht nur im Tooltip der Spurbeschriftung („auch an T17“).

Wünsche des Nutzers:

1. **Abwesenheit beschriften:** Der Block in der Lücke trägt die Station, an der der Mitarbeiter in dieser Zeit arbeitet, z. B. „T18“. Arbeitet er in einer Lücke nacheinander an mehreren Stationen, entsteht je Station ein eigener Block („T18“, „T19“).
2. **Hervorheben beim Überfahren:** Fährt man mit der Maus über einen Mitarbeiter, werden alle seine Spuren an den anderen Stationen hervorgehoben. Anlass: Bei einem rot markierten (überlasteten) Mitarbeiter soll man sofort sehen, wo er noch eingesetzt ist und warum er überlastet ist.

Vorschlag zur Umsetzung (noch nicht bestätigt):

- Zu 1: Die Lücke wird nach den Arbeitsgängen der Person an anderen Stationen aufgeteilt; eine Wartezeit dort zählt zu der Station, an der sie entsteht. Beschriftung „T18“, im Tooltip „an T18: 0,76 min“; zu kleine Blöcke nur mit Tooltip. Gleiche Darstellung im PNG/PDF-Export.
- Zu 2: Auslöser ist die Spur oder ihre Beschriftung „MA N“ (auch per Tastaturfokus). Alle Spuren derselben Person erhalten einen kräftigen blauen Rahmen und einen leichten Hintergrund, ihre Stationen eine Markierung im Fuß; die übrigen Spuren bleiben unverändert. Liegt eine Station außerhalb des sichtbaren Bereichs, nennt der Hinweis an der Spur sie trotzdem („auch an T20, T21“).
- Zu klären: auch in der Mitarbeiteransicht (dort zeigt der Balken bereits alle Stationen) und im Ist/Ziel-Vergleich (Hervorhebung auf beiden Seiten über die Bezeichnung)?

## Vorgänger und Nachfolger im Diagramm zeigen

**E47 – offen, als zukünftige Anpassung gewünscht (29.10.2026):** Nutzer möchte beim Klick auf einen Arbeitsgang im Diagramm sehen, welche Arbeitsgänge seine Vorgänger und welche seine Nachfolger sind: farblich hervorgehoben und möglichst mit Pfeilen verbunden. Heute öffnet der Klick nur das Detailpanel, das die Vorgänger-IDs als Text nennt (F127); Nachfolger erscheinen nirgends direkt.

Vorschlag zur Umsetzung (noch nicht bestätigt):

- Beim ausgewählten Arbeitsgang: direkte Vorgänger und direkte Nachfolger (Arbeitsgänge, die ihn als Vorgänger nennen) mit zwei unterscheidbaren Rahmenfarben hervorheben, Rest unverändert; Legende ergänzen.
- Pfeile als Überlagerung im Diagramm: vom Ende des Vorgängers zum Start des Arbeitsgangs bzw. zum Nachfolger. Verletzte Beziehungen (Nachfolger beginnt vor dem Ende des Vorgängers, F15) rot; Beziehungen über Stationsgrenzen gestrichelt, weil sie nach E1a zeitlich nicht wirken.
- Liegt ein verbundener Arbeitsgang außerhalb des sichtbaren Bereichs oder ist er ausgefiltert (E8), zeigt das Detailpanel ihn in einer Liste „Vorgänger“ / „Nachfolger“ zum Anspringen.
- Zu klären: nur direkte Beziehungen oder die ganze Kette (alle Vorgänger bis zum Anfang)? Auch in der Mitarbeiteransicht (E45), im Ist/Ziel-Vergleich und im PNG/PDF-Export? Auslöser nur Klick oder auch Überfahren mit der Maus (vgl. E46)?

## Ist und Ziel aus getrennten Excel-Dateien

**E48 – entschieden und umgesetzt (09.11.2026):** Nutzer möchte Ist und Ziel als getrennte Excel-Dateien hochladen, statt das Ziel als Kopie anzulegen. Die Dateien haben dieselben Arbeitsgang-IDs, nur Station, Mitarbeiter oder Reihenfolge unterscheiden sich. Dafür gab es schon vorher „Neues Szenario zu bestehender Variante“ im Import (E20). Nutzerentscheidung: Zusätzlich darf der Vergleich Szenarien **verschiedener Varianten** nebeneinanderstellen. Das ändert E15, wonach nur Szenarien derselben Variante auswählbar waren. Neue Anforderung F137.

Umsetzung: Die Auswahl „Szenario für Ist/Ziel“ zeigt alle Szenarien des Projekts, bei mehreren Varianten nach Variante gruppiert. Ohne Auswahl ist das Ziel weiterhin das nächste andere Szenario derselben Variante. Stehen Ist und Ziel in verschiedenen Varianten, erscheint der Hinweis „Ist und Ziel stammen aus verschiedenen Varianten.“ Der Abgleich bleibt wie in E15: Stationen über die Bezeichnung, Arbeitsgänge über die ID. Arbeitsgänge ohne Gegenstück zählen nicht als verschoben. Duplizieren legt die Kopie in der Variante des bearbeiteten Szenarios an. Keine Datenbankänderung. Browsertest in `compare.spec.ts`.

## Arbeitsfolge je Mitarbeiter

**E49 – entschieden und umgesetzt (10.11.2026):** Nutzer möchte pro Szenario eine Liste herunterladen, in der steht, welcher Mitarbeiter in welcher Reihenfolge welche Tätigkeiten an welcher Station ausführt. Neue Anforderung F138.

Umsetzung (Ausgestaltung durch das Entwicklungsteam, Änderungswünsche offen):

- Menüpunkt „Arbeitsfolge je Mitarbeiter (Excel)“ im Menü „Export“ des Arbeitsbereichs und der Tabellenansicht; Datei `<Szenario> – Arbeitsfolge.xlsx`, Blatt „Arbeitsfolge“ mit Titel, Stand und Autofilter.
- Eine Zeile je Arbeitsgang: Mitarbeiter, Nr. (Reihenfolge je Mitarbeiter), Station, Arbeitsgang-ID, Beschreibung, Zeit, Start, Ende, Wartezeit davor, Hinweis. Zeiten ungerundet mit Anzeigeformat 0,00 (P2).
- Mitarbeiter in Linienreihenfolge wie in der Mitarbeiteransicht (E45); je Mitarbeiter zeitlich korrekt über alle Einsatzstationen (Springer nach E40), d. h. die Station kann innerhalb der Folge wechseln.
- Am Ende ohne Nummer: nicht zugeordnete Arbeitsgänge („ohne Mitarbeiter“, nicht eingeplant, mit Hinweis) und Prozesszeiten („Prozesszeit (ohne Mitarbeiter)“, mit Start und Ende).
- Unabhängig von Filter und Ansicht immer das ganze Szenario.

Code: `src/features/export/work-sequence.ts` (Unit-Tests `work-sequence.test.ts`), Menü in `export-menu.tsx`, Browsertest in `tests/e2e/export.spec.ts`. Keine Datenbankänderung.

Nachbesserung 10.11.2026 (Nutzerwunsch: je Mitarbeiter eine Seite auf A4 ausdrucken): Nach dem Blatt „Arbeitsfolge“ folgt je Mitarbeiter ein eigenes Blatt (Name = Mitarbeiterbezeichnung, für Excel gekürzt und eindeutig gemacht), in Linienreihenfolge. Titel „Arbeitsfolge <Mitarbeiter> – <Szenario>“, darunter Station(en) und Stand; Spalten wie die Gesamtliste ohne Mitarbeiterspalte. Druckeinrichtung: A4 quer, auf Seitenbreite verkleinert, Kopfzeile auf jeder Seite, Fußzeile mit Mitarbeiter, Szenario und „Seite X von Y“; Beschreibung und Hinweis mit Zeilenumbruch. Längere Folgen laufen auf weitere Seiten. „Ohne Mitarbeiter“ und Prozesszeiten nur in der Gesamtliste. Ausgestaltung (quer, Gesamtliste bleibt) durch das Entwicklungsteam, Änderungswünsche offen.

Nachbesserung 02.12.2026 (Nutzerwunsch: beim Ausdruck ein Tabellenraster): Auf allen Blättern hat jede Zelle von Kopfzeile und Arbeitsgängen einen dünnen grauen Rand. Excel druckt seine Hilfslinien nicht mit, deshalb fehlte das Raster auf Papier. Titel und Stand bleiben ohne Rand. Unit-Test in `work-sequence.test.ts`.

Mögliche Ergänzungen (nicht verlangt): PDF zum Aushängen an der Station, Zuschlag je Mitarbeiter.

## Bestätigung vor problematischem Verschieben

**E50 – entschieden und umgesetzt (10.11.2026):** Nutzer möchte beim Verschieben nicht nur einen kleinen Hinweis (gestrichelte Markierung und Tooltip nach F129), sondern eine echte Warnung; verschoben wird erst nach Bestätigung. Neue Anforderung F139. Ändert F95 nur für diesen Fall: Verschieben ohne Verletzung bleibt ohne Dialog.

Umsetzung: Würde ein Stationswechsel Vorgängerbeziehungen verletzen (dieselbe Prüfung wie die Markierung beim Ziehen, `violationsAfterMove`), erscheint vor dem Verschieben eine Rückfrage mit den betroffenen Beziehungen („B → C“) und „Trotzdem verschieben?“. Abbrechen lässt den Arbeitsgang an seiner Station, ohne Eintrag in Rückgängig/Speichern. Gilt für Drag-and-drop im Diagramm, die Stationsauswahl im Detailpanel und in der Tabellenansicht (zentral in `use-scenario-editor.ts`). Text aus `moveWarning` in `src/domain/ops/movePreview.ts` (Unit-Test in `operations.test.ts`), Browsertest in `tests/e2e/table.spec.ts`. Keine Datenbankänderung. Umordnen auf einen anderen Mitarbeiterbalken (E45) wechselt die Station nicht und fragt deshalb nicht nach.

Mögliche Ergänzung (nicht verlangt): eigener Dialog im Corporate Design statt des Browser-Dialogs.

## Qualifikation je Arbeitsgang

**E51 – entschieden und umgesetzt (10.11.2026):** Nach Absprache mit dem Teamsprecher wird eingepflegt, welcher Mitarbeiter welche Tätigkeit ausführen kann; Voraussetzung für die Optimierung (E43). Neue Anforderung F141.

Nutzerentscheidungen:

- Je Arbeitsgang, nicht je Tätigkeitsart.
- Die Qualifikation hängt am Mitarbeiter; die Mitarbeiter sind anonymisiert („Mitarbeiter N“, linienweit eindeutig nach E40), damit keine Namen hochgeladen werden.
- Pflege in einer optionalen Excel-Spalte „Qualifiziert“ (z. B. „1; 8; 12“, leer = jeder), in der App im Detailpanel und in der Tabelle änderbar.
- Zuordnung eines nicht qualifizierten Mitarbeiters von Hand: Rückfrage wie bei E50.

Nachbesserung 10.11.2026 (Rückmeldung des Nutzers: Freitext ungünstig): In der App wird die Qualifikation angekreuzt statt getippt – Auswahlliste mit allen Mitarbeitern der Linie, die der Station zuerst, „Auswahl aufheben (jeder)“. In Excel bleibt die Spalte „1; 8; 12“.

Umsetzung: Die Rückfrage gilt für alle Zuordnungen (Auswahl, Ziehen auf eine Spur oder einen Mitarbeiterbalken, „+ Mitarbeiter N hinzufügen“). Nach Bestätigung bleibt eine Warnung „nicht als qualifiziert eingetragen“ am Arbeitsgang (Konfliktübersicht, Tooltip), wie die Markierung bei E50. Die Mitarbeiterauswahl kennzeichnet nicht qualifizierte Mitarbeiter. Import: ungültige Angaben sind Fehler; ein zugeordneter, nicht qualifizierter Mitarbeiter ist eine Warnung. Bei Prozesszeiten ohne Wirkung. Excel-Export mit Spalte „Qualifiziert“. Code: `src/domain/model/qualification.ts`, Operation `setQualified`, Rückfrage `assignmentWarning` in `movePreview.ts`, Eingabe `qualified-input.tsx`. Migration `202611100002_qualification.sql` mit Datenbanktest. Tests in `import.test.ts`, `operations.test.ts`, Browsertest `tests/e2e/qualification.spec.ts`.

## Stationsübergreifender Verteilungsvorschlag

**E52 – offen (10.11.2026):** Nutzer fragt, ob der Verteilungsvorschlag (E43) Mitarbeiter aus anderen Stationen heranziehen kann, um eine Station unter den Takt zu bringen. Heute nicht: Der Vorschlag verteilt nur auf die Mitarbeiter, die schon an der gewählten Station eingetragen sind (Springer nach E40 eingeschlossen, ihre Einsätze an anderen Stationen werden mitgerechnet). Er kann Mitarbeiter entlasten, aber keine hinzunehmen; alle anderen Stationen bleiben unverändert. Hält die Station den Takt mit ihrem Personal nicht, bleibt die Stationshöhe im Vorschlag über dem Takt.

Zu klären, bevor umgesetzt wird:

- Woher darf der Vorschlag Mitarbeiter holen: aus jeder Station der Linie, nur aus Nachbarstationen oder nur von Mitarbeitern, die schon Springer sind?
- Darf ein Mitarbeiter ganz wechseln oder nur einzelne Arbeitsgänge an der Zielstation übernehmen (Springer nach E40)?
- Darf die abgebende Station dadurch über den Takt kommen, oder muss sie den Takt weiter halten?
- Gilt die Qualifikation (E51) als harte Grenze, wie bisher?
- Sollen statt Personen auch Arbeitsgänge in eine andere Station verschoben werden dürfen (heute nach F61 nur von Hand, der Mitarbeiter wird dabei entfernt)?
- Ziel: eine Station unter Takt bringen, oder mehrere bzw. die ganze Linie in einem Lauf ausgleichen (vgl. E43, mögliche Ergänzungen)?

## Qualifikationsstufen

**E53 – entschieden und umgesetzt (10.11.2026):** Der Teamsprecher liefert die Qualifikation der Mitarbeiter je Tätigkeit in Stufen: 0 = keine Qualifizierung, 1 = unter Anleitung, 2 = selbstständig, 3 = kann andere anlernen. Heute kennt die App je Arbeitsgang nur qualifiziert ja/nein (E51, Spalte „Qualifiziert“, leer = jeder).

Nutzerentscheidungen:

- Lieferform: Matrix in der vorhandenen Excel-Tabelle, je Mitarbeiter eine weitere Spalte mit dem Kopf „Mitarbeiter N“, Zeilen mit derselben Arbeitsgang-ID wie bisher (Beispiel `Qualimatrix_Matrix_Bereich_4_Beispiel.xlsx`, nicht im Repository).
- Eine Spalte „Ohne Qualifizierung möglich“ mit „ja“/„nein“ kennzeichnet Arbeitsgänge, die jeder ausführen darf ; die App liest auch „Unqualifiziert möglich“ mit „x“ wie in der Beispieldatei, weil die Datei laut Nutzer so aussehen wird.
- Stufe 1 wird im Verteilungsvorschlag (E43) nie eingeplant.
- Stufe 3 wird nicht eigens angezeigt; Anforderungen wie „mindestens ein Anlerner je Station“ kommen vorerst nicht hinzu.

Weitere Nutzerentscheidungen (10.11.2026):

- Leere Zellen soll es nicht geben; kommen sie vor, werden sie hervorgehoben (Warnung im Import und Markierung am Arbeitsgang in der App) und als Stufe 0 gewertet.
- Bestehende Szenarien mit Qualifikation aus der Spalte „Qualifiziert“: eingetragene Mitarbeiter gelten als Stufe 2, alle übrigen als Stufe 0.
- Stufe 1 wird vorerst nicht eingeplant, weil eine Standardverteilung erstellt wird. Für die App heißt das: Stufe 0 und 1 gelten als nicht qualifiziert, Zuordnung von Hand nur nach Rückfrage wie bei E51/E50, danach bleibt eine Warnung am Arbeitsgang. Der Verteilungsvorschlag nimmt nur Stufe 2 und 3 (vom Nutzer bestätigt).
- Die Spalte „Qualifiziert“ entfällt; die Qualifikation kommt nur noch aus der Matrix.

- „x“ und „?“ in der Beispieldatei sind Platzhalter, die der Teamsprecher noch durch Stufen ersetzt.

Umsetzung (neue Anforderung F143, Ausgestaltung durch das Entwicklungsteam, Änderungswünsche offen):

- Import: Spalten „Mitarbeiter N“ (Groß-/Kleinschreibung egal, auch „Mitarbeiter 08“) bilden die Matrix, Stufe als Zahl oder Text 0–3. Andere Einträge (auch „x“, „?“) sind Fehler, zusammengefasst je Zeile; die Zeile ist in Excel zu korrigieren. Leere Zellen: Warnung je Zeile („Keine Stufe für Mitarbeiter 3, 5“). Mitarbeiter des Szenarios ohne eigene Spalte: ein Hinweis an seiner ersten Zeile, er gilt überall als 0. Doppelte Matrixspalte: Datei wird abgelehnt. Prozesszeiten übernehmen keine Matrix und erhalten keine Hinweise. Bei „Ohne Qualifizierung möglich“ = ja keine Hinweise zu leeren Zellen. Dateien ohne Matrixspalten: jeder kann jeden Arbeitsgang ausführen (wie vor E51). Die Importvorschau zeigt je Zeile eine Spalte „Qualifikation“ (qualifiziert, leer, ungültig).
- App: Feld „Qualifiziert“ in Tabelle und Detailpanel zeigt die Nummern mit Stufe 2 oder 3 („1, 8, 12“), „niemand“, „jeder“ (ohne Matrix) oder „ohne“ (ohne Qualifizierung möglich); bei leeren Zellen gelber Rahmen mit Warnsymbol. Die Auswahl zeigt je Mitarbeiter der Linie (die der Station zuerst) Schaltflächen 0–3, leere Zellen hervorgehoben, dazu „Ohne Qualifizierung möglich“. Leere Zellen erscheinen als Warnung am Arbeitsgang (Konfliktübersicht, Tooltip). Mitarbeiterauswahl: „– nicht qualifiziert (Stufe 1)“. Rückfrage „Nicht qualifiziert“ mit Stufe und den Qualifizierten.
- Verteilungsvorschlag (E43): nur Stufe 2 und 3, Stufe 0/1 werden wie bisher vor der Suche ersetzt.
- Excel-Export: Spalte „Ohne Qualifizierung möglich“ und, sobald ein Arbeitsgang eine Matrix hat, je Mitarbeiter (Matrix und Szenario) eine Spalte; leere Zellen bleiben leer, Mitarbeiter ohne Eintrag erhalten 0. Arbeitsgänge ohne Matrix werden dann mit „ja“ ausgegeben, damit nach erneutem Import weiterhin jeder sie ausführen darf.
- Datenbank: Migration `202611100003_qualification_levels.sql` (Spalten `qualification` jsonb mit Prüfung und `without_qualification`, alte Spalte `qualified_employees` entfällt, bestehende Einträge als Stufe 2 übernommen).
- Code: `src/domain/model/qualification.ts`, Import `validateRows.ts`/`workbook.ts`, Operationen `setQualificationLevel` und `setWithoutQualification`, Hinweis `qualification_missing` in `issues.ts`, Auswahl `qualified-input.tsx`. Tests: `import.test.ts`, `operations.test.ts`, `optimize.test.ts`, `excel-export.test.ts`, Datenbanktests, Browsertest `tests/e2e/qualification.spec.ts`.

Noch zu klären:

- Auswertung der Absicherung je Arbeitsgang (z. B. „nur eine Person selbstständig“).

## Abhängigkeiten grafisch pflegen

**E54 – entschieden und umgesetzt (01.12.2026):** Änderungswunsch des Nutzers, als fertiger Entwurf übergeben (ZIP `abhaengigkeiten-tab.zip` mit Patch und Übergabenotiz, nicht im Repository). Die Vorgänger je Station sollen grafisch gepflegt werden. Bisher ging das nur als Text („B; A“) in Tabelle und Detailpanel. Neue Anforderung F144.

Umsetzung (Ausgestaltung laut Entwurf, Änderungswünsche offen):

- Eigene Seite „Abhängigkeiten“ (`/szenario/abhaengigkeiten?id=…&station=…`) als dritte Ansicht neben Diagramm und Tabelle. Sie wird über die Schaltfläche „Abhängigkeiten“ im Arbeitsbereich und in der Tabellenansicht geöffnet. Stationsauswahl oben, die gewählte Station steht in der URL.
- Darstellung je Station in Stufen von links nach rechts. Stufe = längster Vorgängerpfad, Stufe 1 ist sofort startbar, Karten einer Spalte können parallel laufen. Pfeile bedeuten „muss vorher fertig sein“. Kennzahlen: Arbeitsgänge, Pfeile, Stufen, unabhängige Arbeitsgänge, überflüssige Pfeile.
- Bearbeiten: Erst die Karte anklicken, dann die Karten, die unmittelbar vorher fertig sein müssen. Ein erneuter Klick entfernt den Vorgänger. „Fertig“ oder Esc beendet die Auswahl. Karten, die schon danach kommen, sind gedimmt; ein Klick darauf erklärt, dass ein Kreis entstünde (E3).
- „Überflüssige Pfeile“ gelten schon über einen Umweg. Sie sind rot gestrichelt und lassen sich mit „Überflüssige Pfeile entfernen (n)“ in einem Schritt entfernen (Operation `removeRedundantPredecessors`, ein Rückgängig-Schritt). Welche Arbeitsgänge vorher fertig sein müssen, ändert sich dadurch nicht.
- Angezeigt und bearbeitet werden nur Vorgänger derselben Station, denn nur sie wirken zeitlich (E1a). Vorgänger anderer Stationen stehen als Hinweis auf der Karte und bleiben unverändert. Gruppen (E42) erscheinen als „gemeinsam mit …“.
- Jede Änderung läuft über die bestehende Operation `setPredecessors`. Damit gelten Kreisprüfung, Gruppenregeln, Sofortspeichern, Rückgängig und die Szenariosperre (E27, ohne Sperre schreibgeschützt) wie in Diagramm und Tabelle. Keine Datenbankänderung.
- Beim Einbau ergänzt: Einzahl „1 Arbeitsgang“, „parallel möglich“ nur bei mehreren Karten einer Stufe. Mehrere Pfeile an einer Kartenseite werden über die Kartenhöhe verteilt, damit Pfeile über mehrere Stufen (überflüssige immer) nicht auf anderen Pfeilen liegen.

Code: `src/domain/model/dependencyGraph.ts` (Unit-Tests `dependencyGraph.test.ts`), Operation in `src/domain/ops/operations.ts` (Test in `operations.test.ts`), Oberfläche `src/features/dependencies/`, Seite `src/app/szenario/abhaengigkeiten/page.tsx`, Browsertest `tests/e2e/dependencies.spec.ts`.

Abgrenzung: E47 (Vorgänger und Nachfolger im Diagramm hervorheben) bleibt offen. Die neue Seite ersetzt diese Hervorhebung im Diagramm nicht.

## Navigation im Szenario

**E55 – entschieden und umgesetzt (02.12.2026):** Rückmeldung des Nutzers zur Oberfläche. Erstens erwartet er „Abhängigkeiten“ ganz oben in der Leiste. Zweitens findet er den Vergleich-Knopf regelmäßig nicht, vor allem um aus dem Vergleich zurückzukehren. Drittens war die Personalplanung zweimal vorhanden (Kopfleiste und Schaltfläche im Diagramm); sie „kann mal raus“. Neue Anforderung F145.

Ursachen laut Bildschirmfotos bei 1366 × 768:

- Der Vergleich-Knopf stand in der Szenarioleiste. Sie scrollt mit; im Vergleich sind die Diagramme hoch, der Knopf verschwand also beim Scrollen. In Tabelle und Abhängigkeiten gab es ihn nicht.
- Im Vergleich waren beide Reiter Ist und Ziel markiert. Ein Klick auf einen Reiter setzte zwar den Reiter, ließ den Vergleich aber an. Sichtbar geschah nichts. Verlassen ließ er sich nur über denselben Knopf „Vergleich“.
- Tabelle, Abhängigkeiten und Diagramm hatten ihre Links an verschiedenen Stellen und mit verschiedenen Namen („Tabelle“, „Abhängigkeiten“, „Zum Diagramm“).

Umsetzung:

- Die Kopfleiste (bleibt beim Scrollen stehen) zeigt im geöffneten Szenario dessen Ansichten: `Szenarien › Diagramm · Vergleich · Tabelle · Abhängigkeiten`. Die aktive Ansicht ist markiert. Die einzelnen Links in Diagramm, Tabelle und Abhängigkeiten entfallen, ebenso die Abzeichen „Tabelle“ und „Abhängigkeiten“ neben dem Titel.
- „Vergleich“ öffnet den Vergleich (F122), „Diagramm“ beendet ihn und kehrt zum vorherigen Reiter zurück. Ein Klick auf den Reiter Ist oder Ziel beendet den Vergleich ebenfalls und zeigt diese Seite.
- Tabelle und Abhängigkeiten zeigen wie bisher das bearbeitete Szenario (im Vergleich und im Reiter Ziel das Ziel, sonst das Ist; F48, F118) und merken sich den Rückweg (`von`, F132).
- Die Personalplanung (F133) hat vorerst keinen Einstieg mehr: weder in der Kopfleiste noch im Diagramm. Seite, Daten und Abgleich bleiben unverändert und sind über `/personalplanung?szenario=…` erreichbar. Szenarien und Berechnung nutzen die Personalplanung nicht; dort ändert sich nichts.

Code: Linkziele rein aus Pfad und Adresse in `src/features/workspace/view-links.ts` (Unit-Tests `view-links.test.ts`), Kopfleiste `src/components/app-nav.tsx`, Reiter `src/features/workspace/scenario-bar.tsx`. Browsertests angepasst; `compare.spec.ts` prüft Öffnen und Beenden über Kopfleiste und Reiter.

Offen: Ob die Personalplanung später wieder einen Einstieg bekommt oder ganz entfernt wird, entscheidet der Nutzer.

**Teilweise abgelöst durch E56 (02.12.2026):** Ansichten und Vergleich stehen nicht mehr in der Kopfleiste, sondern im Szenariokopf. Bestehen bleiben: Ein Reiter Ist/Ziel beendet den Vergleich, die Linkziele aus `view-links.ts` und die Personalplanung ohne Einstieg.

## Seitenaufbau nach Ebenen

**E56 – entschieden und umgesetzt (02.12.2026):** Nach der Oberflächenprüfung vom 02.12.2026 (`docs/reviews/2026-12-02-oberflaeche.md`, Befunde U18–U23) hat der Nutzer „Stufe 1“ freigegeben. Anlass: „Insgesamt ist es einfach sehr unübersichtlich … man soll sofort verstehen, wo was passiert.“ Außerdem stand der Vergleich mit E55 zwischen den Ansichten, obwohl er eine Betriebsart mit zwei Szenarien ist. Neue Anforderung F146; F145 ist entsprechend angepasst.

Jede Ebene hat einen festen Platz und beantwortet eine Frage:

1. **Kopfleiste** – „Wo bin ich?“: nur „Szenarien“ (und in der Cloud Projekt und Abmelden).
2. **Szenariokopf** (`src/features/workspace/scenario-header.tsx`) – „Woran arbeite ich?“: auf Diagramm, Tabelle und Abhängigkeiten gleich. Er bleibt beim Scrollen unter der Kopfleiste stehen.
   - Zeile 1: Pfad `Szenarien › Variante …`, Szenarioname, Speicherstatus, Rückgängig/Wiederholen, „zuletzt geändert“ (Herkunft als Tooltip). Rechts die Hauptaktion und „Export“ an derselben Stelle auf allen drei Seiten. Hauptaktion ist im Diagramm „Verteilung vorschlagen“, als einziger hervorgehobener Knopf.
   - Zeile 2: Ansichten `Diagramm · Tabelle · Abhängigkeiten` als Reiter. Rechts im Diagramm Ist/Ziel mit Auswahl, „Duplizieren“ und der Schalter „Vergleich“ bzw. „Vergleich beenden“. In Tabelle und Abhängigkeiten steht dort „bearbeitet als Ist/Ziel“.
3. **Ergebnis** (`kpi-bar.tsx`) – „Wie steht die Linie da?“: Takt und Zuschlag sind direkt in der Kennzahlenleiste änderbar, neben den Kennzahlen, die sie verändern. Darunter steht eine Statuszeile für unvollständiges Ergebnis und verletzte Vorgänger sowie „Hinweise (n)“. Sie ersetzt die beiden Meldungsleisten über dem Diagramm. Im Vergleich stehen Takt und Zuschlag des Ziels in der Fußzeile der Vergleichstabelle. Die Kennzahlenleiste gibt es jetzt auf allen drei Seiten, auch bei den Abhängigkeiten.
4. **Ansichtsleiste** (nur Diagramm) – „Was sehe ich hier?“: einzeilig mit Stationen/Mitarbeiter, Suche, Filtern, „Darstellung“, „An Fenster anpassen“ und „Vollbild“. Unter „Darstellung“ (aufklappbar, bleibt offen) liegen Beschriftung, Breite, Zeitskala und in der Mitarbeiteransicht Balkenaufbau und Reihenfolge.
5. **Arbeitsfläche und Panel rechts**: Die Hinweise öffnen sich im Seitenpanel statt als Liste über dem Diagramm. Ein Klick auf einen Hinweis öffnet die Details des Arbeitsgangs.

Weitere Punkte:

- Ist/Ziel: Der ganze Kasten ist der Reiter, nicht nur das Wort (vorher 17 × 20 px). Bei gleichem Szenario auf beiden Seiten steht der nächste Schritt dabei („für einen Vergleich erst duplizieren“).
- Vollbild: Die Schalter „Kennzahlen“, „Bedienelemente“ und „Vollbild beenden“ stehen im Kopf statt schwebend über den Knöpfen (U15 behoben). „Anpassen“ erscheint dort nur, wenn die Bedienelemente ausgeblendet sind.
- Einzahl „1 Arbeitsgang“ in der Statuszeile (Teil von U14).
- Klebende Leiste der Abhängigkeiten (Stationen, Bearbeitungsfrage) liegt unter dem Szenariokopf (CSS-Variable `--scenario-header-bottom`).

Bewusst nicht umgesetzt (laut Bericht Stufe 2 und 3): Ein Menü „⋯“ mit Umbenennen und Löschen gibt es nicht; „Duplizieren“ bleibt bei Ist/Ziel, weil es das Ziel anlegt (E20). Ebenfalls offen: Szenarienliste (U25), Abhängigkeiten bei vielen Stationen (U24), U14, U16 und U17.

## Ein offenes Szenario statt Reiter Ist/Ziel

**E57 – offen (02.12.2026):** Vorschlag „Stufe 2“ aus der Oberflächenprüfung vom 02.12.2026 (U19). Statt zweier Reiter Ist/Ziel mit je einer Auswahlliste (F103, F110, F114, F115) gäbe es ein offenes Szenario, das immer das bearbeitete ist, dazu „Vergleichen mit [Szenario ▾]“ für eine schreibgeschützte Referenz. Das ändert verbindliche Anforderungen und wird erst nach Entscheidung des Nutzers umgesetzt.

## Importiertes Ausgangsszenario schützen

**E58 – offen (02.12.2026):** Ohne Vergleich wird das Ist bearbeitet. Wer nach dem Import gleich verschiebt, ändert also das importierte Ausgangsszenario (U19). Frage an den Nutzer: Soll ein importiertes Szenario geschützt werden, etwa durch eine Rückfrage „Kopie anlegen?“ beim ersten Bearbeiten? Das wäre eine neue fachliche Anforderung.
