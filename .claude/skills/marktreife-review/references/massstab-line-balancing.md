# Maßstab: Line Balancing in etablierten Werkzeugen

Dieser Maßstab dient dem Bereich **L** der Prüfung. Er beschreibt, was Planer von einem professionellen Line-Balancing-Werkzeug erwarten. So wird „fehlt“ zu einer prüfbaren Aussage.

Inhalt:

- [Quellenlage](#quellenlage)
- [Begriffe und Kennzahlen](#begriffe-und-kennzahlen)
- [Fähigkeitskatalog](#fähigkeitskatalog)
- [Einsatzkontext Reisemobilbau](#einsatzkontext-reisemobilbau)
- [Stärken, die fair zu würdigen sind](#stärken-die-fair-zu-würdigen-sind)

## Quellenlage

Der Katalog beruht auf allgemeinem Marktwissen über verbreitete Werkzeuge, Stand der Erstellung 01.12.2026. Die einzelnen Produktversionen wurden nicht nachgeprüft. Schreib das so in den Bericht. Für eine Aussage über ein bestimmtes Produkt („DELMIA kann X“) recherchierst du aktuell und nennst die Quelle.

| Werkzeug (Beispiele)                            | Schwerpunkt                                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Siemens Tecnomatix und Teamcenter Manufacturing | Montageplanung im PLM-Zusammenhang, Line Balancing, Ergonomie, Ablaufsimulation (Plant Simulation)            |
| Dassault DELMIA (3DEXPERIENCE)                  | Prozess- und Linienplanung, Line Balancing, Ergonomie, Simulation                                             |
| Proplanner                                      | Montageplanung, Mehrmodell-Line-Balancing, Yamazumi, Arbeitsanweisungen                                       |
| Avix                                            | Zeitanalyse per Video, Yamazumi, Balancing, Ergonomie, Standardarbeit                                         |
| MTM-Werkzeuge (z. B. TiCon)                     | Zeitbausteine nach MTM, Arbeitsplangestaltung, Austaktung                                                     |
| Excel-Vorlagen und Lean-Toolkits                | Untere Vergleichsgrenze: Das nutzen die meisten Betriebe heute. Der Mehrwert der App misst sich zuerst daran. |

Der Vergleich ist zweiseitig. Gegenüber Planungssuiten ist die App schmal, gegenüber Excel deutlich überlegen. Beides gehört in den Bericht.

## Begriffe und Kennzahlen

**Problemklassen** (geläufig in Literatur und Werkzeugen):

- **SALBP-1:** Mindestzahl an Stationen bzw. Personen bei gegebenem Takt.
- **SALBP-2:** kleinster Takt bei gegebener Besetzung.
- **Mehrmodell-Line-Balancing:** mehrere Modelle oder Varianten auf derselben Linie mit einer gemeinsamen Zuordnung. Bewertet wird nach Modellmix und je Modell.
- **Modellfolge (Sequenzierung):** In welcher Reihenfolge laufen die Modelle, damit keine Station mehrfach hintereinander überlastet ist?
- **Erweiterungen:**
  - U-Linien;
  - parallele Stationen;
  - Mehrtakt- oder Doppelstationen (eine Arbeit über zwei Takte);
  - Zonenrestriktionen: Arbeitsgänge, die zusammen oder getrennt liegen müssen;
  - Betriebsmittelrestriktionen.

**Kennzahlen** (c = Takt, t_i = Arbeitsinhalt der Station oder Person i, n = Zahl der Stationen bzw. Personen, Σt = gesamter Arbeitsinhalt):

| Kennzahl                       | Formel                                                  | Bezug zur App                                                                                                   |
| ------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Theoretische Mindestbesetzung  | ⌈Σt · (1 + Zuschlag) / c⌉                               | nur auf der Seite Personalplanung, fest gegen 70 min                                                            |
| Bandwirkungsgrad               | Σt / (n · c)                                            | ähnlich der Personalauslastung (F108), die aber Wartezeit und Zuschlag enthält; Unterschied im Bericht erklären |
| Abtaktverlust (Balance Delay)  | 1 − Bandwirkungsgrad                                    | nicht ausgewiesen                                                                                               |
| Glättungsindex                 | √(Σ (t_max − t_i)²)                                     | nicht ausgewiesen                                                                                               |
| Kundentakt                     | verfügbare Arbeitszeit je Zeitraum / Bedarf je Zeitraum | Takt wird von Hand eingegeben (F59)                                                                             |
| Mehrmodell: gewichteter Inhalt | Σ_m Anteil_m · t_i,m                                    | nicht vorhanden                                                                                                 |
| Mehrmodell: Spitzenlast        | max_m t_i,m                                             | nicht vorhanden                                                                                                 |
| Einsparung                     | (n_Ist − n_Ziel) · Kosten je Person und Jahr            | nicht vorhanden                                                                                                 |

## Fähigkeitskatalog

Je Fähigkeit: was in etablierten Werkzeugen üblich ist, die Prüffrage an die App und die Folge, wenn die Fähigkeit fehlt. Die Fundstellen in der App stehen in [checkliste.md](checkliste.md), Abschnitt L.

### 1 · Yamazumi und Taktvergleich

- **Üblich:** gestapelte Arbeitsinhalte je Station oder Person, Taktlinie, Überlast farbig, Wertschöpfung und Verschwendung unterscheidbar.
- **Prüffrage:** Zeigt die App die echte Belegung je Person, oder stapelt sie nur Summen? Sind Wartezeit, Zuschlag und Prozesszeit unterscheidbar?
- **Folge, wenn es fehlt:** Grundfunktion; ohne sie ist die App ein Excel-Ersatz ohne Mehrwert.

### 2 · Mehrere Personen, Parallelität, Prozesszeiten

- **Üblich:** mehrere Werker je Station, gemeinsam ausgeführte Arbeitsgänge, Maschinen- und Prozesszeiten getrennt von der Handzeit (wie in der Standardarbeitskombinationstabelle).
- **Prüffrage:** Plant die App den zeitlichen Ablauf je Person, oder teilt sie den Inhalt nur durch die Kopfzahl?
- **Folge, wenn es fehlt:** Stationen mit mehreren Personen werden falsch bewertet.

### 3 · Vorrangbeziehungen

- **Üblich:** Vorranggraph als Ansicht und Editor, Prüfung auf Kreise und Lücken, Pflege auf Ebene von Baugruppen, Übernahme aus Stückliste oder PLM.
- **Prüffrage:** Wie aufwendig ist es, für 300 bis 500 Arbeitsgänge belastbare Vorgänger zu pflegen? Sieht man die Beziehungen?
- **Folge, wenn es fehlt:** Ohne Vorgänger sind Wartezeiten, Regelprüfung und jede Automatik fachlich leer.

### 4 · Restriktionen außer Vorrang

- **Üblich:**
  - Zonen bzw. Arbeitsbereiche am Produkt (innen, außen, Dach, Unterboden, links, rechts);
  - gegenseitige Behinderung im selben Bereich;
  - Betriebsmittel, die an Stationen gebunden sind;
  - feste oder verbotene Stationen;
  - Arbeitsgänge, die zusammenbleiben müssen.
- **Prüffrage:** Kann ein rechnerisch gutes Ziel praktisch unmöglich sein, ohne dass die App warnt?
- **Folge, wenn es fehlt:** Nicht umsetzbare Ziele; das Vertrauen der Planer sinkt.

### 5 · Mehrmodell und Variantenmix

- **Üblich:** eine gemeinsame Zuordnung für alle Modelle, Arbeitsinhalt je Modell, Modellmix in Prozent, Auswertung gewichtet und je Modell, Hinweise zur Modellfolge.
- **Prüffrage:** Lässt sich zeigen, dass eine Zuordnung für **alle** Modelle gleichzeitig aufgeht?
- **Folge, wenn es fehlt:** Getrennt ausbalancierte Varianten führen zu Zuordnungen, die sich nicht zugleich umsetzen lassen. Bei hoher Variantenvielfalt ist das kritisch.

### 6 · Automatische Abtaktung

- **Üblich:** linienweite Vorschläge (SALBP-1/-2) unter Vorrang-, Zonen- und Taktbedingungen, fixierbare Arbeitsgänge, mehrere Ziele (Besetzung, Glättung, Ergonomie), Ergebnis als Variante zum Vergleich.
- **Prüffrage:** Verteilt die App nur innerhalb einer Station oder über die Linie? Lassen sich Arbeitsgänge fixieren? Ist das Ergebnis reproduzierbar und erklärbar?
- **Folge, wenn es fehlt:** Der Planer balanciert die Linie von Hand; das große Einsparpotenzial bleibt ungenutzt.

### 7 · Zeitdaten

- **Üblich:**
  - Zeitbausteine (MTM, REFA-Planzeiten) oder Zeitaufnahmen mit Herkunft, Leistungsgrad und Verteilzeit nach Art;
  - Streuung bzw. Perzentil für die Taktsicherheit;
  - Änderungsdienst: neue Zeiten in bestehende Planung übernehmen.
- **Prüffrage:** Woher stammt jede Zeit, und wie gut ist sie? Was passiert mit der Planungsarbeit, wenn neue Zeiten kommen?
- **Folge, wenn es fehlt:** Scheingenauigkeit, und bei jeder Zeitänderung geht die Planungsarbeit verloren.

### 8 · Verbesserungen und Maßnahmen

- **Üblich:** Im Zielzustand lassen sich Zeiten senken, Arbeitsgänge streichen, neu anlegen oder in Vormontagen verlagern, jeweils mit Begründung und neben dem unveränderten Ausgangsstand.
- **Prüffrage:** Lässt sich das Ergebnis eines Kaizen- oder Line-Balancing-Workshops im Ziel abbilden, oder nur eine Umverteilung?
- **Folge, wenn es fehlt:** Der Mehrwert beschränkt sich auf Transparenz und Umverteilung; die größten Hebel bleiben außerhalb des Werkzeugs.

### 9 · Takt und Arbeitszeitmodell

- **Üblich:** Kundentakt aus Stückzahl, Schichten, Pausen und geplanten Stillständen; Szenarien für verschiedene Stückzahlen.
- **Prüffrage:** Muss der Takt außerhalb der App berechnet werden?

### 10 · Linienaufbau und Wege

- **Üblich:** Liniengraph (Hauptlinie, Vormontagen, Zuführpunkte), parallele Stationen, Mehrtaktstationen, Layout mit Wegezeiten.
- **Prüffrage:** Bestimmt die Namensgebung den Materialfluss? Fehlen Gehwege in der Belegung?

### 11 · Ergonomie

- **Üblich:** Belastungsbewertung je Arbeitsgang (z. B. EAWS, Leitmerkmalmethode), Summe je Person, Ausgleich als zweites Ziel, Rotation.
- **Prüffrage:** Kann eine Zuordnung zeitlich passen und körperlich überlasten?

### 12 · Streuung und Simulation

- **Üblich:** Zeitstreuung, Störungen, Puffer und Modellfolge in einer Ablaufsimulation, meist in Planungssuiten oder über eigene Simulationswerkzeuge.
- **Prüffrage:** Gibt die App an, wie oft der Takt voraussichtlich gerissen wird?
- **Einordnung:** Für ein Workshopwerkzeug ist eine Exportschnittstelle zur Simulation meist sinnvoller als eine eigene Simulation.

### 13 · Kennzahlen und Wirtschaftlichkeit

- **Üblich:** Bandwirkungsgrad, Abtaktverlust, Mindestbesetzung, Glättung, Kosten je Einheit, Einsparung in Personen und Euro.
- **Prüffrage:** Kann man nach dem Workshop den Wert des Ergebnisses in einem Satz nennen?

### 14 · Standardarbeit und Dokumentation

- **Üblich:** Standardarbeitsblatt und Arbeitsanweisungen mit Bild je Station oder Person, Standardarbeitskombinationstabelle (Hand, Maschine, Gehen), PDF-Bericht, Aushang.
- **Prüffrage:** Kommt das Ergebnis ohne Nacharbeit in Excel oder PowerPoint an die Linie?

### 15 · Planungsstände, Freigabe, Historie

- **Üblich:** Versionen mit Freigabestatus, Änderungshistorie, Vergleich beliebiger Stände, Verantwortliche.
- **Prüffrage:** Ist nachvollziehbar, wer wann welche Zuordnung freigegeben hat?

### 16 · Personaleinsatz und Qualifikation

- **Üblich:** Qualifikationsmatrix, Absicherung (mindestens zwei Personen je Tätigkeit), Rotations- und Einarbeitungsplan, Abwesenheiten.
- **Prüffrage:** Beachtet die Automatik die Qualifikation? Warnt die App vor Einzelwissen?

### 17 · Schnittstellen

- **Üblich:** Arbeitspläne aus ERP (z. B. SAP PP) oder PLM, Ist-Zeiten aus MES bzw. Betriebsdatenerfassung, Programmierschnittstelle (API).
- **Prüffrage:** Wie kommen Daten außer über Excel hinein und hinaus?

## Einsatzkontext Reisemobilbau

Die Kritikalität einer fachlichen Lücke hängt am Einsatzfall. Erster Kunde ist Eura Mobil (Reisemobile, Linie XT 686 EF). Typisch für diesen Fall:

- hohe Varianten- und Ausstattungsvielfalt bei kleinen Stückzahlen, z. B. getrennte Zeitblöcke für Diesel- und Gasheizung;
- lange Takte (Referenz 70 Minuten) und viele Personen je Station;
- überwiegend manuelle Montage im, auf und unter dem Fahrzeug, mit begrenztem Platz;
- Vormontagen (Möbel, Wände, Dach), die die Hauptlinie beliefern;
- Prozesszeiten wie Ablüften von Klebern;
- saisonal schwankende Stückzahlen.

Daraus folgt für die Kritikalität:

| Lücke                        | Kritikalität in diesem Kontext                                 | Grund                                                                            |
| ---------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Mehrmodell, Variantenmix     | kritisch                                                       | Ziele je Variante lassen sich nicht zugleich umsetzen                            |
| Zonen und Platz              | hoch                                                           | mehrere Personen in engem Fahrzeug                                               |
| Vorranggraph und Datenpflege | hoch, solange Vorgänger fehlen; mittel, wenn sie gepflegt sind | ohne Vorgänger keine belastbare Aussage; mit Vorgängern bleibt der Pflegeaufwand |
| Verbesserungen abbilden      | hoch ohne Umweg; mittel mit Umweg (z. B. zweite Importdatei)   | Workshops zielen auf Verbesserung, nicht nur auf Umverteilung                    |
| Linienaufbau mit Vormontagen | hoch                                                           | Basis 04 verlangt Vormontagen und Hauptlinie gemeinsam                           |
| Takt aus Bedarf              | mittel                                                         | saisonale Stückzahlen                                                            |
| Ergonomie                    | mittel                                                         | Überkopf- und Bodenarbeit, aber kein OEM-Standard verlangt                       |
| Simulation                   | mittel bis niedrig                                             | lange Takte, Workshopfokus                                                       |

Prüfe vor der Einstufung, ob es für eine fehlende Fähigkeit eine **Umgehung** gibt, die der Nutzer tatsächlich anwendet, z. B. Ziel als eigene Excel-Datei statt Maßnahmen in der App. Eine Lücke mit gelebter Umgehung ist eine Frage von Aufwand und Nachvollziehbarkeit, keine Frage falscher Ergebnisse. Sie wird deshalb eine Stufe niedriger eingestuft.

Wird der Skill für einen anderen Kunden oder eine andere Branche genutzt, passe diesen Abschnitt zuerst an und schreib im Bericht, welcher Kontext gilt.

## Stärken, die fair zu würdigen sind

Gegenüber Excel und auch gegenüber manchem Kaufprodukt kann die App Folgendes, was du im Bericht ausdrücklich nennst, sofern es noch gilt:

- echte Ablaufplanung je Person mit Vorgängern, Wartezeit und Parallelität statt Summenbalken (F90, E3, E5);
- Prozesszeiten ohne Mitarbeiter (F135), gemeinsame Arbeitsgänge (F140), Mitarbeiter an mehreren Stationen (F134);
- Ist/Ziel-Vergleich mit Markierung verschobener Arbeitsgänge, auch über Variantengrenzen (F110–F118, F137);
- Qualifikationsmatrix mit Stufen, die der Verteilungsvorschlag einhält (F141–F143);
- Bedienung für den Workshop: Ziehen, Rückgängig, Vollbild, Export, Arbeitsfolge je Mitarbeiter;
- unveränderliche Importzeiten und Rechte in der Datenbank durchgesetzt, Hosting in der EU;
- jede fachliche Festlegung nachvollziehbar dokumentiert (F- und E-Nummern).
