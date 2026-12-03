"use client";

import { ChevronDownIcon, TriangleAlertIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  formatNumbers,
  LEVEL_LABEL,
  LEVELS,
  missingLevels,
  qualifiedLabels,
} from "@/domain/model/qualification";
import { sortStations } from "@/domain/model/stationOrder";
import {
  personOf,
  type Employee,
  type Station,
  type Step,
} from "@/domain/model/types";
import type { Operation } from "@/domain/ops/operations";

const labelCollator = new Intl.Collator("de", { numeric: true });

/**
 * Qualifikation eines Arbeitsgangs (E51, E53): Stufe 0–3 je Mitarbeiter der
 * Linie, die der Station des Arbeitsgangs zuerst, und „Ohne Qualifizierung
 * möglich“. Die Schaltfläche zeigt, wer qualifiziert ist (Stufe 2 und 3).
 * Jede Änderung wird sofort gespeichert und ist rückgängig zu machen.
 */
export function QualifiedInput(props: {
  step: Step;
  employees: readonly Employee[];
  stations: readonly Station[];
  onApply: (op: Operation) => string | null;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  const { step } = props;
  const options = personOptions(props.employees, props.stations, step);
  const missing = missingLevels(step);
  const summary = step.withoutQualification
    ? "ohne"
    : step.qualification === undefined
      ? "jeder"
      : formatNumbers(qualifiedLabels(step)) || "niemand";
  const muted = step.withoutQualification || step.qualification === undefined;

  return (
    <Popover>
      <PopoverTrigger
        id={props.id}
        disabled={props.disabled}
        aria-label={`Qualifikation für ${step.id}`}
        title={
          missing.length
            ? `Keine Stufe für Mitarbeiter ${formatNumbers(missing)}`
            : undefined
        }
        className={`flex h-8 w-full items-center justify-between gap-1 rounded-lg border bg-white px-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60 ${missing.length ? "border-warning" : "border-input"} ${props.className ?? ""}`}
      >
        <span className={`truncate ${muted ? "text-muted-foreground" : ""}`}>
          {summary}
        </span>
        {missing.length > 0 ? (
          <TriangleAlertIcon
            className="size-3.5 shrink-0 text-warning-strong"
            aria-label="Stufen fehlen"
          />
        ) : (
          <ChevronDownIcon
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden
          />
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={step.withoutQualification === true}
            onCheckedChange={(next) =>
              props.onApply({
                type: "setWithoutQualification",
                stepId: step.id,
                withoutQualification: next === true,
              })
            }
          />
          Ohne Qualifizierung möglich
        </label>
        <p className="text-xs text-muted-foreground">
          Stufe je Mitarbeiter für {step.id}: 0 keine Qualifizierung, 1 unter
          Anleitung, 2 selbstständig, 3 kann andere anlernen. Eingeplant werden
          nur 2 und 3.
          {step.qualification === undefined &&
            " Noch keine Stufen eingetragen: jeder kann ihn ausführen."}
        </p>
        <ul
          className={`flex max-h-72 flex-col gap-0.5 overflow-y-auto ${step.withoutQualification ? "opacity-60" : ""}`}
          aria-label={`Qualifikationsstufen für ${step.id}`}
        >
          {options.map((o) => {
            const level = step.qualification?.[o.label];
            const empty = level === null;
            return (
              <li
                key={o.label}
                className={`flex items-center gap-2 rounded-md px-1 py-0.5 ${empty ? "bg-warning/10" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm">{o.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {empty ? "keine Stufe eingetragen · " : ""}
                    {o.stations}
                  </span>
                </span>
                <span
                  role="group"
                  aria-label={`Stufe von ${o.label}`}
                  className="flex shrink-0 overflow-hidden rounded-md border border-input"
                >
                  {LEVELS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={level === l}
                      title={`${l} – ${LEVEL_LABEL[l]}`}
                      className={`w-7 py-0.5 text-sm tabular-nums ${level === l ? "bg-nx-blue text-white" : "hover:bg-secondary"}`}
                      onClick={() =>
                        level !== l &&
                        props.onApply({
                          type: "setQualificationLevel",
                          stepId: step.id,
                          employeeLabel: o.label,
                          level: l,
                        })
                      }
                    >
                      {l}
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Personen der Linie (E40) mit ihren Stationen; zuerst die der Station des
 * Arbeitsgangs. Mitarbeiter der Matrix ohne Spur im Szenario bleiben sichtbar.
 */
function personOptions(
  employees: readonly Employee[],
  stations: readonly Station[],
  step: Step,
) {
  const rank = new Map(sortStations(stations).map((s, i) => [s.id, i]));
  const label = new Map(stations.map((s) => [s.id, s.label]));
  const persons = new Map<string, { label: string; stationIds: string[] }>();
  for (const e of employees) {
    const p = personOf(e);
    const entry = persons.get(p) ?? { label: e.label, stationIds: [] };
    entry.stationIds.push(e.stationId);
    persons.set(p, entry);
  }
  const options = [...persons.values()].map((p) => ({
    label: p.label,
    here: p.stationIds.includes(step.stationId),
    stations: p.stationIds
      .sort((a, b) => rank.get(a)! - rank.get(b)!)
      .map((id) => label.get(id))
      .join(", "),
  }));
  for (const l of Object.keys(step.qualification ?? {})) {
    if (!options.some((o) => o.label === l)) {
      options.push({ label: l, here: false, stations: "nicht im Szenario" });
    }
  }
  return options.sort(
    (a, b) =>
      Number(b.here) - Number(a.here) ||
      labelCollator.compare(a.label, b.label),
  );
}
