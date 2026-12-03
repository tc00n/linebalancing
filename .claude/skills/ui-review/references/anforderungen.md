# UI-Anforderungen für Werkzeug-Oberflächen

Anforderungskatalog für Web-Werkzeuge (Fachanwendungen, keine Werbeseiten), abgeleitet aus den Prüfungen des Skills `ui-review`. Jede Anforderung ist so formuliert, dass sie beim Bauen gilt und bei der Abnahme mit dem Skill nachgewiesen werden kann.

**Verbindlichkeit:** **Muss** = Abnahmekriterium, ein Verstoß ist ein Befund. **Soll** = Abweichung nur mit Begründung im Entwicklungsplan.

**Prüfart:** **A** = automatisch gemessen (`capture.spec.ts` / `flows.spec.ts`), **S** = Sichtprüfung am Bildschirmfoto, **C** = Code-Durchsicht.

## 0 · Projektwerte

Vor Projektbeginn festlegen und in `AGENTS.md` des Projekts eintragen. Alle Anforderungen beziehen sich darauf.

| Wert                        | Bedeutung                                              | Beispiel Line Balancing                                                          |
| --------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| **Sprache, Zahlenformat**   | UI-Sprache und Format für Zahlen, Datum, Einheiten     | Deutsch, `1.234,50`, zwei Nachkommastellen, `112,50 %`                           |
| **Marke**                   | Farbvariablen, Schriften, Logo, Bausteinbibliothek     | NEONEX: `--nx-*` in `globals.css`, Inter + Albert Sans, shadcn/ui (Base UI)      |
| **Bildschirmklassen**       | kleinste, übliche und größte Darstellung               | Laptop 1366 × 768, Desktop 1920 × 1080, Workshop-Bildschirm 2560 × 1440 (Beamer) |
| **Kernansicht**             | die eine Ansicht, für die das Werkzeug da ist          | Yamazumi-Diagramm                                                                |
| **Realistische Datenmenge** | Umfang, mit dem geprüft wird (nicht das Spielbeispiel) | 20 Stationen, 60 Mitarbeiter, 160 Arbeitsgänge; Obergrenze 500                   |
| **Abstand Betrachter**      | Leseabstand an der größten Bildschirmklasse            | 3–4 m im Workshop                                                                |
| **Format-Hilfen**           | zentrale Funktionen für Zahlen und Kürzungen           | `src/lib/format.ts`                                                              |

## 1 · Sprache und Inhalt

| ID     | Anforderung                                                                                                                                                                                             | Stufe | Prüfung |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-1.1 | Alle sichtbaren Texte in der Projektsprache – auch Tooltips, Platzhalter, Screenreader-Texte (`aria-label`, `sr-only`), Fehlermeldungen und Texte aus Bibliotheken (z. B. „Close“ in Dialogbausteinen). | Muss  | A, C    |
| UI-1.2 | Zahlen ausschließlich über die Format-Hilfen ausgeben; nie rohe Werte (`0.5`, `null`, `NaN`, `undefined`).                                                                                              | Muss  | A       |
| UI-1.3 | Rechnen ohne Zwischenrundung, gerundet wird erst bei der Ausgabe.                                                                                                                                       | Muss  | C       |
| UI-1.4 | Gleiches heißt überall gleich (eine Seite, ein Name; ein Begriff, eine Bedeutung). Abkürzungen werden an einer Stelle erklärt (z. B. in der Legende).                                                   | Muss  | S       |
| UI-1.5 | Einzahl und Mehrzahl stimmen mit der Zahl überein („1 Arbeitsgang“, „2 Arbeitsgänge“).                                                                                                                  | Muss  | S, C    |
| UI-1.6 | Keine Beschriftungen in Großbuchstaben, keine kaputten Sonderzeichen.                                                                                                                                   | Muss  | A       |
| UI-1.7 | Meldungen sagen, was los ist und was zu tun ist („Zuordnen per Klick auf den Arbeitsgang“), in Anwendersprache statt Technik.                                                                           | Muss  | S       |

## 2 · Bildschirmklassen und Seitenaufbau

| ID     | Anforderung                                                                                                                                                                                 | Stufe | Prüfung |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-2.1 | Jede Seite ist in allen drei Bildschirmklassen vollständig bedienbar; die Seite selbst scrollt nie waagerecht (nur bewusst scrollbare Bereiche wie ein breites Diagramm).                   | Muss  | A       |
| UI-2.2 | Auf der kleinsten Bildschirmklasse beginnt die Kernansicht in der oberen Hälfte des Fensters (Richtwert: ≤ 400 px bei 768 px Höhe). Kopf, Kennzahlen und Werkzeuge werden dafür verdichtet. | Muss  | A       |
| UI-2.3 | Auf der größten Bildschirmklasse nutzt die Kernansicht Breite und Höhe; es gibt eine Funktion „An Fenster anpassen“ und einen Vollbildmodus mit ausblendbaren Bedienelementen.              | Muss  | S       |
| UI-2.4 | Tabellen passen in der kleinsten Bildschirmklasse ohne seitliches Scrollen oder blenden Nebenspalten bewusst aus; wichtige Spalten sind nie angeschnitten.                                  | Muss  | S       |
| UI-2.5 | Höchstens zwei Seitenbreiten: Formulare und Listen einheitlich begrenzt (z. B. `max-w-7xl`), Arbeitsflächen volle Breite.                                                                   | Soll  | S       |
| UI-2.6 | Schwebende Elemente (Vollbildleiste, Panels, Popover) verdecken keine Bedienelemente und passen in den sichtbaren Bereich.                                                                  | Muss  | S       |
| UI-2.7 | Vergleichsansichten (zwei Stände nebeneinander) halten UI-2.2 ein; Kennzahlenvergleiche sind kompakt (Kennzahlen als Spalten, Stände als Zeilen).                                           | Muss  | A       |

## 3 · Design-System (Marke)

| ID     | Anforderung                                                                                                                                                                       | Stufe | Prüfung |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-3.1 | Nur Farben aus den Farbvariablen der Marke; keine fest eingetragenen Farbwerte in Komponenten.                                                                                    | Muss  | C       |
| UI-3.2 | Nur die Schriften der Marke; höchstens etwa 7 Schriftgrößen je Seite außerhalb von Diagrammen.                                                                                    | Muss  | A       |
| UI-3.3 | Wenige Eckenradien und Schatten (Richtwert ≤ 4 bzw. ≤ 3 je Seite); gleiche Elemente haben gleiche Abstände und Ränder, Kanten fluchten.                                           | Soll  | A, S    |
| UI-3.4 | Gleiche Bedeutung, gleiche Farbe auf allen Seiten (z. B. Überlast, unvollständig, verschoben, Suchtreffer). Information nie nur über Farbe (zusätzlich Text, Symbol oder Muster). | Muss  | S       |
| UI-3.5 | Für Text gibt es eigene, dunklere Stufen der Signalfarben (Warnung, Fehler), damit UI-8.4 erfüllt ist; die Markenfarben bleiben für Flächen, Linien und Rahmen.                   | Muss  | C       |
| UI-3.6 | Werkzeug, keine Werbeseite: keine dekorativen Animationen, keine Hero-Bereiche, keine Weichzeichner hinter Panels. Bewegung nur als Antwort auf eine Aktion (≈ 150–250 ms).       | Muss  | S       |
| UI-3.7 | Je Bereich genau eine hervorgehobene Hauptaktion; Nebenaktionen zurückgenommen.                                                                                                   | Soll  | S       |
| UI-3.8 | Informationsdichte eines Arbeitswerkzeugs: Kennzahlen als schmale Leiste statt großer Kacheln mit einer Zahl; gleiche Information auf allen Seiten in gleicher Form.              | Soll  | S       |

## 4 · Bausteine und Muster

| ID     | Anforderung                                                                                                                                                                                                 | Stufe | Prüfung |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-4.1 | Keine Bedienelemente im Browser-Standardstil. Auswahllisten, Optionsfelder, Kästchen, Datei-Auswahl und Aufklapper sind gestaltet – als Baustein oder zentral im Basis-Stylesheet, damit sie nativ bleiben. | Muss  | A       |
| UI-4.2 | Gleich beschriftete Knöpfe sehen auf allen Seiten gleich aus (z. B. „Datei auswählen“).                                                                                                                     | Muss  | A       |
| UI-4.3 | Eine Navigation in der Kopfzeile für alle Seiten (außer Anmeldung) mit markierter aktiver Seite; keine eigenen Rückwege je Seite. Kontextlinks (z. B. „Zum Szenario“) nur zusätzlich.                       | Muss  | S       |
| UI-4.4 | Ein Symbolsatz, gleiche Größe und Strichstärke je Stufe; keine Symbole ohne Bedeutung.                                                                                                                      | Soll  | S       |
| UI-4.5 | Gemeinsame Bausteine statt Nachbauten (Knopf, Karte, Tabelle, Hinweis, Dialog, Seitenpanel).                                                                                                                | Muss  | C       |

## 5 · Rückfragen, Meldungen, Unumkehrbares

| ID     | Anforderung                                                                                                                                            | Stufe | Prüfung |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------- |
| UI-5.1 | Keine Browser-Dialoge (`window.confirm`, `window.alert`, `window.prompt`). Rückfragen und Meldungen über einen gestalteten Dialog im Design der Marke. | Muss  | C       |
| UI-5.2 | Die Hauptaktion im Dialog sagt, was passiert („Trotzdem verschieben“, „Endgültig löschen“), nicht „OK“. Abbrechen ändert nichts.                       | Muss  | S       |
| UI-5.3 | Rückfragen nennen den Grund konkret, bei mehreren Gründen als Liste (z. B. verletzte Beziehungen).                                                     | Muss  | S       |
| UI-5.4 | Unumkehrbare Aktionen (Löschen, Zugang entziehen) nur nach Rückfrage, mit roter Hauptaktion und Hinweis „lässt sich nicht rückgängig machen“.          | Muss  | S       |
| UI-5.5 | Fachliche Texte von Rückfragen entstehen in der Fachlogik (testbar), die Oberfläche setzt sie nur.                                                     | Soll  | C       |

## 6 · Eingaben

| ID     | Anforderung                                                                                                                                                                       | Stufe | Prüfung |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-6.1 | Ungültige Eingaben werden nie stillschweigend verworfen: Die Eingabe bleibt zum Korrigieren stehen, daneben steht, warum sie nicht übernommen wurde und welcher Wert weiter gilt. | Muss  | A, S    |
| UI-6.2 | Typische Fehleingaben werden erkannt und konkret benannt (z. B. Punkt statt Komma: „Bitte mit Komma eingeben, z. B. 1,5“).                                                        | Muss  | A       |
| UI-6.3 | Esc stellt den vorherigen Wert her; Enter übernimmt.                                                                                                                              | Soll  | S       |
| UI-6.4 | Nicht änderbare Werte sind als solche gekennzeichnet (z. B. Schloss „importiert, schreibgeschützt“).                                                                              | Muss  | S       |
| UI-6.5 | Importe zeigen Fehler zeilengenau in einer Vorschau, korrigierbare Werte direkt dort, und lassen die Übernahme erst zu, wenn keine Fehler mehr vorliegen.                         | Muss  | A, S    |

## 7 · Zustände und Rückmeldung

| ID     | Anforderung                                                                                                                                                                      | Stufe | Prüfung |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-7.1 | Jeder Leerzustand erklärt den nächsten Schritt (kein Inhalt, keine Treffer, keine Daten importiert).                                                                             | Muss  | A, S    |
| UI-7.2 | Fehlerzustände (falsche Datei, Ladefehler, Speichern fehlgeschlagen) sind sichtbar, verständlich und verschlucken nichts.                                                        | Muss  | A, S    |
| UI-7.3 | Unvollständige Ergebnisse sind direkt an den betroffenen Werten markiert, nicht nur in einer Sammelmeldung.                                                                      | Muss  | S       |
| UI-7.4 | Schreibgeschützte und gesperrte Zustände nennen den Grund und was man tun kann (wer bearbeitet, übernehmen, neu laden).                                                          | Muss  | S       |
| UI-7.5 | Speicherstatus sichtbar; „gespeichert“ erst nach Bestätigung durch den Server.                                                                                                   | Muss  | C       |
| UI-7.6 | Hinweise und Regelverstöße sind dort sichtbar, wo gearbeitet wird (z. B. Warnmarke am Element im Diagramm), nicht nur als Zähler oder in einer Liste.                            | Muss  | S       |
| UI-7.7 | Hover, Drücken, Auswahl, Ziehen (mit Markierung erlaubter und problematischer Ziele), Laden und Rückgängig/Wiederholen sind sichtbar.                                            | Muss  | A, S    |
| UI-7.8 | Automatische Vorschläge oder Berechnungen zeigen vorher/nachher und listen die Änderungen konkret auf („C: Mitarbeiter 2 → Mitarbeiter 1“); Rot nur mit Erklärung („über Takt“). | Muss  | S       |

## 8 · Barrierefreiheit und Tastatur

| ID     | Anforderung                                                                                                                            | Stufe | Prüfung |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-8.1 | Alle Bedienelemente per Tab erreichbar, Reihenfolge folgt dem Bild; Esc schließt Panels, Popover und Dialoge.                          | Muss  | A       |
| UI-8.2 | Fokus überall deutlich sichtbar, auch auf farbigen Flächen.                                                                            | Muss  | A       |
| UI-8.3 | Jedes Bedienelement hat einen zugänglichen Namen in der Projektsprache; Bereiche, Tabellen und Dialoge sind benannt.                   | Muss  | A       |
| UI-8.4 | Kontrast Text ≥ 4,5 : 1, große Schrift und Symbole ≥ 3 : 1 – ausdrücklich auch für Warn- und Signaltexte und Schrift auf Signalfarben. | Muss  | C, S    |
| UI-8.5 | Klickflächen mindestens 24 × 24 px (die Fläche darf größer als das Symbol sein).                                                       | Soll  | A       |
| UI-8.6 | Für jede Zieh-Aktion gibt es eine Alternative ohne Ziehen (z. B. Auswahl im Detailpanel).                                              | Muss  | S       |

## 9 · Datenvisualisierung (Kernansicht)

| ID     | Anforderung                                                                                                                                                                                                            | Stufe | Prüfung |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-9.1 | Beschriftungen wachsen mit der Darstellung (Zeichenfläche bzw. Balkenbreite) und sind auf der größten Bildschirmklasse aus dem Betrachterabstand lesbar; Untergrenze ≈ 10 px, nichts bleibt bei 10 px, wenn Platz ist. | Muss  | A, S    |
| UI-9.2 | Beschriftungen passen sich dem Platz an und laufen nie ineinander. Bei Platzmangel zuerst das Unterscheidende zeigen (Ende einer ID „…010“, Nummer statt Name „17“), sonst lieber leer als „A…“.                       | Muss  | A, S    |
| UI-9.3 | Grenzwert-Linien (z. B. Takt) tragen ihren Wert; Überschreitungen sind deutlich markiert (Farbe und Form).                                                                                                             | Muss  | S       |
| UI-9.4 | Eine vollständige Legende erklärt jede Farbe, jedes Muster und jede Abkürzung.                                                                                                                                         | Muss  | S       |
| UI-9.5 | Tooltip und Detailpanel zeigen den vollen Inhalt dessen, was im Diagramm gekürzt ist.                                                                                                                                  | Muss  | S       |
| UI-9.6 | Mit der realistischen Datenmenge geprüft, nicht nur mit dem Spielbeispiel.                                                                                                                                             | Muss  | A       |
| UI-9.7 | Mehrere Ansichten derselben Daten (z. B. nach Station / nach Person) nutzen gleiche Farben und Werte.                                                                                                                  | Muss  | S       |

## 10 · Tabellen

| ID      | Anforderung                                                                                                      | Stufe | Prüfung |
| ------- | ---------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-10.1 | Klare Kopfzeile, dezente Trennlinien, Zahlen rechtsbündig mit gleichbreiten Ziffern.                             | Muss  | S       |
| UI-10.2 | Hinweise je Zeile unter der Zeile über die Breite statt in einer schmalen Spalte.                                | Soll  | S       |
| UI-10.3 | Bearbeitbare Zellen so schmal wie ihr Inhalt; Spaltenköpfe dürfen umbrechen, Inhalte nicht abgeschnitten werden. | Muss  | S       |
| UI-10.4 | Sortierung und Gruppierung sichtbar; Filter mit Trefferzahl und Zurücksetzen.                                    | Soll  | S       |

## 11 · Export und Druck

| ID      | Anforderung                                                                                                                             | Stufe | Prüfung |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-11.1 | Exportierte Grafiken füllen die Bildbreite, Beschriftungen sind vollständig; Kopf mit Titel, Stand und Hinweisen (z. B. unvollständig). | Muss  | A, S    |
| UI-11.2 | Exporte zeigen dieselben Markierungen wie die Oberfläche (Legende, Warnmarken, Grenzwerte).                                             | Muss  | S       |
| UI-11.3 | Dateinamen sprechend und ohne Zeichen, die Betriebssysteme ablehnen.                                                                    | Muss  | A       |

## 12 · Tempo und Stabilität

| ID      | Anforderung                                                                        | Stufe | Prüfung |
| ------- | ---------------------------------------------------------------------------------- | ----- | ------- |
| UI-12.1 | Keine Konsolenfehler, keine Hydrationsfehler, keine fehlgeschlagenen Anfragen.     | Muss  | A       |
| UI-12.2 | Kernansicht mit der realistischen Datenmenge in unter 2 s fertig (lokal gemessen). | Muss  | A       |
| UI-12.3 | Lange Berechnungen laufen im Hintergrund mit Fortschritt und Abbrechen.            | Muss  | S       |

## 13 · Nachweis und Abnahme

| ID      | Anforderung                                                                                                                                                                     | Stufe | Prüfung |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| UI-13.1 | Jede Seite und Ansicht ist im automatischen Lauf des Skills enthalten (`capture.spec.ts`), jeder Kernablauf im Ablaufskript (`flows.spec.ts`). Neue Seiten werden dort ergänzt. | Muss  | C       |
| UI-13.2 | Vor jeder Abnahme läuft `ui-review`; Befunde stehen mit Kennung und Status in `docs/reviews/JJJJ-MM-TT-oberflaeche.md`.                                                         | Muss  | C       |
| UI-13.3 | Änderungen am Erscheinungsbild werden mit Bildschirmfoto vorher/nachher an der betroffenen Bildschirmklasse belegt.                                                             | Soll  | S       |
| UI-13.4 | Bedienelemente werden in Browsertests über Rolle und Namen angesprochen; wer einen Namen ändert, passt die Tests an.                                                            | Muss  | C       |
