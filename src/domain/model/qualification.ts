import type { QualificationLevel, Step } from "./types";

/**
 * Qualifikation je Arbeitsgang (E51) in Stufen (E53): je Mitarbeiter
 * („Mitarbeiter N“, anonymisiert, linienweit eindeutig nach E40) eine Stufe
 * 0–3. Eingeplant werden nur Stufe 2 und 3; Stufe 0 und 1 gelten als nicht
 * qualifiziert. Ohne Matrix oder mit „Ohne Qualifizierung möglich“ kann jeder
 * den Arbeitsgang ausführen.
 */

export const QUALIFIED_FROM: QualificationLevel = 2;
export const LEVELS: readonly QualificationLevel[] = [0, 1, 2, 3];
export const LEVEL_LABEL: Record<QualificationLevel, string> = {
  0: "keine Qualifizierung",
  1: "unter Anleitung",
  2: "selbstständig",
  3: "kann andere anlernen",
};

export type Qualification = NonNullable<Step["qualification"]>;
type QualificationStep = Pick<Step, "qualification" | "withoutQualification">;

const LABEL = /^Mitarbeiter [1-9]\d*$/;
const HEADER = /^mitarbeiter\s*0*(\d+)$/i;

export const numberOf = (label: string) => Number(/\d+$/.exec(label)![0]);
export const byNumber = (a: string, b: string) => numberOf(a) - numberOf(b);

/** Gültige Bezeichnung im Modell, z. B. „Mitarbeiter 8“. */
export function isEmployeeLabel(value: string): boolean {
  return LABEL.test(value);
}

/** Spaltenkopf der Matrix, z. B. „Mitarbeiter 8“; sonst null. */
export function employeeLabelFromHeader(header: string): string | null {
  const match = HEADER.exec(header.trim().replace(/\s+/g, " "));
  if (!match || Number(match[1]) < 1) return null;
  return `Mitarbeiter ${Number(match[1])}`;
}

/** Zelle der Matrix: 0–3, leer = null; sonst ungültig. */
export function parseLevel(
  value: string | number | null,
):
  | { readonly ok: true; readonly level: QualificationLevel | null }
  | { readonly ok: false } {
  if (value === null) return { ok: true, level: null };
  const text = String(value).trim();
  if (text === "") return { ok: true, level: null };
  return /^[0-3]$/.test(text)
    ? { ok: true, level: Number(text) as QualificationLevel }
    : { ok: false };
}

/** Gilt für den Arbeitsgang eine Einschränkung durch die Matrix? */
export function isRestricted(step: QualificationStep): boolean {
  return step.qualification !== undefined && !step.withoutQualification;
}

/** Stufe laut Matrix; leer und fehlend zählen als 0. undefined = keine Einschränkung. */
export function effectiveLevel(
  step: QualificationStep,
  employeeLabel: string,
): QualificationLevel | undefined {
  if (!isRestricted(step)) return undefined;
  return step.qualification![employeeLabel] ?? 0;
}

/** Kann der Mitarbeiter mit dieser Bezeichnung den Arbeitsgang ausführen? */
export function isQualified(
  step: QualificationStep,
  employeeLabel: string,
): boolean {
  const level = effectiveLevel(step, employeeLabel);
  return level === undefined || level >= QUALIFIED_FROM;
}

/** Qualifizierte Mitarbeiter (Stufe 2 und 3), nach Nummer sortiert. */
export function qualifiedLabels(step: QualificationStep): string[] {
  if (!isRestricted(step)) return [];
  return Object.entries(step.qualification!)
    .filter(([, level]) => level !== null && level >= QUALIFIED_FROM)
    .map(([label]) => label)
    .sort(byNumber);
}

/** Mitarbeiter mit leerer Zelle (E53: hervorheben, als 0 werten). */
export function missingLevels(step: QualificationStep): string[] {
  if (!isRestricted(step)) return [];
  return Object.entries(step.qualification!)
    .filter(([, level]) => level === null)
    .map(([label]) => label)
    .sort(byNumber);
}

/** Text zur Stufe eines Mitarbeiters, z. B. „Stufe 1 (unter Anleitung)“. */
export function describeLevel(
  step: QualificationStep,
  employeeLabel: string,
): string {
  const raw = step.qualification?.[employeeLabel];
  if (raw === null) return "keine Stufe eingetragen (gilt als 0)";
  if (raw === undefined)
    return "nicht in der Qualifikationsmatrix (gilt als 0)";
  return `Stufe ${raw} (${LEVEL_LABEL[raw]})`;
}

/** Nummern für die Anzeige, z. B. „1, 8, 12“. */
export function formatNumbers(labels: readonly string[]): string {
  return labels.map((l) => String(numberOf(l))).join(", ");
}

/** Nach Nummer sortierte Matrix; undefined, wenn leer. */
export function normalizeQualification(
  qualification: Readonly<Record<string, QualificationLevel | null>>,
): Qualification | undefined {
  const labels = Object.keys(qualification).sort(byNumber);
  if (labels.length === 0) return undefined;
  return Object.fromEntries(labels.map((l) => [l, qualification[l]]));
}

/** Gültige Matrix im Modell (Bezeichnungen, Stufen, Sortierung). */
export function isValidQualification(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return false;
  const entries = Object.entries(value);
  if (entries.length === 0) return false;
  if (
    !entries.every(
      ([label, level]) =>
        isEmployeeLabel(label) &&
        (level === null || LEVELS.includes(level as QualificationLevel)),
    )
  )
    return false;
  const labels = entries.map(([label]) => label);
  return labels.join("|") === [...labels].sort(byNumber).join("|");
}
