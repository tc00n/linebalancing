"use client";
import { useScenarioRepository } from "@/features/projects/use-scenario-repository";

import { XCircleIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { type StoredScenario } from "@/data/scenarioRepository";
import { evaluateScenario } from "@/domain/calc/evaluate";
import { sortStations } from "@/domain/model/stationOrder";
import { createScenarioView } from "@/features/workspace/scenario-view";
import { useScenarioEditor } from "@/features/workspace/use-scenario-editor";
import { LockNotice, useLockFollowUp } from "@/features/workspace/lock-notice";
import { useScenarioLock } from "@/features/workspace/use-scenario-lock";
import { ExportMenu } from "@/features/export/export-menu";
import { KpiBar } from "@/features/workspace/kpi-bar";
import { ScenarioHeader } from "@/features/workspace/scenario-header";
import { formatDateTime } from "@/lib/format";
import { DependencyBoard } from "./dependency-board";

/** Eigene Seite „Abhängigkeiten“ je Szenario (E54, F144), aufgebaut wie die Tabelle (F132). */
export function DependencyWorkspace() {
  const repository = useScenarioRepository();
  const [loadError, setLoadError] = useState("");
  const search = useSearchParams();
  const id = search.get("id");
  const back = search.get("von") ?? (id ? `ist=${id}` : "");
  const [loaded, setLoaded] = useState<{
    id: string;
    scenario: StoredScenario | null;
  } | null>(null);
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
          "Szenario konnte nicht geladen werden. Bitte Projektzugang und Verbindung prüfen.",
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
    <ScenarioDependencies
      key={`${loaded.scenario.id}:${loaded.scenario.updatedAt}`}
      scenario={loaded.scenario}
      back={back}
      reload={() => setReloads((n) => n + 1)}
    />
  );
}

function ScenarioDependencies(props: {
  scenario: StoredScenario;
  back: string;
  reload: () => void;
}) {
  // E27: dieselbe Sperre wie in Diagramm und Tabelle; ohne Sperre schreibgeschützt (F51).
  const lock = useScenarioLock(props.scenario.id);
  const readOnly = lock.status !== "held";
  const editor = useScenarioEditor(props.scenario, readOnly);
  useLockFollowUp(lock, editor.saveStatus, props.reload);
  const router = useRouter();
  const search = useSearchParams();

  const view = useMemo(() => {
    try {
      const { input, categories } = editor.doc;
      return createScenarioView(input, evaluateScenario(input), categories);
    } catch {
      return null;
    }
  }, [editor.doc]);

  // Station steht in der URL, damit Neuladen und Rückweg dieselbe Station zeigen.
  const requested = search.get("station");
  const stations = view ? sortStations(view.input.stations) : [];
  const stationId =
    stations.find((s) => s.id === requested)?.id ?? stations[0]?.id ?? "";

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

  const query = (station: string) =>
    `id=${props.scenario.id}&von=${encodeURIComponent(props.back)}&station=${encodeURIComponent(station)}`;

  const stand = `${formatDateTime(editor.updatedAt)}${
    editor.updatedByLabel ? ` von ${editor.updatedByLabel}` : ""
  }`;

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 sm:px-6">
      {/* E56: derselbe Szenariokopf und dieselben Kennzahlen wie in Diagramm und Tabelle. */}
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

      <KpiBar view={view} onApply={editor.apply} readOnly={readOnly} />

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

      <p className="max-w-4xl text-sm text-muted-foreground">
        Karte anklicken, dann die Karten anklicken, die unmittelbar vorher
        fertig sein müssen. Nur echte technische Abhängigkeiten eintragen, nicht
        die Reihenfolge eines Mitarbeiters. Alles in einer Spalte kann parallel
        laufen.
      </p>

      <DependencyBoard
        view={view}
        stationId={stationId}
        onStation={(station) =>
          router.replace(`/szenario/abhaengigkeiten?${query(station)}`, {
            scroll: false,
          })
        }
        onApply={editor.apply}
        readOnly={readOnly}
      />
    </div>
  );
}
