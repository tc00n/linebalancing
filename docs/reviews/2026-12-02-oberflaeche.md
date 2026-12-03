# Oberflächenprüfung 2026-12-02

**Stand:** Commit `f0bc8f1`. Nicht committet sind 62 Dateien:

- von Claude: Seite „Abhängigkeiten“ (E54), Navigation in der Kopfleiste (E55), Next.js-Update;
- aus früheren Sitzungen: unter anderem die Qualifikationsstufen.

Im Arbeitsbaum fehlen die Skills `frontend-design` und `fullstack-review`. Den Gestaltungsmaßstab habe ich deshalb aus dem Commit gelesen.

**Maßstab:** Spezifikation (bis F145), NEONEX Corporate Design (E30), F125, Anforderungskatalog `ui-review`.

**Umfang:** alle Seiten und Ansichten. Schwerpunkt auf Wunsch des Nutzers: Gesamtaufbau, Hierarchie, Anordnung und Bedienbarkeit („man soll sofort verstehen, wo was passiert“). Dazu ein Entwurf, wie man die Oberfläche neu aufbauen würde.

**Vorgehen:**

- **Automatischer Lauf** `ui-review` mit 165 Bildern, lokaler Modus. Drei Auflösungen: 1366 × 768 (Laptop), 1920 × 1080 (Desktop) und 2560 × 1440 (Workshop-Bildschirm). Zwei Datensätze:
  - Beispiel E7;
  - realistische Linie: 20 Stationen, 60 Mitarbeiter, 160 Arbeitsgänge, Takt 70 min.
- **Alle Abläufe aus `flows.spec.ts`** sind ohne Fehler durchgelaufen.
- **Zusatzaufnahmen** (Bilder `zusatz-*`):
  - Abhängigkeiten mit 20 Stationen;
  - Szenarienliste mit zwei Varianten;
  - Vergleich nach dem Scrollen.
- **Code-Durchsicht** der Seitenköpfe und Werkzeugleisten.
- Bildschirmfotos nur lokal unter `%TEMP%\linebalancing-ui-review\bilder\`.

Die Befunde sind ab U18 nummeriert. U1–U17 stehen im Bericht vom 10.11.2026, so bleiben die Kennungen eindeutig.

## Zusammenfassung

Die einzelnen Bausteine sind ordentlich: Diagramm, Kennzahlen, Detailpanel, Rückfragen und Tabelle. Unübersichtlich ist ihre Anordnung. Auf der Diagrammseite stehen rund 30 Bedienelemente in vier Zeilen, alle gleich gewichtet. Sie sind nicht danach geordnet, worauf sie wirken:

- ganzes Szenario,
- Berechnung,
- Darstellung,
- Ausgabe.

Takt und Zuschlag ändern die Rechnung, stehen aber zwischen Schiebereglern für die Darstellung. Welches Szenario man gerade bearbeitet, steckt in einem Doppelelement: Ist/Ziel ist zugleich Reiter und Auswahlliste. Nach dem ersten Import stehen dort zweimal dieselben Daten. Der Vergleich ist mit E55 in die Kopfleiste gewandert. Dort steht er zwischen drei Ansichten desselben Szenarios, obwohl er eine Betriebsart mit zwei Szenarien ist. Das bestätigt den Eindruck des Nutzers.

Empfehlung: Den Seitenaufbau auf drei feste Ebenen ordnen (Abschnitt „Aufbau auf der grünen Wiese“).

- **Stufe 1** geht ohne Änderung der Spezifikation und lässt sich in einem Arbeitsschritt umsetzen.
- **Stufe 2** ersetzt Ist/Ziel durch „ein offenes Szenario + Vergleichen mit …“. Dafür braucht es eine Entscheidung, denn F103, F110 und F114 schreiben die Reiter vor.

## Automatischer Lauf

| Ansicht                | Auflösung | Auffälligkeiten                                                                   | Bewertung                     |
| ---------------------- | --------- | --------------------------------------------------------------------------------- | ----------------------------- |
| Diagramm, Mitarbeiter  | Laptop    | Diagramm beginnt bei 416 px (Richtwert 400 px)                                    | U22                           |
| Vergleich              | Laptop    | Diagramme ab 440 px                                                               | wie am 10.11., hingenommen    |
| alle Szenarioansichten | alle      | Reiter „Ist“ 17 × 20 px, „Ziel“ 25 × 20 px anklickbar                             | U19                           |
| Import-Korrektur       | alle      | „0.5“ mit Punkt                                                                   | U14, weiter offen             |
| Verteilung vorschlagen | alle      | „Close“ als Screenreader-Text; zwei Fokuswächter ohne Namen (Base UI, unsichtbar) | U14, weiter offen; Wächter ok |
| Diagramm               | alle      | Regler-Griffe 10 × 10 px, „+“ 16 × 16 px                                          | U16, weiter offen             |
| Ladezeit               | alle      | 0,6–1,7 s, keine Konsolenfehler, kein waagerechtes Überlaufen                     | gut                           |
| Tastatur               | Desktop   | kein Element ohne sichtbaren Fokus                                                | gut                           |
| Abhängigkeiten         | –         | nicht im automatischen Lauf (Verstoß gegen UI-13.1); per Zusatzaufnahme geprüft   | U24                           |

## Befunde

### U18 · Kopfleiste mischt Ansichten und Vergleich (Mittel)

**Status: behoben (02.12.2026, E56).** Ansichten als Reiter im Szenariokopf, Vergleich als Schalter „Vergleich“ / „Vergleich beenden“ bei Ist/Ziel. Die Kopfleiste enthält nur noch „Szenarien“.

- **Wo:** Kopfleiste aller Szenarioseiten (`src/components/app-nav.tsx`, E55).
- **Beobachtung:** `Szenarien › Diagramm · Vergleich · Tabelle · Abhängigkeiten`. Diagramm, Tabelle und Abhängigkeiten sind drei Blicke auf dasselbe Szenario. Der Vergleich ist eine Betriebsart mit zwei Szenarien und gehört zum Diagramm. Der Pfad nennt weder Variante noch Szenario. Worauf sich die vier Reiter beziehen, steht erst darunter im Seitentitel.
- **Folge:** Wer zwischen Diagramm, Tabelle und Abhängigkeiten wechselt, trifft auf einen Reiter, der etwas anderes tut. „Vergleich“ und „Tabelle“ wirken gleichrangig, obwohl die Tabelle den Vergleich gar nicht kennt. Mit dieser Begründung hat der Nutzer den Aufbau beanstandet.
- **Beleg:** `linie-tabelle-1366x768.png`, `zusatz-x03-abhaengigkeiten-t22.png`.
- **Vorschlag:** Vergleich zurück in den Szenariokopf, als Schalter mit sichtbarem Zustand („Vergleich mit … ✕“). Pfad und Ansichten bleiben oben, aber mit Szenarionamen: `Szenarien › Linie realistisch › Linie realistisch – Kopie ▾` und darunter in derselben stehenbleibenden Leiste `Diagramm · Tabelle · Abhängigkeiten`. Aufwand: klein. Ändert E55.

### U19 · Nicht sofort klar, welches Szenario bearbeitet wird (Hoch)

**Status: Stufe 1 behoben (02.12.2026, E56).** Der ganze Kasten ist der Reiter; Ist/Ziel stehen nicht mehr unter den zu kleinen Klickflächen. Der Hinweis bei gleichem Szenario nennt den nächsten Schritt. Tabelle und Abhängigkeiten zeigen „bearbeitet als Ist/Ziel“. **Offen:** Stufe 2 (E57) und Schutz des Ausgangsszenarios (E58).

- **Wo:** Szenariokopf (`src/features/workspace/scenario-bar.tsx`), Tabelle und Abhängigkeiten.
- **Beobachtung:**
  - Ist und Ziel sind je ein umrahmter Kasten aus Reiter und Auswahlliste. Anklickbar als Reiter ist nur das Wort „Ist“ (17 × 20 px) bzw. „Ziel“ (25 × 20 px). Ein Klick in den Rest des Kastens öffnet die Szenarioauswahl.
  - Nach dem ersten Import stehen Ist und Ziel auf demselben Szenario. Daneben steht „Ist und Ziel zeigen dasselbe Szenario.“, ohne dass gesagt wird, was zu tun ist.
  - Bearbeitet wird das Ist, solange kein Vergleich läuft. Wer nach dem Import gleich verschiebt, ändert also das importierte Ausgangsszenario.
  - Tabelle und Abhängigkeiten zeigen nur den Namen, keinen Hinweis auf Ist/Ziel.
- **Folge:** Im Workshop ist nicht sofort erkennbar, ob man gerade den Ausgangsstand oder die Planung ändert. Ein unverändertes Ist gibt es nach versehentlichem Bearbeiten nur über Rückgängig in derselben Sitzung oder einen neuen Import. F48 verlangt „Szenarioauswahl klar sichtbar“.
- **Beleg:** Messung „Kleine Klickflächen“ (`17×20 Ist`, `25×20 Ziel`); `ablauf-hinweise.png` (Ist = Ziel nach dem Import); `linie-tabelle-1366x768.png`.
- **Vorschlag:**
  - **Sofort (Stufe 1):** Ganzer Kasten als Reiter klickbar, Auswahlliste als eigenes Element dahinter. Beim Hinweis „dasselbe Szenario“ den nächsten Schritt nennen: „Für einen Vorher-Nachher-Vergleich zuerst duplizieren“, mit Knopf.
  - **Grundsätzlich (Stufe 2):** Ein offenes Szenario, das immer das bearbeitete ist (Name im Kopf mit Auswahl ▾), dazu „Vergleichen mit [Szenario ▾]“ für die schreibgeschützte Referenz. Das berührt F103, F110, F114 und F115 und braucht deshalb eine Entscheidung (siehe Fragen).

### U20 · Werkzeugleiste mischt Filter, Ansicht, Rechengrößen, Darstellung und Aktionen (Mittel)

**Status: behoben (02.12.2026, E56).** Takt und Zuschlag sind änderbar in der Kennzahlenleiste. Die Ansichtsleiste ist einzeilig, die Regler liegen unter „Darstellung“. In der Mitarbeiteransicht springt nichts mehr.

- **Wo:** Kasten über dem Diagramm (`src/features/workspace/workspace.tsx`, „Werkzeuge und Filter“).
- **Beobachtung:** In einem Kasten stehen fünf Arten von Bedienelementen gleichrangig:
  - Suche und Filter (Station, Mitarbeiter, Kategorie);
  - Ansicht (Stationen/Mitarbeiter, Summe/Zeitlich, Linie/Belegung);
  - Rechengrößen des Szenarios (Takt, Zuschlag), die gespeichert werden und alle Kennzahlen ändern;
  - Darstellung (Beschriftung, Breite, Zeitskala);
  - Aktionen (An Fenster anpassen, Vollbild, Hinweise).

  In der Mitarbeiteransicht wird der Kasten auf dem Laptop dreizeilig. Takt und Zuschlag springen an andere Stellen: Zuschlag rutscht in die zweite Zeile nach links. Die Taktzeit steht zweimal auf der Seite, einmal in der Kennzahlenleiste nur zum Lesen und einmal hier zum Ändern.

- **Folge:** Takt und Zuschlag muss man jedes Mal suchen. Dass sie die Rechnung ändern und nicht nur die Darstellung, sieht man ihnen nicht an. Die Leiste wirkt überladen, die wichtigen Schalter gehen unter.
- **Beleg:** `linie-stationen-1366x768.png` gegen `linie-mitarbeiter-1366x768.png`.
- **Vorschlag:**
  - Takt und Zuschlag in die Kennzahlenleiste, als änderbare Werte mit Stift-Symbol. Dort stehen sie neben dem, was sie verändern.
  - Beschriftung, Breite, Zeitskala, Summe/Zeitlich und Linie/Belegung in ein Menü „Darstellung ▾“.
  - In der Leiste bleiben Stationen/Mitarbeiter, Suche, Filter, Anpassen und Vollbild.

  Aufwand: mittel.

### U21 · Keine Hauptaktion, Aktionen verschiedener Reichweite durcheinander (Mittel)

**Status: behoben (02.12.2026, E56).** „Verteilung vorschlagen“ ist die einzige gefüllte Aktion. „Export“ steht auf allen drei Seiten rechts im Szenariokopf. „Anpassen“ erscheint im Vollbild nur bei ausgeblendeten Bedienelementen. Abweichend vom Vorschlag gibt es kein Menü „⋯“; „Duplizieren“ bleibt bei Ist/Ziel, weil es das Ziel anlegt.

- **Wo:** Szenariokopf, Diagrammseite.
- **Beobachtung:**
  - Zehn Knöpfe im selben Umrissstil, keiner hervorgehoben (UI-3.7).
  - „Duplizieren“ (Szenarioverwaltung, gibt es auch in der Liste) und „Verteilung vorschlagen“ (legt ein neues Szenario an) stehen neben den Ist/Ziel-Reitern.
  - „Export“ steht klein in der zweiten Zeile ganz rechts. In der Tabelle steht er anders, bei den Abhängigkeiten fehlt er ganz.
  - Im Vollbild gibt es „Anpassen“ zweimal: in der schwebenden Leiste und als „An Fenster anpassen“ in der Werkzeugleiste.
- **Folge:** Neue Anwender wissen nicht, wo sie anfangen sollen. Häufige Ausgaben wie der Export sind schwer zu finden. Aktionen, die ein neues Szenario anlegen, sind von reinen Ansichtsschaltern nicht zu unterscheiden.
- **Beleg:** `linie-stationen-1366x768.png`, `linie-vollbild-1366x768.png`, Code-Zählung der Knopfstile (`workspace.tsx`: 10 × `outline`).
- **Vorschlag:** Aktionen nach Reichweite ordnen.
  - Szenario: Menü „⋯“ neben dem Namen mit Umbenennen, Duplizieren, Löschen.
  - Ausgabe: „Export ▾“ auf allen Szenarioseiten an derselben Stelle rechts im Szenariokopf.
  - Planung: „Verteilung vorschlagen“ als einzige hervorgehobene Aktion.

  Aufwand: klein.

### U22 · Dieselbe Warnung bis zu vierfach, Meldungen schieben das Diagramm nach unten (Mittel)

**Status: behoben (02.12.2026, E56).** Eine Statuszeile in der Kennzahlenleiste („1 Arbeitsgang …“), Hinweise im Seitenpanel. In der Mitarbeiteransicht beginnt das Diagramm auf dem Laptop bei 354 statt 416 px.

- **Wo:** Diagrammseite.
- **Beobachtung:** „Arbeitsgänge ohne Mitarbeiter“ steht viermal auf der Seite:
  - „unvollständig“ an zwei Kennzahlen;
  - als Leiste „Ergebnis unvollständig: 1 Arbeitsgänge …“ (Einzahl falsch, siehe U14);
  - nach Klick auf „Hinweise“ noch einmal je Arbeitsgang als Liste zwischen Werkzeugleiste und Diagramm.

  Jede Meldung ist eine eigene Zeile über dem Diagramm. In der Mitarbeiteransicht beginnt das Diagramm auf dem Laptop bei 416 px (UI-2.2: höchstens 400 px). Mit offenen Hinweisen liegt es noch tiefer.

- **Folge:** Mehr Lesestoff als nötig, das Diagramm rückt aus dem Blick. Wichtige neue Meldungen (Konflikt, Sperre) gehen zwischen den immer gleichen unter.
- **Beleg:** `ablauf-hinweise.png`, `linie-mitarbeiter-1366x768.png` (Messung 416 px).
- **Vorschlag:** Eine Statuszeile in der Kennzahlenleiste: „⚠ 1 Arbeitsgang ohne Mitarbeiter · 1 Hinweis ▸“. Ein Klick öffnet die Hinweise rechts im Seitenpanel, so wie die Details. Die Leiste bleibt nur für Konflikt und Sperre. Aufwand: klein bis mittel.

### U23 · Die drei Ansichten eines Szenarios sind verschieden aufgebaut (Mittel)

**Status: behoben (02.12.2026, E56).** Ein gemeinsamer Szenariokopf und dieselbe Kennzahlenleiste auf allen drei Seiten; die Abhängigkeiten haben jetzt Kennzahlen und Export. Die Stationsauswahl ist noch nicht vereinheitlicht (mit U24 in Stufe 3).

- **Wo:** Diagramm, Tabelle, Abhängigkeiten.
- **Beobachtung:**
  - **Diagramm:** Titel mit Ist/Ziel, Kennzahlen, Meldung, Werkzeugleiste.
  - **Tabelle:** Titel ohne Ist/Ziel, Kennzahlen, eigene Filterleiste, Export rechts.
  - **Abhängigkeiten:** ohne Kennzahlen, ohne Export, zwei Zeilen Anleitung dauerhaft im Kopf, eigene Stationsauswahl.

  Die Station wählt man auf drei Arten: als Filter-Ausklapper (Diagramm, Tabelle), als Knopfreihe (Abhängigkeiten) und als Auswahlliste (Verteilung vorschlagen).

- **Folge:** Nach jedem Wechsel muss man sich neu orientieren. Die Seiten wirken wie drei Werkzeuge statt wie ein Szenario.
- **Beleg:** `linie-stationen-1366x768.png`, `linie-tabelle-1366x768.png`, `zusatz-x03-abhaengigkeiten-t22.png`, `linie-vorschlag-1366x768.png`.
- **Vorschlag:** Ein gemeinsamer Szenariokopf für alle drei Ansichten mit Pfad, Ansichten, Status, Rückgängig, Vergleich und Export, dazu dieselbe Kennzahlenleiste. Darunter je Ansicht nur deren eigene Leiste. Die Stationsauswahl einheitlich als Auswahl „‹ T22 ›“ mit Blättern. Aufwand: mittel.

### U24 · Abhängigkeiten: Stationsleiste und Fläche bei 20 Stationen (Mittel)

**Status: offen (Stufe 3).** Die Stationsleiste klebt jetzt beim Scrollen unter dem Szenariokopf.

- **Wo:** `/szenario/abhaengigkeiten` (`src/features/dependencies/dependency-board.tsx`), realistische Linie.
- **Beobachtung:**
  - 20 Stationsknöpfe in zwei Zeilen, jeder mit „2 →“. Was die Zahl bedeutet (Anzahl Pfeile), steht nirgends.
  - Das Brett nutzt zwei Spalten. Stufe 1 mit sechs Karten reicht auf dem Laptop unter den Bildrand, rechts bleiben zwei Drittel der Fläche leer.
  - Die Anleitung steht immer im Kopf.
  - Die Seite fehlt im automatischen Lauf (UI-13.1).
- **Folge:** Bei echten Stationen mit 30–40 Arbeitsgängen muss man lange scrollen, und Pfeile über die Bildschirmhöhe sind nicht mehr zu verfolgen.
- **Beleg:** `zusatz-x02-abhaengigkeiten-linie.png`, `zusatz-x03-abhaengigkeiten-t22.png`, `zusatz-x04-abhaengigkeiten-bearbeiten.png`.
- **Vorschlag:**
  - Stationsauswahl wie in U23. Die Zahl ausschreiben („2 Pfeile“) oder weglassen.
  - Sehr volle Stufen in mehrere Unterspalten umbrechen.
  - Anleitung als aufklappbares „So geht’s“.
  - Ansicht in `capture.spec.ts` aufnehmen.

  Aufwand: mittel.

### U25 · Szenarienliste: viele Hauptknöpfe, kaum Entscheidungshilfe (Niedrig)

**Status: offen (Stufe 3).**

- **Wo:** Startseite (`src/features/scenarios/scenario-list.tsx`).
- **Beobachtung:**
  - Jede Karte hat einen gefüllten Knopf „Öffnen“. Bei drei Szenarien sind das vier gleich starke Hauptknöpfe, mit „Excel importieren“.
  - Die Karten zeigen Stationen, Arbeitsgänge und „ohne Mitarbeiter“, aber weder Takt noch Auslastung noch Stationen über Takt.
  - Woran man ein Ausgangsszenario oder einen Vorschlag erkennt, steht nur im Untertitel („Kopie von …“).
- **Folge:** Um zu entscheiden, welches Szenario man öffnet oder vergleicht, muss man mehrere öffnen.
- **Beleg:** `zusatz-x05-szenarien.png`.
- **Vorschlag:**
  - Ganze Karte anklickbar, „Öffnen“ zurückgenommen.
  - Zwei bis drei Kennzahlen auf der Karte (Takt, Mitarbeiter, Stationen über Takt).
  - Herkunft als Abzeichen (Import, Kopie, Vorschlag).

  Aufwand: klein.

## Aufbau auf der grünen Wiese

**Leitidee:** Jede Ebene hat einen festen Platz und beantwortet genau eine Frage. Was ganz oben steht, gilt für alles darunter.

| Ebene                   | Frage                   | Inhalt                                                                                                                                  | Verhalten                         |
| ----------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 1 Kopfleiste            | Wo bin ich?             | Logo · Pfad `Szenarien › Variante › Szenario ▾` · rechts Projekt und Abmelden                                                           | bleibt stehen                     |
| 2 Szenariokopf          | Woran arbeite ich?      | Ansichten `Diagramm · Tabelle · Abhängigkeiten` · Status (gespeichert, gesperrt) · Rückgängig/Wiederholen · Vergleich · Export · Menü ⋯ | bleibt stehen, auf allen 3 Seiten |
| 3 Ergebnis              | Wie steht die Linie da? | Kennzahlen; Takt und Zuschlag darin änderbar; eine Statuszeile für Unvollständiges und Hinweise                                         | auf allen 3 Seiten gleich         |
| 4 Ansichtsleiste        | Was sehe ich hier?      | nur Schalter dieser Ansicht (Diagramm: Stationen/Mitarbeiter, Suche, Filter, Darstellung ▾, Anpassen, Vollbild)                         | je Ansicht verschieden            |
| 5 Arbeitsfläche + Panel | –                       | Diagramm/Tabelle/Brett; rechts **ein** Panel für Details, Hinweise oder Verteilung vorschlagen, ohne Weichzeichner                      | Panel überlagert, Esc schließt    |

**Diagrammseite, Laptop (Skizze):**

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ NEONEX | Line Balancing   Szenarien › Linie realistisch › Linie realistisch – Kopie ▾  │ 1
│ [Diagramm] Tabelle Abhängigkeiten   ✓ gespeichert ↶ ↷   ⇄ Vergleichen mit… ▾  Export ▾ ⋯ │ 2
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ Takt 70,00 min ✎  Zuschlag 10 % ✎  Mitarbeiter 60  Auslastung 68,29 %  Inhalt 2.600,50 min │ 3
│ ⚠ 1 Arbeitsgang ohne Mitarbeiter · 1 Hinweis ▸                        [Verteilung vorschlagen] │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ Stationen|Mitarbeiter   🔍 Suche  Station ▾ Mitarbeiter ▾ Kategorie ▾   Darstellung ▾  ⤢  ⛶ │ 4
├─────────────────────────────────────────────────────────────────────────────────────────┤
│                              Yamazumi (beginnt bei ≈ 260 px)                             │ 5
```

**Vergleich:** keine eigene Seite, sondern ein Zustand des Szenariokopfs:

```
│ [Diagramm] Tabelle Abhängigkeiten   ✓ gespeichert ↶ ↷   ⇄ Vergleich mit „Linie realistisch“ ▾ ✕  Export ▾ │
│ links: Linie realistisch · nur lesen                rechts: Linie realistisch – Kopie · wird bearbeitet │
```

Das offene Szenario ist immer rechts und immer das bearbeitete. Die Referenz links ist schreibgeschützt (F118). Mit ✕ endet der Vergleich, und zwar an derselben Stelle, an der er begonnen hat. Die Auswahl „Vergleichen mit“ bietet zusätzlich „Kopie anlegen und vergleichen“ an. Damit entfällt der Sonderfall „Ist und Ziel sind dasselbe Szenario“.

**Was dafür wegfällt:** die Doppel-Reiter Ist/Ziel mit je einer Auswahlliste, der Vergleich in der Kopfleiste, Takt und Zuschlag in der Werkzeugleiste, die Meldungsleiste „Ergebnis unvollständig“, die Hinweisliste über dem Diagramm und „Duplizieren“ als eigener Knopf (wandert ins Menü ⋯ und in „Vergleichen mit“).

**Stufen:**

| Stufe | Inhalt                                                                                                                                                                                                                                     | Spezifikation                 | Aufwand  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- | -------- |
| 1     | Ebenen 1–5 einführen. Vergleich als Schalter im Szenariokopf (U18), Reiter Ist/Ziel ganz klickbar (U19), Takt/Zuschlag in die Kennzahlen, Menü „Darstellung“ (U20), Aktionen ordnen (U21), Meldungen bündeln (U22), gemeinsamer Kopf (U23) | ändert nur E55                | 1–2 Tage |
| 2     | „Ein offenes Szenario + Vergleichen mit …“ statt Reiter Ist/Ziel (U19)                                                                                                                                                                     | ändert F103, F110, F114, F115 | 1–2 Tage |
| 3     | Abhängigkeiten (U24), Szenarienliste (U25), Kleinigkeiten U14–U17                                                                                                                                                                          | keine                         | 1 Tag    |

## Fragen an den Nutzer

1. **Stufe 2 (Entscheidung, neue E-Nummer):** Sollen die Reiter Ist/Ziel (F103, F110, F114) durch „ein offenes Szenario + Vergleichen mit …“ ersetzt werden? Bis zur Entscheidung bleibt es bei Stufe 1 mit Reitern.
2. **Ausgangsszenario schützen:** Soll ein importiertes Szenario vor versehentlichem Bearbeiten geschützt werden? Zum Beispiel: Wer es bearbeiten will, wird gefragt, ob eine Kopie angelegt werden soll. Das ist eine neue fachliche Anforderung und wird deshalb nicht von selbst umgesetzt.
3. **Ansichten ganz oben:** Der Vorschlag lässt Diagramm, Tabelle und Abhängigkeiten in der stehenbleibenden Leiste oben. Sie stehen aber in einer eigenen Zeile direkt unter dem Pfad mit dem Szenarionamen, damit klar ist, worauf sie sich beziehen. Passt das zum Wunsch „ganz oben in der Leiste“?

## Hinweise ohne Handlungsbedarf

**Gut gelöst:**

- Diagramm auf dem Workshop-Bildschirm gut lesbar (`linie-stationen-2560x1440.png`).
- Detailpanel vollständig und übersichtlich.
- Rückfragen im NEONEX-Design.
- Verteilungsvorschlag listet die Änderungen konkret auf.
- Bearbeiten im Abhängigkeiten-Brett mit klarer Frage („Was muss fertig sein, bevor …“).
- Ladezeiten unter 2 s, keine Konsolenfehler.

**Gestaltung insgesamt im Rahmen:** nur Inter und Albert Sans, 3–8 Schriftgrößen je Seite, kein Knopf mit gleicher Beschriftung in verschiedenen Stilen.

**Feste Farbwerte** `#003c73` und `#ffffff` in `src/features/yamazumi/yamazumi-chart.tsx:1110–1125` statt Farbvariablen (UI-3.1). Optisch richtig, bei einer Änderung der Markenfarbe aber nicht mitgezogen.

**Nicht geprüft:** Sperre und Rollen (nur mit Cloud-Anmeldung), Login nur angesehen, echte Beamer-Abnahme.

## Status früherer Befunde (Bericht 2026-11-10)

| Befund                              | Status                                                                                                                                              |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| U1–U3 Beschriftungen im Diagramm    | weiterhin behoben (`linie-stationen-2560x1440.png`, `linie-mitarbeiter-1366x768.png`)                                                               |
| U4 Vergleich auf dem Laptop         | wie am 10.11.: Diagramme ab 440 px                                                                                                                  |
| U5–U13                              | Stichproben unauffällig (Rückfrage, Warnecke, ungültiger Takt, Tabelle bei 1366 px, Vorschlag mit Änderungsliste)                                   |
| U12 Navigation                      | durch E55 verändert, siehe U18                                                                                                                      |
| U14 Texte                           | teilweise: „1 Arbeitsgang“ in der Statuszeile behoben (E56); **offen** „0.5“ im Import, „Close“, „1 Fehler verhindern den Import“                   |
| U15 Vollbild-Leiste verdeckt Knöpfe | **behoben (02.12.2026, E56)**: Vollbild-Schalter stehen im Szenariokopf                                                                             |
| U16 kleine Klickflächen             | **offen** (Regler-Griffe 10 × 10 px, „+“ 16 × 16 px; neu: Reiter Ist/Ziel, siehe U19)                                                               |
| U17 Kleinigkeiten                   | **offen**: Tooltip bleibt neben dem Detailpanel stehen (`linie-details-1366x768.png`), Weichzeichner hinter Panels (`linie-vorschlag-1366x768.png`) |

## Behebung Stufe 1 (02.12.2026)

Freigegeben vom Nutzer („Dann starte mit Stufe 1“), umgesetzt als E56 / F146. Nachher-Bilder im selben Ordner (automatischer Lauf 02.12.2026, 09:20). Prüfungen grün:

- Typprüfung und ESLint;
- 245 Unit-Tests;
- 20 Browsertests (1 Worker);
- automatischer Lauf ohne Konsolenfehler und ohne fehlgeschlagenen Ablaufschritt.

| Messung (Laptop 1366 × 768)             | vorher               | nachher                      |
| --------------------------------------- | -------------------- | ---------------------------- |
| Diagramm beginnt, Stationen             | 376 px               | 354 px                       |
| Diagramm beginnt, Mitarbeiter           | 416 px               | 354 px                       |
| Diagramm beginnt, Vergleich             | 440 px               | 431 px                       |
| Diagramm beginnt, Vollbild              | 311 px               | 293 px                       |
| Tabelle beginnt                         | 367 px               | 410 px                       |
| Zeilen der Ansichtsleiste (Mitarbeiter) | 3                    | 1 (Darstellung zugeklappt)   |
| Reiter Ist / Ziel anklickbar            | 17 × 20 / 25 × 20 px | ganzer Kasten                |
| gefüllte Knöpfe auf der Diagrammseite   | 0                    | 1 („Verteilung vorschlagen“) |

Die Tabelle beginnt tiefer, weil Szenariokopf und Statuszeile jetzt auch dort stehen. Die Tabelle ist nicht die Kernansicht (UI-2.2 gilt für das Diagramm), ihr Kopf bleibt beim Scrollen sichtbar.
