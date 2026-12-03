<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Projektregeln

- Verbindlich ist `docs/spezifikation/`. Plan: `docs/ENTWICKLUNGSPLAN.md`. Offene Punkte: `docs/OFFENE_ENTSCHEIDUNGEN.md`.
- Keine fachlichen Anforderungen erfinden. Offene Entscheidungen (E-Nummern in `docs/OFFENE_ENTSCHEIDUNGEN.md`) nicht eigenmächtig umsetzen, sondern nachfragen.
- Importierte Arbeitszeiten sind unveränderlich (F17). Durchsetzung in der Datenbank, nicht nur im UI.
- Rechenlogik lebt rein in `src/domain/` (kein React, kein Supabase) und wird testgetrieben entwickelt.
- Berechnungen ohne Zwischenrundung; erst die Ausgabe auf zwei Nachkommastellen runden (P2).
- Autorisierung immer serverseitig über RLS und geprüfte Datenbankfunktionen. Der Supabase-Secret-/Service-Role-Key kommt nie in diese App.
- UI-Sprache Deutsch, Zahlen im deutschen Format.

## Zusammenarbeit und Dokumentation

- Codex und Claude arbeiten am selben Projekt; vorhandene Aenderungen des jeweils anderen erhalten. Vor Beginn Git-Status und dokumentierten Stand pruefen.
- Aenderungen, Pruefergebnisse, offene Punkte und naechste Schritte im Repository dokumentieren, damit beide Assistenten anschliessen koennen. Zugangsdaten nie dokumentieren oder ausgeben.
- Fuer Cloud-Einrichtung und Verbindungspruefungen ist `docs/CLOUD_SETUP.md` die gemeinsame Uebergabe. `CLAUDE.md` bindet diese Regeln ueber `@AGENTS.md` ein.
- Gesamtprüfung des Projekts: `.claude/skills/fullstack-review/` (Ablauf in `SKILL.md`, Prüfpunkte in `references/checkliste.md`, automatische Prüfungen mit `node .claude/skills/fullstack-review/scripts/run-checks.mjs`). Berichte liegen unter `docs/reviews/`.
- Prüfung der Oberfläche im Browser: `.claude/skills/ui-review/` (Ablauf in `SKILL.md`, Prüfpunkte in `references/checkliste.md`, Bildschirmfotos und Messungen mit `npx playwright test --config .claude/skills/ui-review/scripts/ui-review.config.ts`, Ergebnis unter `%TEMP%\linebalancing-ui-review\`). Berichte als `docs/reviews/JJJJ-MM-TT-oberflaeche.md`.
- Bewertung von Marktreife und fachlicher Reichweite (Übergabe, Verkauf, Vergleich mit etablierten Line-Balancing-Werkzeugen, Grenzen des Rechenmodells, Praxisnutzen): `.claude/skills/marktreife-review/`. Ablauf in `SKILL.md`, Prüfpunkte in `references/checkliste.md`, Maßstab in `references/massstab-line-balancing.md`, automatische Hinweise mit `node .claude/skills/marktreife-review/scripts/run-checks.mjs`, Datenqualität einer Importdatei mit `npx tsx .claude/skills/marktreife-review/scripts/datenqualitaet.ts "<Datei>.xlsx" --takt 70`. Berichte als `docs/reviews/JJJJ-MM-TT-marktreife.md`.
- Gestaltung von Oberflächen: `.claude/skills/frontend-design/SKILL.md` (offizieller Anthropic-Skill mit Projekthinweis; NEONEX Corporate Design hat Vorrang).
