# Berichtsvorlage Marktreife-Prüfung

Datei: `docs/reviews/JJJJ-MM-TT-marktreife.md`. Vorbild: [2026-12-01-marktreife.md](../../../../docs/reviews/2026-12-01-marktreife.md).

Der Bericht richtet sich an den Projektverantwortlichen und an Entscheider. Wer nur die ersten beiden Abschnitte liest, muss das Ergebnis kennen: Gesamturteil, kritische Befunde, Reihenfolge. Die Detailabschnitte sind zum Nachschlagen gedacht und für Codex und Claude, die einen Befund bearbeiten.

## Aufbau

```markdown
# Bewertung JJJJ-MM-TT: Marktreife und fachliche Reichweite

**Stand:** Commit <hash>, <n> nicht committete Dateien (<von wem / woran>), <Migrationsstand> · **Blickwinkel:** neutral, wie eine Prüfung vor Übergabe oder Verkauf · **Maßstab:** professioneller Stand für Unternehmenssoftware und üblicher Funktionsumfang etablierter Line-Balancing-Werkzeuge · **Vorgänger:** <letzter Marktreife-Bericht oder „erste Bewertung“>

**Vorgehen:** <was gelesen, was ausgeführt, was NICHT ausgeführt wurde; Hinweis, dass der Marktvergleich auf allgemeinem Marktwissen beruht>

## Kurzfassung

<ein Absatz Gesamturteil; dann je ein Absatz Übergabe und Verkauf; dann ein Satz zum größten Hebel für den Praxisnutzen>

| Einsatz | Bewertung |
| Workshopwerkzeug beim Pilotkunden, begleitet durch NEONEX | … |
| Übergabe an den Kunden zum Eigenbetrieb (F41) | … |
| Verkauf an weitere Kunden | … |

| Bereich | Stand |
<gut / ausreichend / lückenhaft / offen je Bereich: Spezifikation, Rechenkern und Tests, Sicherheit im Code, Oberfläche, Robustheit, Betrieb, Datenschutz und Recht, Fachumfang, Eingangsdaten>

## Was die Software heute gut kann

<5–8 Punkte mit Beleg (F-Nummer, Testzahlen). Nur echte Stärken, keine Pflichtfloskeln.>

## Einstufung

<Kritikalität, Aufwand, Stufe, „Entscheidung nötig“ – wie in SKILL.md>

## Übersicht aller Befunde

| ID | Befund | Kritikalität | Stufe | Lösungsansatz (kurz) | Aufwand | Entscheidung nötig | Status |
<sortiert nach Kritikalität, innerhalb gleich nach Stufe; Status nur ab dem zweiten Bericht: neu / offen / verändert / behoben>

## 1 · Fehler und technische Schwachstellen (T)

## 2 · Professioneller IT-Stand für Übergabe und Verkauf (I)

## 3 · Line Balancing im Vergleich zu etablierten Werkzeugen (L)

### Vergleich auf einen Blick

| Fähigkeit | In etablierten Werkzeugen üblich | Diese Software |

## 4 · Grenzen des Rechenmodells

| Annahme | Quelle | Was das für die Aussage bedeutet |

## 5 · Was den Praxisnutzen bremst (N)

## 6 · Empfohlene Reihenfolge

### Stufe 1 · Pilot absichern (<Zeitraum>)

### Stufe 2 · Übergabe an den Kunden (<Zeitraum>)

### Stufe 3 · Verkauf an weitere Kunden (<Zeitraum>)

### Entscheidungen, die vor Stufe 2 fallen sollten

## Status früherer Befunde

<nur ab dem zweiten Bericht: je Kennung behoben (womit, Datum) / offen / verändert>

## Anhang · Prüfergebnisse vom TT.MM.JJJJ

| Prüfung | Ergebnis |
```

## Befundformat

```markdown
### T1 · <Kurztitel in Anwendersprache> (Kritisch)

- **Wo:** `pfad/datei.ts:12–30`, Dokumentstelle (F37, E27)
- **Problem:** <was die Software tut oder nicht kann, ein bis zwei Sätze>
- **Beleg:** <Prüfergebnis, Messung, Gegenprobe, Codestelle – oder „nicht belegt, Vermutung“>
- **Bezug:** <Anforderung, Entscheidung oder Festlegung, die betroffen ist>
- **Folge:** <konkreter Fall in Werkstattsprache: wer, was, warum ein Problem>
- **Lösungsansatz:** <was zu tun ist; „Entscheidung nötig (F17, E41)“ wenn eine Festlegung geändert würde>
- **Aufwand:** <S/M/L/XL>
```

Felder ohne Inhalt weglassen. Für fachliche Lücken (L) passt oft **Stand / Üblich / Grenze / Lösungsansatz** besser als **Problem / Beleg**.

## Formulierungshilfen

- **Folge statt Technik:** „Eine halbe Stunde Workshoparbeit kann verloren gehen“ statt „Promise-Kette bleibt rejected“. Die Technik steht unter „Wo“.
- **Festlegung respektieren:** „Die App verteilt nur um, weil Zeiten unveränderlich sind (F17) und keine Schritte angelegt werden dürfen (F29). Das schützt die Messdaten, begrenzt aber den Nutzen, weil …“. Nicht schreiben: „F17 ist falsch“.
- **Unsicheres kennzeichnen:** „ausnutzbar ist das vermutlich nicht, weil …“ oder „nicht geprüft“. Bei Produktvergleichen: „in Planungssuiten üblich“, nicht „Siemens kann“, solange es nicht recherchiert ist.
- **Recht als Risiko:** „In Betrieben mit Betriebsrat in der Regel mitbestimmungspflichtig (§ 87 Abs. 1 Nr. 6 BetrVG); mit Betriebsrat und Datenschutzbeauftragtem klären.“ Kein Urteil fällen.
- **Akutes hervorheben:** Was beim nächsten Deployment oder Workshop schiefgeht, steht zusätzlich in der Kurzfassung bzw. im Chat, z. B. „Migration X nur gemeinsam mit dem Code ausliefern“.
- **Zahlen nennen:** Testzahlen, Anteil der Arbeitsgänge mit Vorgängern, Anzahl offener E-Nummern, Rechenzeit. Zahlen machen den Bericht überprüfbar und den nächsten Bericht vergleichbar.

## Länge

Ziel ist Vollständigkeit bei knapper Sprache. Übersicht und Kurzfassung passen auf zwei Bildschirmseiten. Ein Detailbefund hat fünf bis acht Zeilen. Wiederholungen zwischen Übersicht, Detail und Reihenfolge sind gewollt, weil die Abschnitte unabhängig voneinander gelesen werden. Erklärungen werden aber nicht wiederholt.
