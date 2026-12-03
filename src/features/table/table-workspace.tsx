"use client";
import { useScenarioRepository } from "@/features/projects/use-scenario-repository";

import { XCircleIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { type StoredScenario } from "@/data/scenarioRepository";
import { evaluateScenario } from "@/domain/calc/evaluate";
import {
  EMPTY_FILTER,
  matchesFilter,
  type StepFilter,
} from "@/features/yamazumi/layout";
import { ExportMenu } from "@/features/export/export-menu";
import { FilterBar } from "@/features/workspace/filter-bar";
import { KpiBar } from "@/features/workspace/kpi-bar";
import { createScenarioView } from "@/features/workspace/scenario-view";
import { useScenarioEditor } from "@/features/workspace/use-scenario-editor";
import { LockNotice, useLockFollowUp } from "@/features/workspace/lock-notice";
import { useScenarioLock } from "@/features/workspace/use-scenario-lock";
import { ScenarioHeader } from "@/features/workspace/scenario-header";
import { formatDateTime } from "@/lib/format";
import { StepTable } from "./step-table";

/** Eigene Seite der Tabellenansicht je Szenario (F132). */
export function TableWorkspace() {
  const repository = useScenarioRepository();
  const [loadError, setLoadError] = useState("");
  const search = useSearchParams();
  const id = search.get("id");
  // Den Rückweg zur Diagrammansicht (`von`) baut die Kopfleiste (E55, view-links.ts).
  const [loaded, setLoaded] = useState<{
    id: string;
    scenario: StoredScenario | null;
  } | null>(null);
  // E27: nach dem Erwerb einer zuvor fremden Sperre den aktuellen Stand laden.
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    repository
      .get(id)
      .then((scenario) => {
        if (active) setLoaded({ id, scenario: scenario ?? null });
      })
      .catch(() =>
        setLoadError(
          "Szenario konnte nicht geladen werden. Bitte Projektzugang und Verbindung pr\u00fcfen.",
        ),
      );
    return () => {
      active = false;
    };
  }, [id, repository, reloads]);

  if (loadError)
    return (
      <p role="alert" className="p-8 text-destructive">
        {loadError}
      </p>
    );
  if (id && (!loaded || loaded.id !== id)) {
    return <p className="p-8 text-muted-foreground">Lade Szenario …</p>;
  }
  if (!id || !loaded?.scenario) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <XCircleIcon />
          <AlertTitle>Szenario nicht gefunden</AlertTitle>
          <AlertDescription>
            Es ist im aktiven Projekt nicht verfügbar.{" "}
            <Link href="/">Zur Szenarioliste</Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  return (
    <ScenarioTable
      // Neuer gespeicherter Stand (z. B. aus dem Diagramm) baut den Bearbeitungszustand neu auf.
      key={`${loaded.scenario.id}:${loaded.scenario.updatedAt}`}
      scenario={loaded.scenario}
      reload={() => setReloads((n) => n + 1)}
    />
  );
}

function ScenarioTable(props: {
  scenario: StoredScenario;
  reload: () => void;
}) {
  // E27: dieselbe Sperre wie im Diagramm dieses Tabs; ohne Sperre schreibgeschützt (F51).
  const lock = useScenarioLock(props.scenario.id);
  const readOnly = lock.status !== "held";
  const editor = useScenarioEditor(props.scenario, readOnly);
  useLockFollowUp(lock, editor.saveStatus, props.reload);
  const [filter, setFilter] = useState<StepFilter>(EMPTY_FILTER);
  const [query, setQuery] = useState("");

  const view = useMemo(() => {
    try {
      const { input, categories } = editor.doc;
      return createScenarioView(input, evaluateScenario(input), categories);
    } catch {
      return null;
    }
  }, [editor.doc]);

  if (!view) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <XCircleIcon />
          <AlertTitle>Szenario kann nicht berechnet werden</AlertTitle>
        </Alert>
      </div>
    );
  }

  // In der Tabelle blendet die Suche nicht passende Zeilen aus.
  const needle = query.trim().toLocaleLowerCase("de");
  const steps = view.input.steps.filter(
    (s) =>
      matchesFilter(
        s,
        s.employeeId ? view.employees.get(s.employeeId)!.label : null,
        filter,
      ) &&
      (!needle ||
        s.id.toLocaleLowerCase("de").includes(needle) ||
        s.description.toLocaleLowerCase("de").includes(needle)),
  );

  const stand = `${formatDateTime(editor.updatedAt)}${
    editor.updatedByLabel ? ` von ${editor.updatedByLabel}` : ""
  }`;

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 sm:px-6">
      {/* E56: derselbe Szenariokopf wie im Diagramm; Export an derselben Stelle. */}
      <ScenarioHeader
        name={props.scenario.name}
        variantName={props.scenario.variantName}
        changed={`zuletzt geändert ${stand}`}
        origin={
          props.scenario.copiedFrom
            ? `Kopie von ${props.scenario.copiedFrom}`
            : `aus ${props.scenario.sourceFilename}`
        }
        saveStatus={editor.saveStatus}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={editor.undo}
        onRedo={editor.redo}
        actions={
          <ExportMenu
            view={view}
            scenarioName={props.scenario.name}
            stand={stand}
          />
        }
      />

      <KpiBar
        view={view}
        onApply={editor.apply}
        readOnly={readOnly}
        assignHint="Zuordnen in der Spalte Mitarbeiter."
      />

      <LockNotice lock={lock} onReload={props.reload} />

      {editor.error && (
        <Alert variant="destructive">
          <XCircleIcon />
          <AlertTitle>Änderung nicht möglich</AlertTitle>
          <AlertDescription>{editor.error}</AlertDescription>
          <button
            type="button"
            className="absolute top-2 right-2 rounded p-1 hover:bg-secondary"
            onClick={editor.clearError}
            aria-label="Meldung schließen"
          >
            <XIcon className="size-4" />
          </button>
        </Alert>
      )}

      <FilterBar
        view={view}
        filter={filter}
        onFilter={setFilter}
        search={query}
        onSearch={setQuery}
        matchCount={null}
      />
      <p className="text-xs text-muted-foreground" role="status">
        {steps.length} von {view.input.steps.length} Arbeitsgängen
      </p>

      <StepTable
        view={view}
        steps={steps}
        onApply={editor.apply}
        readOnly={readOnly}
      />
    </div>
  );
}
