import { findCycles } from "../checks/cycles";
import { findGroupProblems, normalizeGroupId } from "../model/groups";
import {
  byNumber,
  formatNumbers,
  isQualified,
  LEVEL_LABEL,
  parseLevel,
  type Qualification,
} from "../model/qualification";
import type { QualificationLevel } from "../model/types";
import { compareStationLabels } from "../model/stationOrder";
import {
  cellText,
  isBlank,
  normalizeEmployee,
  parseGermanNumber,
  parseTime,
  parseTimeKind,
  parseYesNo,
  splitPredecessors,
  type CellValue,
} from "./cells";
import { COLUMNS, COLUMN_HEADER, type ColumnKey } from "./template";

export interface RawRow {
  /** Zeilennummer in Excel (1 = Kopfzeile). */
  readonly rowNumber: number;
  readonly values: Readonly<Record<ColumnKey, CellValue>>;
  /** Qualifikationsmatrix (E53): Zelle je Spalte „Mitarbeiter N“; fehlt ohne Matrix. */
  readonly levels?: Readonly<Record<string, CellValue>>;
}

/** Spalte einer Meldung; „qualification“ steht für die Matrixspalten (E53). */
export type MessageColumn = ColumnKey | "qualification";

export interface ImportMessage {
  readonly severity: "error" | "warning";
  readonly rowNumber: number;
  readonly column: MessageColumn;
  readonly message: string;
}

export interface ParsedRow {
  readonly rowNumber: number;
  readonly id: string;
  readonly station: string;
  readonly description: string;
  /** Gerundet auf zwei Nachkommastellen (E21); null bei Fehler. */
  readonly timeMin: number | null;
  /** Normiert „Mitarbeiter N“; null = nicht zugeordnet. */
  readonly employee: string | null;
  readonly sequence: number | null;
  readonly predecessorIds: readonly string[];
  /** Prozesszeit ohne Mitarbeiter (E44). */
  readonly process: boolean;
  readonly holdsStation: boolean;
  /** Gemeinsamer Arbeitsgang (E42); fehlt = keine Gruppe. */
  readonly groupId?: string;
  /** Qualifikationsmatrix (E53); fehlt = jeder. Bei Prozesszeiten nicht übernommen. */
  readonly qualification?: Qualification;
  /** „Ohne Qualifizierung möglich“ (E53). */
  readonly withoutQualification: boolean;
}

export interface ValidationResult {
  readonly rows: readonly ParsedRow[];
  readonly messages: readonly ImportMessage[];
  readonly hasErrors: boolean;
}

/** Prüft alle Zeilen des Blatts „Arbeitsgänge“ (F31, F69, F78–F87, E21). */
export function validateRows(rawRows: readonly RawRow[]): ValidationResult {
  const messages: ImportMessage[] = [];
  const error = (rowNumber: number, column: MessageColumn, message: string) =>
    messages.push({ severity: "error", rowNumber, column, message });
  const warning = (rowNumber: number, column: MessageColumn, message: string) =>
    messages.push({ severity: "warning", rowNumber, column, message });

  const rows = rawRows
    .filter(
      (raw) =>
        !COLUMNS.every((c) => isBlank(raw.values[c.key])) ||
        Object.values(raw.levels ?? {}).some((v) => !isBlank(v)),
    )
    .map((raw): ParsedRow => {
      const { rowNumber, values } = raw;
      const required = (key: ColumnKey) => {
        if (isBlank(values[key])) {
          error(rowNumber, key, `${COLUMN_HEADER[key]} fehlt.`);
        }
        return cellText(values[key]);
      };

      const id = required("id");
      const station = required("station");
      const description = required("description");

      const time = parseTime(values.time);
      if (!time.ok) {
        error(rowNumber, "time", TIME_ERRORS[time.reason]);
      } else if (time.rounded) {
        warning(
          rowNumber,
          "time",
          `Zeit ${formatPlain(time.original)} hat mehr als zwei Nachkommastellen und wird auf ${formatPlain(time.value)} gerundet.`,
        );
      }

      const timeKind = parseTimeKind(values.timeKind);
      if (timeKind === null) {
        error(
          rowNumber,
          "timeKind",
          `Zeitart „${cellText(values.timeKind)}“ ist unbekannt. Erwartet: „Hand“ oder „Prozess“.`,
        );
      }
      const process = timeKind === "process";
      const holdsStation = parseYesNo(values.holdsStation);
      if (holdsStation === null) {
        error(
          rowNumber,
          "holdsStation",
          `„${cellText(values.holdsStation)}“ ist ungültig. Erwartet: „ja“ oder „nein“.`,
        );
      } else if (holdsStation && timeKind === "manual") {
        error(
          rowNumber,
          "holdsStation",
          "Nur Prozesszeiten können die Station halten. Zeitart auf „Prozess“ setzen oder „nein“ eintragen.",
        );
      }

      let employee: string | null = null;
      if (process) {
        if (!isBlank(values.employee)) {
          error(
            rowNumber,
            "employee",
            "Eine Prozesszeit bindet keinen Mitarbeiter. Mitarbeiter leeren oder Zeitart auf „Hand“ setzen.",
          );
        }
      } else if (isBlank(values.employee)) {
        warning(rowNumber, "employee", "Kein Mitarbeiter zugeordnet.");
      } else {
        employee = normalizeEmployee(values.employee);
        if (!employee) {
          error(
            rowNumber,
            "employee",
            `„${cellText(values.employee)}“ ist keine gültige Mitarbeiterbezeichnung. Erwartet: „Mitarbeiter 1“, „Mitarbeiter 2“ …`,
          );
        }
      }

      const sequence = parseGermanNumber(values.sequence);
      const negative = sequence.ok && sequence.value < 0;
      if (!sequence.ok) {
        error(
          rowNumber,
          "sequence",
          sequence.reason === "missing"
            ? "Reihenfolge fehlt."
            : `Reihenfolge „${cellText(values.sequence)}“ ist keine Zahl.`,
        );
      } else if (negative) {
        error(rowNumber, "sequence", "Reihenfolge darf nicht negativ sein.");
      }

      const groupId = normalizeGroupId(cellText(values.group));
      // „x“ wie in der Qualifikationsmatrix des Teamsprechers (E53).
      const without = parseYesNo(values.withoutQualification, { cross: true });
      if (without === null) {
        error(
          rowNumber,
          "withoutQualification",
          `„${cellText(values.withoutQualification)}“ ist ungültig. Erwartet: „ja“, „x“ oder „nein“.`,
        );
      }
      const withoutQualification = without === true;
      const qualification = process
        ? undefined
        : readMatrix(raw, withoutQualification, error, warning);
      if (
        employee &&
        qualification &&
        !isQualified(
          {
            qualification,
            withoutQualification: withoutQualification || undefined,
          },
          employee,
        )
      ) {
        const level = qualification[employee];
        warning(
          rowNumber,
          "qualification",
          level === null || level === undefined
            ? `${employee} hat keine Stufe und ist damit nicht qualifiziert.`
            : `${employee} hat Stufe ${level} (${LEVEL_LABEL[level]}) und ist damit nicht qualifiziert.`,
        );
      }

      return {
        rowNumber,
        id,
        station,
        description,
        timeMin: time.ok ? time.value : null,
        employee,
        sequence: sequence.ok && !negative ? sequence.value : null,
        predecessorIds: splitPredecessors(values.predecessors),
        process,
        holdsStation: process && holdsStation === true,
        ...(groupId === undefined ? {} : { groupId }),
        ...(qualification ? { qualification } : {}),
        withoutQualification,
      };
    });

  checkIds(rows, error);
  checkPredecessors(rows, error);
  checkSharedEmployees(rows, warning);
  checkGroups(rows, messages, error, warning);
  checkMatrixColumns(rawRows, rows, warning);

  return {
    rows,
    messages: messages.sort(
      (a, b) =>
        a.rowNumber - b.rowNumber ||
        COLUMN_ORDER[a.column] - COLUMN_ORDER[b.column],
    ),
    hasErrors: messages.some((m) => m.severity === "error"),
  };
}

const TIME_ERRORS = {
  missing: "Zeit fehlt.",
  format:
    "Zeit ist keine gültige Zahl. Erwartet: Minuten mit Dezimalkomma, z. B. 1,25.",
  not_positive: "Zeit muss größer als 0 sein.",
} as const;

const COLUMN_ORDER = Object.fromEntries([
  ...COLUMNS.map((c, i) => [c.key, i]),
  ["qualification", COLUMNS.length],
]) as Record<MessageColumn, number>;

function formatPlain(value: number): string {
  return String(value).replace(".", ",");
}

type Report = (
  rowNumber: number,
  column: MessageColumn,
  message: string,
) => void;

/**
 * Qualifikationsmatrix einer Zeile (E53). Ungültige Stufen sind Fehler, leere
 * Zellen ein Hinweis (gewertet als 0), außer „Ohne Qualifizierung möglich“.
 */
function readMatrix(
  raw: RawRow,
  withoutQualification: boolean,
  error: Report,
  warning: Report,
): Qualification | undefined {
  const labels = Object.keys(raw.levels ?? {}).sort(byNumber);
  if (labels.length === 0) return undefined;
  const qualification: Record<string, QualificationLevel | null> = {};
  const invalid = new Map<string, string[]>();
  const empty: string[] = [];
  for (const label of labels) {
    const cell = raw.levels![label];
    const parsed = parseLevel(cell);
    if (!parsed.ok) {
      const text = cellText(cell);
      invalid.set(text, [...(invalid.get(text) ?? []), label]);
      continue;
    }
    qualification[label] = parsed.level;
    if (parsed.level === null) empty.push(label);
  }
  if (invalid.size) {
    const parts = [...invalid].map(
      ([text, ls]) => `„${text}“ bei Mitarbeiter ${formatNumbers(ls)}`,
    );
    error(
      raw.rowNumber,
      "qualification",
      `Ungültige Qualifikationsstufe: ${parts.join("; ")}. Erwartet: 0, 1, 2 oder 3.`,
    );
    return undefined;
  }
  if (empty.length && !withoutQualification) {
    warning(
      raw.rowNumber,
      "qualification",
      `Keine Stufe für Mitarbeiter ${formatNumbers(empty)}, gewertet als 0 (nicht qualifiziert).`,
    );
  }
  return qualification;
}

/**
 * Mitarbeiter ohne Spalte in der Matrix gelten überall als Stufe 0 (E53);
 * ein Hinweis je Mitarbeiter an seiner ersten Zeile.
 */
function checkMatrixColumns(
  rawRows: readonly RawRow[],
  rows: readonly ParsedRow[],
  warning: Report,
) {
  const columns = new Set(rawRows.flatMap((r) => Object.keys(r.levels ?? {})));
  if (columns.size === 0) return;
  const reported = new Set<string>();
  for (const row of rows) {
    if (!row.employee || row.process || columns.has(row.employee)) continue;
    if (reported.has(row.employee)) continue;
    reported.add(row.employee);
    warning(
      row.rowNumber,
      "qualification",
      `${row.employee} hat keine Spalte in der Qualifikationsmatrix und gilt überall als nicht qualifiziert (Stufe 0).`,
    );
  }
}

/** Arbeitsgang-IDs eindeutig (F69). */
function checkIds(rows: readonly ParsedRow[], error: Report) {
  const byId = new Map<string, ParsedRow[]>();
  for (const row of rows) {
    if (row.id) byId.set(row.id, [...(byId.get(row.id) ?? []), row]);
  }
  for (const [id, group] of byId) {
    if (group.length < 2) continue;
    const lines = group.map((r) => r.rowNumber).join(", ");
    for (const row of group) {
      error(
        row.rowNumber,
        "id",
        `Arbeitsgang-ID „${id}“ kommt mehrfach vor (Zeilen ${lines}).`,
      );
    }
  }
}

/**
 * Dieselbe Bezeichnung an mehreren Stationen ist dieselbe Person (E40). Das ist
 * erlaubt, bei Dateien mit Nummerierung je Station aber meist ein Versehen;
 * deshalb ein Hinweis je Mitarbeiter an seiner ersten Zeile.
 */
function checkSharedEmployees(rows: readonly ParsedRow[], warning: Report) {
  const byEmployee = new Map<
    string,
    { first: number; stations: Set<string> }
  >();
  for (const row of rows) {
    if (!row.employee || !row.station) continue;
    const entry = byEmployee.get(row.employee) ?? {
      first: row.rowNumber,
      stations: new Set<string>(),
    };
    entry.stations.add(row.station);
    byEmployee.set(row.employee, entry);
  }
  for (const [employee, { first, stations }] of byEmployee) {
    if (stations.size < 2) continue;
    const labels = [...stations].sort(compareStationLabels).join(", ");
    warning(
      first,
      "employee",
      `„${employee}“ hat Arbeitsgänge an ${stations.size} Stationen (${labels}) und wird als eine Person nacheinander eingeplant. Ist das nicht gewollt, je Person eine eigene Nummer vergeben.`,
    );
  }
}

/** Unbekannte, doppelte, selbstbezogene und zyklische Vorgänger (F79, F87). */
function checkPredecessors(rows: readonly ParsedRow[], error: Report) {
  const ids = new Set(rows.map((r) => r.id).filter(Boolean));

  for (const row of rows) {
    const seen = new Set<string>();
    for (const predecessor of row.predecessorIds) {
      if (seen.has(predecessor)) {
        error(
          row.rowNumber,
          "predecessors",
          `Vorgänger „${predecessor}“ ist doppelt angegeben.`,
        );
      } else if (predecessor === row.id) {
        error(
          row.rowNumber,
          "predecessors",
          "Ein Arbeitsgang kann nicht sein eigener Vorgänger sein.",
        );
      } else if (!ids.has(predecessor)) {
        error(
          row.rowNumber,
          "predecessors",
          `Vorgänger „${predecessor}“ existiert nicht.`,
        );
      }
      seen.add(predecessor);
    }
  }

  // Kreise nur über gültige, nicht selbstbezogene Verweise, damit jeder Fehler genau einmal gemeldet wird.
  const graph = rows
    .filter((r) => r.id)
    .map((r) => ({
      id: r.id,
      predecessorIds: r.predecessorIds.filter((p) => p !== r.id && ids.has(p)),
    }));
  const rowById = new Map(rows.map((r) => [r.id, r]));
  for (const cycle of findCycles(graph)) {
    for (const id of cycle) {
      error(
        rowById.get(id)!.rowNumber,
        "predecessors",
        `Vorgängerkreis zwischen ${cycle.join(", ")}.`,
      );
    }
  }
}

/**
 * Gemeinsame Arbeitsgänge (E42): Widersprüche als Fehler in der Spalte
 * „Gruppe“, solange IDs und Vorgänger sonst fehlerfrei sind; eine Gruppe mit
 * nur einer Zeile als Hinweis.
 */
function checkGroups(
  rows: readonly ParsedRow[],
  messages: readonly ImportMessage[],
  error: Report,
  warning: Report,
) {
  const rowById = new Map(rows.map((r) => [r.id, r]));
  const sizes = new Map<string, number>();
  for (const row of rows) {
    if (row.groupId === undefined) continue;
    sizes.set(row.groupId, (sizes.get(row.groupId) ?? 0) + 1);
  }
  for (const row of rows) {
    if (row.groupId !== undefined && sizes.get(row.groupId) === 1) {
      warning(
        row.rowNumber,
        "group",
        `Gruppe „${row.groupId}“ hat nur diese Zeile und wirkt deshalb nicht.`,
      );
    }
  }
  // Vorgängerfehler zuerst beheben; sonst wären die Gruppenmeldungen irreführend.
  if (
    messages.some(
      (m) =>
        m.severity === "error" &&
        (m.column === "id" || m.column === "predecessors"),
    )
  )
    return;
  const problems = findGroupProblems(
    rows.map((r) => ({
      id: r.id,
      groupId: r.groupId,
      station: r.station,
      person: r.employee,
      process: r.process,
      predecessorIds: r.predecessorIds,
    })),
  );
  for (const problem of problems) {
    for (const id of problem.stepIds) {
      error(rowById.get(id)!.rowNumber, "group", problem.message);
    }
  }
}
