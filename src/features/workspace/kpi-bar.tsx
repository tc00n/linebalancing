"use client";

import {
  AlertTriangleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  XCircleIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Operation } from "@/domain/ops/operations";
import type { ScenarioView } from "./scenario-view";
import { NumberSetting } from "./workspace-controls";
import { formatMinutes, formatPercent } from "@/lib/format";

/**
 * Haupt-KPIs (F130) als schmale Leiste, weitere aufklappbar (F124). Bei nicht
 * zugeordneten Schritten tragen die betroffenen Werte einen Unvollständigkeitshinweis (P4).
 * G1: eine Zeile statt Karten, damit das Diagramm auf dem Laptop sichtbar bleibt.
 * E56: Takt und Zuschlag sind hier änderbar – neben den Kennzahlen, die sie verändern –
 * und eine Statuszeile ersetzt die Meldungsleisten über dem Diagramm.
 */
export function KpiBar(props: {
  view: ScenarioView;
  /** Takt und Zuschlag ändern (F59); ohne nur anzeigen. */
  onApply?: (op: Operation) => string | null;
  readOnly?: boolean;
  /** Öffnet die Hinweise (F15) im Seitenpanel. */
  onShowIssues?: () => void;
  /** Wie Arbeitsgänge ohne Mitarbeiter in dieser Ansicht zugeordnet werden. */
  assignHint?: string;
}) {
  const { view } = props;
  const [more, setMore] = useState(false);
  const k = view.result.kpis;
  const overloaded = view.result.stations.filter((s) => s.overTakt).length;
  const maxStationUtilization = Math.max(
    0,
    ...view.result.stations.map((s) => s.stationUtilization),
  );
  const violations = view.result.issues.filter(
    (i) => i.severity === "violation",
  ).length;

  return (
    <div className="rounded-lg border bg-white px-4 py-2 shadow-nx-sm">
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
        {props.onApply ? (
          <>
            <ParameterKpi
              label="Taktzeit"
              inputLabel="Takt [min]"
              unit="min"
              value={view.input.taktMin}
              disabled={props.readOnly}
              onCommit={(taktMin) =>
                props.onApply!({ type: "setTakt", taktMin })
              }
            />
            <ParameterKpi
              label="Zuschlag"
              inputLabel="Zuschlag [%]"
              unit="%"
              value={view.input.allowancePct}
              disabled={props.readOnly}
              onCommit={(allowancePct) =>
                props.onApply!({ type: "setAllowance", allowancePct })
              }
            />
          </>
        ) : (
          <Kpi label="Taktzeit" value={`${formatMinutes(k.taktMin)} min`} />
        )}
        <Kpi
          label="Mitarbeiter"
          value={String(k.employeeCount)}
          hint={`${view.input.stations.length} Stationen`}
        />
        <Kpi
          label="Personalauslastung"
          value={formatPercent(k.personnelUtilization)}
          hint="belegungsbezogen, inkl. Wartezeit und Zuschlag"
          incomplete={k.incomplete}
        />
        <Kpi
          label="Gesamtarbeitsinhalt"
          value={`${formatMinutes(k.totalWorkContent)} min`}
          hint="zugeordnete Arbeitsgänge, ohne Zuschlag"
          incomplete={k.incomplete}
        />
        <button
          type="button"
          className="ml-auto flex items-center gap-1 text-sm text-muted-foreground hover:text-nx-blue"
          aria-expanded={more}
          onClick={() => setMore((v) => !v)}
        >
          Weitere Kennzahlen
          <ChevronDownIcon
            className={`size-4 transition-transform ${more ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {more && (
        <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 border-t pt-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
          {!props.onApply && (
            <Detail
              label="Zuschlag"
              value={`${formatMinutes(view.input.allowancePct)} %`}
            />
          )}
          <Detail label="Stationen über Takt" value={String(overloaded)} />
          <Detail
            label="Höchste Stationsbelegung"
            value={formatPercent(maxStationUtilization)}
          />
          <Detail
            label="Ohne Mitarbeiter"
            value={stepCount(k.unassignedStepCount)}
          />
          <Detail
            label="… davon Arbeitsinhalt"
            value={`${formatMinutes(k.unassignedWorkContent)} min`}
          />
          <Detail label="Restriktionsverletzungen" value={String(violations)} />
        </dl>
      )}

      <ResultStatus
        view={view}
        showIncomplete
        assignHint={props.assignHint}
        onShowIssues={props.onShowIssues}
      />
    </div>
  );
}

/**
 * E56: eine Statuszeile statt eigener Leisten: unvollständiges Ergebnis (F117), verletzte
 * Vorgänger (F15) und der Zugang zu den Hinweisen. Erscheint nur, wenn es etwas zu sagen gibt
 * oder `leading` gesetzt ist (z. B. Takt und Zuschlag des Ziels im Vergleich).
 */
export function ResultStatus(props: {
  view: ScenarioView;
  showIncomplete?: boolean;
  assignHint?: string;
  onShowIssues?: () => void;
  leading?: ReactNode;
  /** Ohne eigene Trennlinie, z. B. als Teil der Fußzeile des Kennzahlenvergleichs. */
  inline?: boolean;
}) {
  const k = props.view.result.kpis;
  const issues = props.view.result.issues.length;
  const violations = props.view.result.issues.filter(
    (i) => i.severity === "violation",
  ).length;
  const incomplete = props.showIncomplete && k.incomplete;
  const showIssues = props.onShowIssues && issues > 0;
  if (!incomplete && violations === 0 && !showIssues && !props.leading)
    return null;
  return (
    <div
      className={`flex flex-1 flex-wrap items-center gap-x-5 gap-y-1 text-sm ${
        props.inline ? "" : "mt-2 border-t pt-2"
      }`}
    >
      {props.leading}
      {violations > 0 && (
        <span className="flex items-center gap-1.5 text-destructive">
          <XCircleIcon className="size-4 shrink-0" />
          <span>
            <strong className="font-medium">
              Szenario ist konfliktbehaftet:
            </strong>{" "}
            {violations === 1
              ? "1 Vorgängerbeziehung ist verletzt."
              : `${violations} Vorgängerbeziehungen sind verletzt.`}
          </span>
        </span>
      )}
      {incomplete && (
        <span className="flex items-center gap-1.5">
          <AlertTriangleIcon className="size-4 shrink-0 text-warning-strong" />
          <span>
            <strong className="font-medium">Ergebnis unvollständig:</strong>{" "}
            {stepCount(k.unassignedStepCount)} (
            {formatMinutes(k.unassignedWorkContent)} min) ohne Mitarbeiter, in
            keiner Zeit und Kennzahl enthalten.
            {props.assignHint && ` ${props.assignHint}`}
          </span>
        </span>
      )}
      {showIssues && (
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={props.onShowIssues}
        >
          Hinweise ({issues})
          <ChevronRightIcon data-icon="inline-end" />
        </Button>
      )}
    </div>
  );
}

/** U14: Einzahl und Mehrzahl passend zur Zahl. */
function stepCount(n: number): string {
  return n === 1 ? "1 Arbeitsgang" : `${n} Arbeitsgänge`;
}

/** E56: Rechengröße des Szenarios, als Kennzahl dargestellt und direkt änderbar. */
function ParameterKpi(props: {
  label: string;
  inputLabel: string;
  unit: string;
  value: number;
  disabled?: boolean;
  onCommit: (value: number) => string | null;
}) {
  return (
    <div role="group" aria-label={props.label}>
      <div className="text-xs text-muted-foreground">{props.label}</div>
      <div className="flex items-center gap-1.5">
        <NumberSetting
          label={props.inputLabel}
          hideLabel
          value={props.value}
          disabled={props.disabled}
          onCommit={props.onCommit}
          inputClassName="h-8 w-20 px-2 font-heading text-lg font-semibold tabular-nums"
        />
        <span className="text-sm text-muted-foreground">{props.unit}</span>
      </div>
    </div>
  );
}

function Kpi(props: {
  label: string;
  value: string;
  hint?: string;
  incomplete?: boolean;
}) {
  return (
    <div role="group" aria-label={props.label} title={props.hint}>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {props.label}
        {props.incomplete && (
          <span
            className="inline-flex items-center gap-0.5 font-medium text-warning-strong"
            title="Unvollständig: Arbeitsgänge ohne Mitarbeiter sind nicht enthalten."
          >
            <AlertTriangleIcon className="size-3" />
            unvollständig
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-heading text-xl font-semibold tabular-nums">
          {props.value}
        </span>
        {props.hint && (
          // Lange Erläuterungen auf dem Laptop nur als Tooltip, damit die Leiste einzeilig bleibt (UI-2.2).
          <span
            className={`text-[11px] text-muted-foreground ${
              props.hint.length > 20 ? "hidden 2xl:inline" : ""
            }`}
          >
            {props.hint}
          </span>
        )}
      </div>
    </div>
  );
}

function Detail(props: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{props.label}</dt>
      <dd className="font-medium tabular-nums">{props.value}</dd>
    </div>
  );
}
