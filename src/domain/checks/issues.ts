import { compareStationLabels } from "../model/stationOrder";
import { isQualified, missingLevels } from "../model/qualification";
import { isProcess, isUnassigned, type ScenarioInput } from "../model/types";

/**
 * Hinweise für Konfliktübersicht und Warnungen (docs/RECHENREGELN.md, Abschnitt 6).
 * Keine dieser Prüfungen blockiert eine Änderung (F8/F15).
 * `violation` kennzeichnet das Szenario als konfliktbehaftet.
 */
export type Issue =
  | {
      readonly kind: "step_unassigned";
      readonly severity: "warning";
      readonly stepId: string;
    }
  | {
      readonly kind: "predecessor_unassigned";
      readonly severity: "warning";
      readonly stepId: string;
      readonly predecessorId: string;
    }
  /** E51, E53: zugeordneter Mitarbeiter hat nicht Stufe 2 oder 3. */
  | {
      readonly kind: "employee_not_qualified";
      readonly severity: "warning";
      readonly stepId: string;
      readonly employeeLabel: string;
    }
  /** E53: leere Zellen der Qualifikationsmatrix, gewertet als Stufe 0. */
  | {
      readonly kind: "qualification_missing";
      readonly severity: "warning";
      readonly stepId: string;
      readonly employeeLabels: readonly string[];
    }
  | {
      readonly kind: "predecessor_downstream";
      readonly severity: "violation";
      readonly stepId: string;
      readonly predecessorId: string;
    };

export function findIssues(input: ScenarioInput): Issue[] {
  const steps = new Map(input.steps.map((s) => [s.id, s]));
  const stationLabel = new Map(input.stations.map((s) => [s.id, s.label]));
  const employeeLabel = new Map(input.employees.map((e) => [e.id, e.label]));
  const issues: Issue[] = [];

  for (const step of input.steps) {
    if (isUnassigned(step)) {
      issues.push({
        kind: "step_unassigned",
        severity: "warning",
        stepId: step.id,
      });
    }

    const label = step.employeeId ? employeeLabel.get(step.employeeId) : null;
    if (label && !isProcess(step) && !isQualified(step, label)) {
      issues.push({
        kind: "employee_not_qualified",
        severity: "warning",
        stepId: step.id,
        employeeLabel: label,
      });
    }

    const missing = isProcess(step) ? [] : missingLevels(step);
    if (missing.length) {
      issues.push({
        kind: "qualification_missing",
        severity: "warning",
        stepId: step.id,
        employeeLabels: missing,
      });
    }

    for (const predecessorId of step.predecessorIds) {
      const predecessor = steps.get(predecessorId)!;

      if (predecessor.stationId === step.stationId) {
        // E4: nur ein Vorgänger derselben Station beeinflusst den Start (E1a).
        if (!isUnassigned(step) && isUnassigned(predecessor)) {
          issues.push({
            kind: "predecessor_unassigned",
            severity: "warning",
            stepId: step.id,
            predecessorId,
          });
        }
        continue;
      }

      // E1b/E14: Vorgänger an einer in der Flussreihenfolge späteren Station.
      const order = compareStationLabels(
        stationLabel.get(predecessor.stationId)!,
        stationLabel.get(step.stationId)!,
      );
      if (order > 0) {
        issues.push({
          kind: "predecessor_downstream",
          severity: "violation",
          stepId: step.id,
          predecessorId,
        });
      }
    }
  }

  return issues;
}
