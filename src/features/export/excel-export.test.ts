// @vitest-environment node
import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { evaluateScenario } from "@/domain/calc/evaluate";
import { defaultCategories } from "@/domain/model/categories";
import { applyOperation } from "@/domain/ops/operations";
import { buildScenario } from "@/domain/import/buildScenario";
import { validateRows } from "@/domain/import/validateRows";
import { scenario } from "@/domain/testing/builders";
import { readWorkbook } from "@/features/import/workbook";
import { createScenarioView } from "@/features/workspace/scenario-view";
import { createExcelExport, EXTRA_COLUMNS } from "./excel-export";

// Rechenbeispiel E7 mit Zuordnung, wie sie nach einer Umverteilung aussieht.
function editedView() {
  const input = scenario([
    { id: "A", station: "S1", employee: "Mitarbeiter 1", time: 2 },
    { id: "B", station: "S1", employee: "Mitarbeiter 2", time: 3 },
    {
      id: "C",
      station: "S1",
      employee: "Mitarbeiter 1",
      time: 1.5,
      predecessors: ["B"],
    },
    {
      id: "D",
      station: "S2",
      employee: "Mitarbeiter 3",
      time: 0.76,
      sequence: 2.5,
    },
    // Ablüften nach C, hält die Station (E44).
    {
      id: "E",
      station: "S1",
      time: 4,
      predecessors: ["C"],
      process: true,
      holdsStation: true,
    },
  ]);
  const doc = { input, categories: defaultCategories() };
  // Umverteilung: D nach S1 (Mitarbeiter wird entfernt, F61), C an MA2.
  const moved = applyOperation(doc, {
    type: "moveStep",
    stepId: "D",
    stationId: "S1",
  });
  if (!moved.ok) throw Error(moved.error);
  const assigned = applyOperation(moved.scenario, {
    type: "assignEmployee",
    stepId: "C",
    employeeId: "S1/Mitarbeiter 2",
  });
  if (!assigned.ok) throw Error(assigned.error);
  const edited = assigned.scenario.input;
  return createScenarioView(
    edited,
    evaluateScenario(edited),
    assigned.scenario.categories,
  );
}

const meta = { scenarioName: "Ziel", stand: "27.10.2026, 08:30 von a@b.de" };

describe("Excel-Export (F35, E19)", () => {
  it("enthält die aktuelle Zuordnung, unveränderte Zeiten und die Zusatzspalten", async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await createExcelExport(editedView(), meta));
    const sheet = workbook.getWorksheet("Arbeitsgänge")!;
    expect(sheet.getRow(1).values).toEqual([
      undefined,
      "Arbeitsgang-ID",
      "Station",
      "Arbeitsgang/Beschreibung",
      "Zeit_min",
      "Mitarbeiter",
      "Reihenfolge",
      "Vorgänger-IDs",
      "Zeitart",
      "Hält Station",
      "Gruppe",
      "Ohne Qualifizierung möglich",
      ...EXTRA_COLUMNS,
    ]);
    const rows = sheet
      .getRows(2, sheet.rowCount - 1)!
      .map((r) => (r.values as unknown[]).slice(1));
    expect(rows.map((r) => r.slice(0, 11))).toEqual([
      [
        "A",
        "S1",
        "Arbeitsgang A",
        2,
        "Mitarbeiter 1",
        1,
        "",
        "Hand",
        "",
        "",
        "",
      ],
      [
        "B",
        "S1",
        "Arbeitsgang B",
        3,
        "Mitarbeiter 2",
        2,
        "",
        "Hand",
        "",
        "",
        "",
      ],
      [
        "C",
        "S1",
        "Arbeitsgang C",
        1.5,
        "Mitarbeiter 2",
        3,
        "B",
        "Hand",
        "",
        "",
        "",
      ],
      ["E", "S1", "Arbeitsgang E", 4, "", 5, "C", "Prozess", "ja", "", ""],
      ["D", "S1", "Arbeitsgang D", 0.76, "", 2.5, "", "Hand", "", "", ""],
    ]);
    expect(rows[0].slice(11, 13)).toEqual([meta.scenarioName, meta.stand]);
    expect(rows[4][13]).toContain("Kein Mitarbeiter zugeordnet");
  });

  it("lässt sich über den normalen Import wieder einlesen", async () => {
    const view = editedView();
    const read = await readWorkbook(await createExcelExport(view, meta));
    if (!read.ok) throw Error(read.message);
    const validated = validateRows(read.rows);
    expect(validated.messages.filter((m) => m.severity === "error")).toEqual(
      [],
    );
    const reimported = buildScenario(validated.rows, {
      taktMin: 4,
      allowancePct: 0,
    });
    const label = (id: string | null) =>
      id === null ? null : reimported.employees.find((e) => e.id === id)!.label;
    expect(
      reimported.steps.map((s) => [
        s.id,
        s.timeMin,
        s.stationId,
        label(s.employeeId),
        s.sequence,
        s.predecessorIds,
        s.timeKind ?? "manual",
        s.holdsStation ?? false,
      ]),
    ).toEqual([
      ["A", 2, "station:S1", "Mitarbeiter 1", 1, [], "manual", false],
      ["B", 3, "station:S1", "Mitarbeiter 2", 2, [], "manual", false],
      ["C", 1.5, "station:S1", "Mitarbeiter 2", 3, ["B"], "manual", false],
      ["E", 4, "station:S1", null, 5, ["C"], "process", true],
      ["D", 0.76, "station:S1", null, 2.5, [], "manual", false],
    ]);
  });

  it("schreibt die Qualifikationsmatrix und liest sie unverändert wieder ein (E53)", async () => {
    const view = editedView();
    // A: Matrix mit leerer Zelle; B: ohne Qualifizierung möglich; C: ohne Matrix.
    const steps = view.input.steps.map((s) =>
      s.id === "A"
        ? {
            ...s,
            qualification: {
              "Mitarbeiter 1": 3,
              "Mitarbeiter 2": null,
              "Mitarbeiter 4": 1,
            } as const,
          }
        : s.id === "B"
          ? {
              ...s,
              qualification: { "Mitarbeiter 2": 2 } as const,
              withoutQualification: true as const,
            }
          : s,
    );
    const input = { ...view.input, steps };
    const withMatrix = createScenarioView(
      input,
      evaluateScenario(input),
      view.categories,
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await createExcelExport(withMatrix, meta));
    const sheet = workbook.getWorksheet("Arbeitsgänge")!;
    const header = (sheet.getRow(1).values as unknown[]).slice(1);
    expect(header.slice(10, 15)).toEqual([
      "Ohne Qualifizierung möglich",
      "Mitarbeiter 1",
      "Mitarbeiter 2",
      "Mitarbeiter 3",
      "Mitarbeiter 4",
    ]);
    const read = await readWorkbook(await createExcelExport(withMatrix, meta));
    if (!read.ok) throw Error(read.message);
    const validated = validateRows(read.rows);
    expect(validated.hasErrors).toBe(false);
    const reimported = buildScenario(validated.rows, {
      taktMin: 4,
      allowancePct: 0,
    });
    const byId = new Map(reimported.steps.map((s) => [s.id, s]));
    expect(byId.get("A")!.qualification).toEqual({
      "Mitarbeiter 1": 3,
      "Mitarbeiter 2": null,
      "Mitarbeiter 3": 0,
      "Mitarbeiter 4": 1,
    });
    expect(byId.get("B")!.withoutQualification).toBe(true);
    // Ohne Matrix: „ja“, damit weiterhin jeder darf.
    expect(byId.get("C")!.withoutQualification).toBe(true);
    expect(byId.get("E")!.qualification).toBeUndefined();
  });
});
