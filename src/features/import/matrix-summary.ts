import { cellText, type CellValue } from "@/domain/import/cells";
import {
  byNumber,
  formatNumbers,
  parseLevel,
  QUALIFIED_FROM,
} from "@/domain/model/qualification";

/**
 * Kurzfassung der Qualifikationsmatrix einer Importzeile (E53), z. B.
 * „qualifiziert: 1, 4 · leer: 3“. Leer, wenn die Zeile keine Stufen hat.
 */
export function matrixSummary(
  levels: Readonly<Record<string, CellValue>>,
): string {
  const qualified: string[] = [];
  const empty: string[] = [];
  const invalid: string[] = [];
  const labels = Object.keys(levels).sort(byNumber);
  for (const label of labels) {
    const parsed = parseLevel(levels[label]);
    if (!parsed.ok) invalid.push(label);
    else if (parsed.level === null) empty.push(label);
    else if (parsed.level >= QUALIFIED_FROM) qualified.push(label);
  }
  if (empty.length === labels.length) return "";
  return [
    `qualifiziert: ${formatNumbers(qualified) || "niemand"}`,
    empty.length ? `leer: ${formatNumbers(empty)}` : "",
    invalid.length
      ? `ungültig: ${invalid.map((l) => `${formatNumbers([l])} („${cellText(levels[l])}“)`).join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
