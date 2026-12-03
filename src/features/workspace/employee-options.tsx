import { sortStations } from "@/domain/model/stationOrder";
import { effectiveLevel, QUALIFIED_FROM } from "@/domain/model/qualification";
import {
  personOf,
  type Employee,
  type Station,
  type Step,
} from "@/domain/model/types";
import { nextEmployee, type Operation } from "@/domain/ops/operations";

const labelCollator = new Intl.Collator("de", { numeric: true });

/** Wert des Eintrags „+ Mitarbeiter N hinzufügen“; kollidiert mit keiner Spur-ID. */
const NEW_EMPLOYEE = "\u0000neu";

/** Änderung zur Auswahl in der Mitarbeiterliste eines Arbeitsgangs. */
export function employeeOperation(stepId: string, value: string): Operation {
  return value === NEW_EMPLOYEE
    ? { type: "assignNewEmployee", stepId }
    : { type: "assignEmployee", stepId, employeeId: value || null };
}

function notQualified(
  step: Pick<Step, "qualification" | "withoutQualification">,
  label: string,
) {
  const level = effectiveLevel(step, label);
  return level !== undefined && level < QUALIFIED_FROM
    ? ` – nicht qualifiziert (Stufe ${level})`
    : "";
}

/**
 * Optionen der Mitarbeiterauswahl eines Arbeitsgangs (F100, F134): alle
 * Mitarbeiter der Linie, je Person ein Eintrag mit ihren Stationen. Wer an
 * dieser Station noch keine Spur hat, bekommt sie mit der Zuweisung (E40).
 */
export function EmployeeOptions(props: {
  employees: readonly Employee[];
  stations: readonly Station[];
  stationId: string;
  /** Qualifikation des Arbeitsgangs (E51, E53). */
  step: Pick<Step, "qualification" | "withoutQualification">;
}) {
  const rank = new Map(sortStations(props.stations).map((s, i) => [s.id, i]));
  const stationLabel = new Map(props.stations.map((s) => [s.id, s.label]));
  const persons = new Map<string, Employee[]>();
  for (const e of [...props.employees].sort(
    (a, b) => rank.get(a.stationId)! - rank.get(b.stationId)!,
  )) {
    persons.set(personOf(e), [...(persons.get(personOf(e)) ?? []), e]);
  }
  const options = [...persons.values()]
    .map((lanes) => ({
      // Wert: die Spur an dieser Station, sonst eine beliebige Spur der Person.
      lane: lanes.find((e) => e.stationId === props.stationId) ?? lanes[0],
      stations: lanes.map((e) => stationLabel.get(e.stationId)).join(", "),
    }))
    .sort((a, b) => labelCollator.compare(a.lane.label, b.lane.label));

  return (
    <>
      {options.map(({ lane, stations }) => (
        <option key={lane.id} value={lane.id}>
          {lane.label} ({stations}){notQualified(props.step, lane.label)}
        </option>
      ))}
      <option value={NEW_EMPLOYEE}>
        + {nextEmployee(props.employees, props.stationId).label} hinzufügen
      </option>
    </>
  );
}
