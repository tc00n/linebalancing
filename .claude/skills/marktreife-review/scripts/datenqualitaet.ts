// Datenqualität einer Importdatei für die Marktreife-Prüfung (Frage 5, Befund N1).
// Aufruf aus dem Repository:
//   npx tsx .claude/skills/marktreife-review/scripts/datenqualitaet.ts "<Datei>.xlsx" [--takt 70] [--zuschlag 0]
// Liest die Datei wie der Import der App (Blatt „Arbeitsgänge“) und gibt NUR Zählwerte aus –
// keine Beschreibungen, IDs oder Stationsnamen, weil Kundendateien vertraulich sind.
// Ändert nichts und schreibt nichts.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { evaluateScenario } from "@/domain/calc/evaluate";
import { buildScenario } from "@/domain/import/buildScenario";
import { COLUMN_HEADER } from "@/domain/import/template";
import { validateRows, type ParsedRow } from "@/domain/import/validateRows";
import { readWorkbook } from "@/features/import/workbook";

const USAGE =
  'Aufruf: npx tsx .claude/skills/marktreife-review/scripts/datenqualitaet.ts "<Datei>.xlsx" [--takt <min>] [--zuschlag <%>]';

function option(name: string): number | undefined {
  const i = process.argv.indexOf(name);
  if (i < 0) return undefined;
  const value = Number(String(process.argv[i + 1]).replace(",", "."));
  if (!Number.isFinite(value)) {
    console.error(`${name} braucht eine Zahl.`);
    process.exit(2);
  }
  return value;
}

const pct = (part: number, whole: number) =>
  whole === 0
    ? "–"
    : `${((part / whole) * 100).toLocaleString("de-DE", { maximumFractionDigits: 0 })} %`;
const num = (value: number) =>
  value.toLocaleString("de-DE", { maximumFractionDigits: 2 });
const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

async function main() {
  const file = process.argv
    .slice(2)
    .find((a) => !a.startsWith("--") && !/^[\d.,]+$/.test(a));
  if (!file) {
    console.error(USAGE);
    process.exit(2);
  }
  const takt = option("--takt");
  const allowance = option("--zuschlag") ?? 0;

  const buffer = readFileSync(file);
  const read = await readWorkbook(
    buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    ) as ArrayBuffer,
  );
  if (!read.ok) {
    console.log(`Datei nicht lesbar: ${read.message}`);
    process.exit(1);
  }
  const result = validateRows(read.rows);
  const rows = result.rows;
  const manual = rows.filter((r) => !r.process);
  const process_ = rows.filter((r) => r.process);
  const ids = new Set(rows.map((r) => r.id));
  const stationOf = new Map(rows.map((r) => [r.id, r.station]));

  const out: string[] = [];
  const line = (label: string, value: string, note = "") =>
    out.push(`| ${label} | ${value} | ${note} |`);

  // Nur der Dateiname, keine Inhalte; in den Bericht gehören ausschließlich die Zählwerte.
  out.push(`# Datenqualität: ${basename(file)}`);
  out.push("");
  out.push("| Merkmal | Wert | Bedeutung für die Aussagekraft |");
  out.push("| --- | --- | --- |");

  // Import
  const errors = result.messages.filter((m) => m.severity === "error");
  const warnings = result.messages.filter((m) => m.severity === "warning");
  const byColumn = (list: typeof errors) => {
    const counts = new Map<string, number>();
    for (const m of list) {
      const label =
        m.column === "qualification"
          ? "Qualifikation"
          : (COLUMN_HEADER[m.column] ?? m.column);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return [...counts].map(([k, v]) => `Spalte „${k}“: ${v}`).join(", ");
  };
  line("Zeilen", String(read.rows.length));
  line(
    "Importfehler",
    String(errors.length),
    errors.length ? `blockieren den Import; ${byColumn(errors)}` : "",
  );
  line(
    "Importwarnungen",
    String(warnings.length),
    warnings.length ? byColumn(warnings) : "",
  );

  // Struktur
  const stations = new Set(rows.map((r) => r.station));
  line("Stationen", String(stations.size));
  line(
    "Handzeiten / Prozesszeiten",
    `${manual.length} / ${process_.length}`,
    process_.length
      ? ""
      : "keine Prozesszeiten gekennzeichnet (Ablüften o. Ä. prüfen, F135)",
  );

  // Mitarbeiter
  const assigned = manual.filter((r) => r.employee);
  line(
    "Handzeiten mit Mitarbeiter",
    `${assigned.length} (${pct(assigned.length, manual.length)})`,
    assigned.length < manual.length
      ? "nicht zugeordnete zählen nicht in Kennzahlen (F109)"
      : "",
  );
  const persons = new Set(assigned.map((r) => r.employee!));
  const stationsOfPerson = new Map<string, Set<string>>();
  for (const r of assigned)
    stationsOfPerson.set(
      r.employee!,
      (stationsOfPerson.get(r.employee!) ?? new Set()).add(r.station),
    );
  const springer = [...stationsOfPerson.values()].filter(
    (s) => s.size > 1,
  ).length;
  line(
    "Personen",
    String(persons.size),
    springer ? `${springer} an mehreren Stationen (E40)` : "",
  );
  const perStation = new Map<string, { steps: number; persons: Set<string> }>();
  for (const r of manual) {
    const entry = perStation.get(r.station) ?? {
      steps: 0,
      persons: new Set<string>(),
    };
    entry.steps++;
    if (r.employee) entry.persons.add(r.employee);
    perStation.set(r.station, entry);
  }
  const single = [...perStation.values()].filter(
    (s) => s.steps > 1 && s.persons.size === 1,
  ).length;
  line(
    "Stationen mit nur einem Mitarbeiter (bei mehreren Arbeitsgängen)",
    `${single} von ${perStation.size}`,
    single === 0
      ? ""
      : single === perStation.size
        ? "alle Stationen: typisch für ∑t-Konvertierung (E24), Stationshöhe = Summe, Parallelität nicht abgebildet"
        : "prüfen, ob dort wirklich nur eine Person arbeitet",
  );
  // Gleicher Arbeitsinhalt in Ist und Ziel spricht für reine Umverteilung, abweichender für Verbesserungen (L6).

  // Vorgänger
  const withPred = rows.filter((r) => r.predecessorIds.length > 0);
  const sameStation = withPred.filter((r) =>
    r.predecessorIds.some((p) => ids.has(p) && stationOf.get(p) === r.station),
  );
  const crossStation = withPred.filter((r) =>
    r.predecessorIds.some((p) => ids.has(p) && stationOf.get(p) !== r.station),
  );
  line(
    "Arbeitsgänge mit Vorgängern",
    `${withPred.length} (${pct(withPred.length, rows.length)})`,
    withPred.length / Math.max(rows.length, 1) < 0.5
      ? "unter 50 %: Wartezeiten, Regelprüfung und Verteilungsvorschlag kaum belastbar (L3, N1)"
      : "",
  );
  line(
    "… davon an derselben Station / stationsübergreifend",
    `${sameStation.length} / ${crossStation.length}`,
    "nur Vorgänger derselben Station erzeugen Wartezeit (E1a)",
  );

  // Gruppen, Qualifikation
  const grouped = rows.filter((r) => r.groupId);
  line(
    "Zeilen in gemeinsamen Arbeitsgängen",
    `${grouped.length} in ${new Set(grouped.map((r) => r.groupId)).size} Gruppen`,
    grouped.length
      ? ""
      : "Mehrpersonen-Tätigkeiten (z. B. -U1/-U2) nicht als Gruppe gekennzeichnet? (F140)",
  );
  const withMatrix = manual.filter((r) => r.qualification);
  const emptyCells = withMatrix.reduce(
    (s, r) =>
      s + Object.values(r.qualification!).filter((v) => v === null).length,
    0,
  );
  const free = manual.filter((r) => r.withoutQualification).length;
  line(
    "Qualifikationsmatrix",
    withMatrix.length
      ? `${withMatrix.length} Handzeiten (${pct(withMatrix.length, manual.length)})`
      : "keine",
    withMatrix.length
      ? `${emptyCells} leere Zellen (gelten als 0), ${free} „ohne Qualifizierung möglich“`
      : "jeder darf alles (F143)",
  );

  // Zeiten
  const times = manual
    .map((r) => r.timeMin)
    .filter((t): t is number => t !== null);
  const total = times.reduce((s, t) => s + t, 0);
  line(
    "Arbeitsinhalt Handzeiten",
    `${num(total)} min`,
    `Median ${num(median(times))} min, kleinste ${num(Math.min(...times))}, größte ${num(Math.max(...times))}`,
  );
  if (takt) {
    const longer = times.filter((t) => t > takt).length;
    line(
      `Theoretische Mindestbesetzung bei ${num(takt)} min`,
      num(Math.ceil((total * (1 + allowance / 100)) / takt)),
      `${longer} einzelne Arbeitsgänge länger als der Takt`,
    );
  }

  // Berechnung wie in der App
  if (takt && !result.hasErrors) {
    const scenario = evaluateScenario(
      buildScenario(rows as ParsedRow[], {
        taktMin: takt,
        allowancePct: allowance,
      }),
    );
    const over = scenario.stations.filter((s) => s.overTakt).length;
    const maxUtil = Math.max(
      ...scenario.stations.map((s) => s.stationUtilization),
    );
    const violations = scenario.issues.filter(
      (i) => i.severity === "violation",
    ).length;
    line(
      "Stationen über Takt (Berechnung der App)",
      `${over} von ${scenario.stations.length}`,
      `höchste Stationsbelegung ${pct(maxUtil, 1)}`,
    );
    line(
      "Personalauslastung (F108)",
      scenario.kpis.personnelUtilization === null
        ? "–"
        : pct(scenario.kpis.personnelUtilization, 1),
      scenario.kpis.incomplete
        ? "unvollständig: nicht zugeordnete Arbeitsgänge fehlen"
        : "",
    );
    line(
      "Restriktionsverletzungen / Hinweise",
      `${violations} / ${scenario.issues.length - violations}`,
    );
  } else if (takt) {
    line("Berechnung", "übersprungen", "Datei hat Importfehler");
  }

  console.log(out.join("\n"));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
