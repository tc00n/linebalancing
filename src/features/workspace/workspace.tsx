"use client";
import { useConfirm } from "@/components/confirm-dialog";
import { useScenarioRepository } from "@/features/projects/use-scenario-repository";

import {
  ChevronDownIcon,
  ExpandIcon,
  FilterIcon,
  InfoIcon,
  Maximize2Icon,
  Minimize2Icon,
  SlidersHorizontalIcon,
  WandSparklesIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type UIEvent,
} from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  duplicateScenario,
  uniqueName,
  type StoredScenario,
} from "@/data/scenarioRepository";
import { evaluateScenario } from "@/domain/calc/evaluate";
import { alignedStationLabels, movedStepIds } from "@/domain/compare/compare";
import type { ScenarioInput } from "@/domain/model/types";
import type { EditableScenario } from "@/domain/ops/operations";
import {
  applyFilter,
  axisMaximum,
  buildColumns,
  EMPTY_FILTER,
  isFilterActive,
  matchesFilter,
  type StationColumn,
  type StepFilter,
} from "@/features/yamazumi/layout";
import {
  alignBarSlots,
  barsMaximum,
  buildEmployeeBars,
  type BarArrangement,
  type BarOrder,
} from "@/features/yamazumi/employee-layout";
import {
  employeeBarsWidth,
  stationColumnWidth,
  YamazumiChart,
  type ChartActions,
  type ChartMode,
} from "@/features/yamazumi/yamazumi-chart";
import { formatDateTime, formatMinutes } from "@/lib/format";
import type { ChartExportInput } from "@/features/export/chart-svg";
import { ExportMenu } from "@/features/export/export-menu";
import { OptimizeSheet } from "@/features/optimize/optimize-sheet";
import { DetailPanel } from "./detail-panel";
import { IssuesList } from "./issues-list";
import { KpiBar, ResultStatus } from "./kpi-bar";
import { FilterBar } from "./filter-bar";
import { KpiComparison } from "./kpi-comparison";
import { useViewSettings } from "./use-view-settings";
import { InitialChartFit } from "./initial-chart-fit";
import { ScenarioBar, type Side } from "./scenario-bar";
import { ScenarioHeader } from "./scenario-header";
import { createScenarioView, type ScenarioView } from "./scenario-view";
import { useScenarioEditor } from "./use-scenario-editor";
import { LockNotice, useLockFollowUp } from "./lock-notice";
import { useScenarioLock } from "./use-scenario-lock";
import { Legend, NumberSetting, ScaleSlider } from "./workspace-controls";

interface Params {
  readonly ist: string | null;
  readonly ziel: string | null;
  readonly tab: Side;
  readonly compare: boolean;
}

function readParams(search: URLSearchParams): Params {
  return {
    ist: search.get("ist") ?? search.get("id"),
    ziel: search.get("ziel"),
    tab: search.get("tab") === "ziel" ? "ziel" : "ist",
    compare: search.get("vergleich") === "1",
  };
}

function toQuery(p: Params): string {
  const q = new URLSearchParams();
  if (p.ist) q.set("ist", p.ist);
  if (p.ziel) q.set("ziel", p.ziel);
  if (p.tab === "ziel") q.set("tab", "ziel");
  if (p.compare) q.set("vergleich", "1");
  return q.toString();
}

/**
 * Lädt die Szenarien einer Variante und löst Ist/Ziel aus der URL auf.
 * Während eines Wechsels bleibt der bisherige Stand sichtbar, damit der
 * Bearbeitungszustand des gleichen Szenarios erhalten bleibt.
 */
export function Workspace() {
  const repository = useScenarioRepository();
  const [loadError, setLoadError] = useState("");
  const search = useSearchParams();
  const router = useRouter();
  const query = search.toString();
  const params = readParams(search);
  const [loaded, setLoaded] = useState<{
    query: string;
    scenarios: StoredScenario[];
  } | null>(null);
  // E27: nach dem Erwerb einer zuvor fremden Sperre den aktuellen Stand laden.
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    let active = true;
    repository
      .list()
      .then((scenarios) => {
        if (active) setLoaded({ query, scenarios });
      })
      .catch(() =>
        setLoadError(
          "Szenario konnte nicht geladen werden. Bitte Projektzugang und Verbindung pr\u00fcfen.",
        ),
      );
    return () => {
      active = false;
    };
  }, [query, repository, reloads]);

  if (loadError)
    return (
      <p role="alert" className="p-8 text-destructive">
        {loadError}
      </p>
    );
  if (!loaded)
    return <p className="p-8 text-muted-foreground">Lade Szenario …</p>;

  const byId = (id: string | null) => loaded.scenarios.find((s) => s.id === id);
  const ist = byId(params.ist);
  const requestedZiel = byId(params.ziel);
  if (!ist || (params.ziel && !requestedZiel)) {
    if (loaded.query !== query) {
      return <p className="p-8 text-muted-foreground">Lade Szenario …</p>;
    }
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

  // E48: Ziel aus jeder Variante wählbar; standardmäßig das nächste andere Szenario
  // derselben Variante.
  const choices = [...loaded.scenarios].sort(
    (a, b) =>
      a.variantName.localeCompare(b.variantName, "de") ||
      a.importedAt.localeCompare(b.importedAt),
  );
  const ziel =
    requestedZiel ??
    choices.find((s) => s.variantId === ist.variantId && s.id !== ist.id) ??
    ist;
  const current: Params = { ...params, ist: ist.id, ziel: ziel.id };
  const navigate = (next: Partial<Params>) =>
    router.replace(`/szenario?${toQuery({ ...current, ...next })}`, {
      scroll: false,
    });

  // F48: genau ein Szenario wird bearbeitet; im Vergleich ist das das Ziel (F118).
  const editable = current.compare || current.tab === "ziel" ? ziel : ist;

  return (
    <ScenarioWorkspace
      // Next.js hält verlassene Seiten versteckt im Speicher. Ist der gespeicherte Stand neuer
      // (z. B. nach Änderungen in der Tabelle), wird der Bearbeitungszustand neu aufgebaut,
      // damit kein veralteter Stand angezeigt oder gespeichert wird.
      key={`${editable.id}:${editable.updatedAt}`}
      editable={editable}
      ist={ist}
      ziel={ziel}
      choices={choices}
      params={current}
      navigate={navigate}
      reload={() => setReloads((n) => n + 1)}
    />
  );
}

const LABEL_KEYS = ["id", "description", "duration"] as const;

// Reglergrenzen (F98): Breite reicht für wenige Stationen auf großen Bildschirmen,
// Zeitskala auch für Stationen mit mehreren hundert Minuten.
const MIN_LANE_WIDTH = 14;
const MAX_LANE_WIDTH = 1200;
const MAX_FIT_BAR_WIDTH = 140;
const MIN_SCALE = 0.5;
const MAX_SCALE = 300;

type Evaluation =
  | { ok: true; view: ScenarioView; columns: StationColumn[] }
  | { ok: false; message: string };

function evaluate(doc: EditableScenario): Evaluation {
  try {
    const result = evaluateScenario(doc.input);
    return {
      ok: true,
      view: createScenarioView(doc.input, result, doc.categories),
      columns: buildColumns(doc.input, result),
    };
  } catch (error) {
    return { ok: false, message: String(error) };
  }
}

function ScenarioWorkspace(props: {
  editable: StoredScenario;
  ist: StoredScenario;
  ziel: StoredScenario;
  /** Alle Szenarien des Projekts, nach Variante sortiert (E48). */
  choices: readonly StoredScenario[];
  params: Params;
  navigate: (next: Partial<Params>) => void;
  reload: () => void;
}) {
  const { editable, params } = props;
  // F48/F58: nur das bearbeitete Szenario wird gesperrt; ohne Sperre schreibgeschützt (F51).
  const lock = useScenarioLock(editable.id);
  const readOnly = lock.status !== "held";
  const editor = useScenarioEditor(editable, readOnly);
  const confirm = useConfirm();
  useLockFollowUp(lock, editor.saveStatus, props.reload);
  const repository = useScenarioRepository();
  const compare = params.compare;
  const sameScenario = props.ist.id === props.ziel.id;

  const main = useMemo(() => evaluate(editor.doc), [editor.doc]);
  // Ist im Vergleich: eigenes, schreibgeschütztes Szenario oder derselbe Datensatz wie das Ziel (F115).
  const istDoc = useMemo<EditableScenario | null>(
    () =>
      compare && !sameScenario
        ? { input: props.ist.input, categories: props.ist.categories }
        : null,
    [compare, sameScenario, props.ist],
  );
  const istEvaluation = useMemo(
    () => (istDoc ? evaluate(istDoc) : compare ? main : null),
    [istDoc, compare, main],
  );

  const {
    mode,
    setMode,
    labels,
    setLabels,
    laneWidth,
    setLaneWidth,
    barArrangement,
    setBarArrangement,
    barOrder,
    setBarOrder,
    pxPerMinute,
    setPxPerMinute,
  } = useViewSettings(editable.id, () =>
    main.ok
      ? clamp(
          Math.round(
            (440 / axisMaximum(main.columns, editor.doc.input.taktMin)) * 100,
          ) / 100,
          MIN_SCALE,
          MAX_SCALE,
        )
      : 40,
  );
  // F96/F128, E8, E37: Filter und Suche sind Sitzungszustand und starten leer.
  const [filter, setFilter] = useState<StepFilter>(EMPTY_FILTER);
  const [optimizing, setOptimizing] = useState(false);
  const [search, setSearch] = useState("");
  // F34: Vollbild mit ausblendbaren Bedienelementen und Kennzahlen.
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const chartAreaRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [hideControls, setHideControls] = useState(false);
  const [hideKpis, setHideKpis] = useState(false);
  const [selected, setSelected] = useState<{
    side: Side;
    stepId: string;
  } | null>(null);
  const [showIssues, setShowIssues] = useState(false);
  // E56: Darstellungsregler aufklappbar unter der Ansichtsleiste.
  const [showDisplay, setShowDisplay] = useState(false);
  const displayId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [repository]);

  useEffect(() => {
    const onChange = () => {
      const active = document.fullscreenElement === fullscreenRef.current;
      setFullscreen(active);
      if (!active) {
        setHideControls(false);
        setHideKpis(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void fullscreenRef.current?.requestFullscreen();
  }

  // F104: horizontales Scrollen beider Diagramme koppeln.
  const istScroll = useRef<HTMLDivElement>(null);
  const zielScroll = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);
  function syncScroll(
    target: RefObject<HTMLDivElement | null>,
    e: UIEvent<HTMLDivElement>,
  ) {
    if (syncing.current) {
      syncing.current = false;
      return;
    }
    const other = target.current;
    if (other && other.scrollLeft !== e.currentTarget.scrollLeft) {
      syncing.current = true;
      other.scrollLeft = e.currentTarget.scrollLeft;
    }
  }

  const apply = editor.apply;
  const editSide: Side = compare || params.tab === "ziel" ? "ziel" : "ist";
  const actions: ChartActions = {
    onMoveStep: (stepId, stationId) => {
      // F61/F95: nach dem Ablegen ohne Mitarbeiter; Panel öffnen, damit direkt zugewiesen werden kann (F100).
      if (!apply({ type: "moveStep", stepId, stationId }))
        setSelected({ side: editSide, stepId });
    },
    onAssignEmployee: (stepId, employeeId) =>
      apply({ type: "assignEmployee", stepId, employeeId }),
    onAddEmployee: (stationId) => apply({ type: "addEmployee", stationId }),
    onRemoveEmployee: (employeeId) =>
      apply({ type: "removeEmployee", employeeId }),
  };

  async function duplicate() {
    const copy = duplicateScenario(
      {
        ...editable,
        input: editor.doc.input,
        categories: editor.doc.categories,
      },
      props.choices.filter((s) => s.variantId === editable.variantId),
    );
    try {
      await repository.save(copy);
      props.navigate({ ziel: copy.id, tab: "ziel" });
    } catch (error) {
      void confirm({
        title: "Duplizieren fehlgeschlagen",
        description:
          error instanceof Error ? error.message : "Bitte erneut versuchen.",
        confirmLabel: "Schließen",
        notice: true,
      });
    }
  }

  /** E43: Verteilungsvorschlag als neues Szenario neben dem Ausgangsstand. */
  async function createProposal(input: ScenarioInput, stationLabel: string) {
    const siblings = props.choices.filter(
      (s) => s.variantId === editable.variantId,
    );
    const copy = {
      ...duplicateScenario(
        { ...editable, input, categories: editor.doc.categories },
        siblings,
      ),
      name: uniqueName(
        `${editable.name} – Vorschlag ${stationLabel}`,
        siblings.map((s) => s.name),
      ),
    };
    try {
      await repository.save(copy);
      setOptimizing(false);
      props.navigate({
        ist: editable.id,
        ziel: copy.id,
        tab: "ziel",
        compare: true,
      });
    } catch (error) {
      void confirm({
        title: "Vorschlag konnte nicht angelegt werden",
        description:
          error instanceof Error ? error.message : "Bitte erneut versuchen.",
        confirmLabel: "Schließen",
        notice: true,
      });
    }
  }

  if (!main.ok || (istEvaluation && !istEvaluation.ok)) {
    const message = !main.ok
      ? main.message
      : istEvaluation && !istEvaluation.ok
        ? istEvaluation.message
        : "";
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <XCircleIcon />
          <AlertTitle>Szenario kann nicht berechnet werden</AlertTitle>
          <AlertDescription className="whitespace-pre-line">
            {message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const view = main.view;
  const kpis = view.result.kpis;
  const violations = view.result.issues.filter(
    (i) => i.severity === "violation",
  );
  const filtering = isFilterActive(filter);
  const mainColumns = applyFilter(main.columns, view.input, filter);
  const istColumns = istEvaluation?.ok
    ? applyFilter(istEvaluation.columns, istEvaluation.view.input, filter)
    : [];
  // E45: Mitarbeiteransicht als Balken je Person, Filter nach E8.
  const barsOf = (v: ScenarioView) =>
    mode === "employee"
      ? buildEmployeeBars(v.input, v.result, {
          arrangement: barArrangement,
          order: barOrder,
          filter,
        })
      : undefined;
  const mainBars = barsOf(view);
  const istBars = istEvaluation?.ok ? barsOf(istEvaluation.view) : undefined;

  // E37: Suche hebt Treffer hervor, ändert aber keine Balken.
  const query = search.trim().toLocaleLowerCase("de");
  const matches = query
    ? new Set(
        view.input.steps
          .filter(
            (s) =>
              s.id.toLocaleLowerCase("de").includes(query) ||
              s.description.toLocaleLowerCase("de").includes(query),
          )
          .map((s) => s.id),
      )
    : null;

  // F128: gefilterte Ansicht deutlich kennzeichnen und sichtbare Summe ausweisen.
  const visibleSteps = filtering
    ? view.input.steps.filter((s) =>
        matchesFilter(
          s,
          s.employeeId ? view.employees.get(s.employeeId)!.label : null,
          filter,
        ),
      )
    : view.input.steps;
  const visibleMinutes = visibleSteps.reduce((t, s) => t + s.timeMin, 0);

  // F35/F45, E18/E19: Export zeigt das bearbeitete Szenario so, wie es gerade angezeigt wird.
  const stand = `${formatDateTime(editor.updatedAt)}${
    editor.updatedByLabel ? ` von ${editor.updatedByLabel}` : ""
  }`;
  const chartExport = (): ChartExportInput => ({
    title: editable.name,
    subtitle: [
      `Variante ${editable.variantName}`,
      `Takt ${formatMinutes(editor.doc.input.taktMin)} min`,
      `Zuschlag ${formatMinutes(editor.doc.input.allowancePct)} %`,
      mode === "employee"
        ? `Mitarbeiteransicht (${barArrangement === "timed" ? "zeitlich" : "Summe"}, ${barOrder === "load" ? "nach Belegung" : "Linienreihenfolge"})`
        : "Stationsansicht",
      `Stand ${stand}`,
    ].join(" · "),
    notes: [
      kpis.incomplete &&
        `Ergebnis unvollständig: ${kpis.unassignedStepCount} Arbeitsgänge (${formatMinutes(kpis.unassignedWorkContent)} min) ohne Mitarbeiter, in keiner Zeit und Kennzahl enthalten.`,
      violations.length > 0 &&
        `Szenario ist konfliktbehaftet: ${violations.length} Vorgängerbeziehungen sind verletzt.`,
      filtering &&
        `Gefilterte Ansicht: ${visibleSteps.length} von ${view.input.steps.length} Arbeitsgängen (${formatMinutes(visibleMinutes)} min), ohne Wartezeiten.`,
    ].filter((note): note is string => !!note),
    footer: `Exportiert am ${formatDateTime(new Date().toISOString())} · NEONEX Line Balancing`,
    view,
    columns: mainColumns,
    bars: mainBars,
    mode,
    labels,
  });

  /** Backlog/F98/F125: Spurbreite und Zeitskala so wählen, dass das Diagramm das Fenster füllt. */
  function fitToWindow() {
    const area = chartAreaRef.current;
    if (!area) return;
    const sideBySide =
      compare && window.matchMedia("(min-width: 1280px)").matches;
    const perChart = sideBySide
      ? (area.clientWidth - 16) / 2
      : area.clientWidth;
    // Achse 64 px, Innenabstand 32 px, Rahmen 2 px.
    const available = perChart - 64 - 32 - 2;
    const columnsForWidth = compare
      ? [...istColumns, ...mainColumns]
      : mainColumns;
    const slotCount = comparison
      ? comparison.labels.length
      : mainColumns.length;
    const barCount = comparison?.barSlots
      ? comparison.barSlots.length
      : (mainBars?.length ?? 0);
    const needed = (w: number) => {
      if (mode === "employee") return employeeBarsWidth(barCount, w);
      const lane = w;
      const widths = new Map<string, number>();
      for (const c of columnsForWidth) {
        const key = c.station.label.toLocaleLowerCase("de");
        widths.set(
          key,
          Math.max(widths.get(key) ?? 0, stationColumnWidth(c, lane)),
        );
      }
      const total = [...widths.values()].reduce((t, v) => t + v, 0);
      const missing = Math.max(0, slotCount - widths.size) * 64;
      return total + missing + 24 * Math.max(0, slotCount - 1);
    };
    let low = 14;
    // E45: Mitarbeiterbalken bleiben bei wenigen Mitarbeitern lesbar schmal.
    let high = mode === "employee" ? MAX_FIT_BAR_WIDTH : MAX_LANE_WIDTH;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (needed(mid) <= available) low = mid;
      else high = mid - 1;
    }
    setLaneWidth(low);

    const maximum = comparison
      ? comparison.axis
      : mainBars
        ? barsMaximum(mainBars, view.input.taktMin)
        : axisMaximum(mainColumns, view.input.taktMin);
    const top = area.getBoundingClientRect().top;
    // Platz für Fußzeile, Legende und Abstand unterhalb des Diagramms.
    // Auch bei vielen Bedienelementen auf kleinen Fenstern lesbare Balken behalten.
    const availableHeight = Math.max(
      240,
      // Fuß mit Bezeichnungen unter Spuren bzw. Balken.
      window.innerHeight - top - 140,
    );
    setPxPerMinute(
      clamp(
        Math.floor(((availableHeight - 28) / (maximum * 1.04)) * 100) / 100,
        MIN_SCALE,
        MAX_SCALE,
      ),
    );
  }

  // Vergleich: gemeinsame Stationsfolge, Spaltenbreiten und Skala (F111, F112).
  const comparison =
    compare && istEvaluation?.ok
      ? (() => {
          const istInput = istEvaluation.view.input;
          const zielInput = view.input;
          const widths = new Map<string, number>();
          for (const column of [...istColumns, ...mainColumns]) {
            const key = column.station.label.toLocaleLowerCase("de");
            widths.set(
              key,
              Math.max(
                widths.get(key) ?? 0,
                stationColumnWidth(column, laneWidth),
              ),
            );
          }
          return {
            ist: istEvaluation,
            // Stationsfilter gilt auch für die gemeinsame Stationsfolge.
            labels: alignedStationLabels(istInput, zielInput).filter(
              (label) =>
                filter.stationIds.size === 0 ||
                [...filter.stationIds].some(
                  (id) =>
                    view.stations.get(id)?.label.toLocaleLowerCase("de") ===
                    label.toLocaleLowerCase("de"),
                ),
            ),
            widths,
            // E45: Mitarbeiter über ihre Bezeichnung abgeglichen, fehlende als Leerplatz.
            barSlots:
              istBars && mainBars
                ? alignBarSlots([istBars, mainBars], barOrder)
                : undefined,
            axis:
              istBars && mainBars
                ? Math.max(
                    barsMaximum(istBars, istInput.taktMin),
                    barsMaximum(mainBars, zielInput.taktMin),
                  )
                : Math.max(
                    axisMaximum(istColumns, istInput.taktMin),
                    axisMaximum(mainColumns, zielInput.taktMin),
                  ),
            moved: sameScenario
              ? new Set<string>()
              : movedStepIds(istInput, zielInput),
          };
        })()
      : null;

  const chartProps = {
    mode,
    laneWidth,
    pxPerMinute,
    labels,
    highlightStepIds: matches,
  };
  const panelView =
    selected?.side === "ist" && comparison && !sameScenario
      ? comparison.ist.view
      : view;
  const panelReadOnly = selected?.side === "ist" && compare && !sameScenario;

  // E56: Ebene 3 (Ergebnis). Takt und Zuschlag stehen bei den Kennzahlen; im Vergleich unter
  // der Vergleichstabelle für das Ziel, weil nur das Ziel bearbeitet wird (F118).
  const showIssuesPanel = hideControls ? undefined : () => setShowIssues(true);
  const assignHint =
    "Schraffiert dargestellt; zuordnen per Klick auf den Arbeitsgang.";

  return (
    <div
      ref={fullscreenRef}
      className={`flex flex-col gap-3 px-4 pb-4 sm:px-6 ${
        fullscreen ? "h-screen overflow-auto bg-background" : ""
      }`}
    >
      {/* E56: Ebene 2 – gemeinsamer Szenariokopf, bleibt beim Scrollen stehen. */}
      <ScenarioHeader
        name={editable.name}
        variantName={editable.variantName}
        changed={`zuletzt geändert ${stand}`}
        origin={
          editable.copiedFrom
            ? `Kopie von ${editable.copiedFrom}`
            : `aus ${editable.sourceFilename}`
        }
        saveStatus={editor.saveStatus}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={editor.undo}
        onRedo={editor.redo}
        fullscreen={fullscreen}
        compact={fullscreen && hideControls}
        actions={
          fullscreen ? (
            // U15: Vollbild-Schalter im Kopf statt schwebend über den Knöpfen.
            <>
              <Button
                variant={hideKpis ? "outline" : "secondary"}
                size="sm"
                onClick={() => setHideKpis((v) => !v)}
                aria-pressed={!hideKpis}
              >
                Kennzahlen
              </Button>
              <Button
                variant={hideControls ? "outline" : "secondary"}
                size="sm"
                onClick={() => setHideControls((v) => !v)}
                aria-pressed={!hideControls}
              >
                Bedienelemente
              </Button>
              {hideControls && (
                <Button variant="outline" size="sm" onClick={fitToWindow}>
                  <Maximize2Icon data-icon="inline-start" />
                  Anpassen
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={toggleFullscreen}>
                <Minimize2Icon data-icon="inline-start" />
                Vollbild beenden
              </Button>
            </>
          ) : (
            <>
              {/* E56: einzige hervorgehobene Aktion; legt ein neues Szenario an (E43). */}
              <Button
                onClick={() => setOptimizing(true)}
                title="Arbeitsgänge einer Station automatisch verteilen; Ergebnis als neues Szenario"
              >
                <WandSparklesIcon data-icon="inline-start" />
                Verteilung vorschlagen
              </Button>
              <ExportMenu
                view={view}
                scenarioName={editable.name}
                stand={stand}
                chart={chartExport}
              />
            </>
          )
        }
        context={
          <ScenarioBar
            choices={props.choices}
            istId={props.ist.id}
            zielId={props.ziel.id}
            tab={params.tab}
            compare={compare}
            // E55: Ein Reiter beendet den Vergleich; vorher blieb der Klick ohne sichtbare Wirkung.
            onTab={(tab) => props.navigate({ tab, compare: false })}
            onSelect={(side, id) =>
              props.navigate(side === "ist" ? { ist: id } : { ziel: id })
            }
            onDuplicate={duplicate}
            onToggleCompare={() => props.navigate({ compare: !compare })}
          />
        }
      />

      {!hideKpis &&
        (comparison ? (
          <KpiComparison
            ist={comparison.ist.view}
            ziel={view}
            movedCount={comparison.moved.size}
            footer={
              <ResultStatus
                view={view}
                inline
                onShowIssues={showIssuesPanel}
                leading={
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Ziel rechnet mit
                    </span>
                    <NumberSetting
                      label="Takt Ziel [min]"
                      value={editor.doc.input.taktMin}
                      onCommit={(taktMin) =>
                        apply({ type: "setTakt", taktMin })
                      }
                      disabled={readOnly}
                    />
                    <NumberSetting
                      label="Zuschlag Ziel [%]"
                      value={editor.doc.input.allowancePct}
                      onCommit={(allowancePct) =>
                        apply({ type: "setAllowance", allowancePct })
                      }
                      disabled={readOnly}
                    />
                  </span>
                }
              />
            }
          />
        ) : (
          <KpiBar
            view={view}
            onApply={apply}
            readOnly={readOnly}
            onShowIssues={showIssuesPanel}
            assignHint={assignHint}
          />
        ))}
      {/* Ohne Kennzahlen (Vollbild) bleibt der Hinweis auf unvollständige Werte sichtbar (F117). */}
      {hideKpis && kpis.incomplete && !compare && (
        <ResultStatus view={view} showIncomplete assignHint={assignHint} />
      )}

      {compare && sameScenario && (
        <Alert>
          <InfoIcon />
          <AlertTitle>Ist und Ziel sind dasselbe Szenario</AlertTitle>
          <AlertDescription>
            Änderungen am Ziel wirken auf denselben Datensatz und erscheinen
            deshalb auch im Ist. Für einen echten Vorher-Nachher-Vergleich
            zuerst „Duplizieren“.
          </AlertDescription>
        </Alert>
      )}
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

      {/* E56: Ebene 4 – nur Schalter dieser Ansicht; Darstellung aufklappbar. */}
      {!hideControls && (
        <div className="flex flex-col rounded-lg border bg-white px-3 py-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ToggleGroup
              variant="outline"
              spacing={0}
              value={[mode]}
              onValueChange={(value) =>
                value[0] && setMode(value[0] as ChartMode)
              }
              aria-label="Ansicht"
            >
              <ToggleGroupItem value="station">Stationen</ToggleGroupItem>
              <ToggleGroupItem value="employee">Mitarbeiter</ToggleGroupItem>
            </ToggleGroup>
            <span className="h-6 w-px bg-border" aria-hidden />
            <FilterBar
              view={view}
              filter={filter}
              onFilter={setFilter}
              search={search}
              onSearch={setSearch}
              matchCount={matches ? matches.size : null}
              embedded
            />
            <div className="ml-auto flex flex-wrap gap-2">
              <Button
                variant={showDisplay ? "secondary" : "outline"}
                onClick={() => setShowDisplay((v) => !v)}
                aria-expanded={showDisplay}
                aria-controls={displayId}
                title="Beschriftung, Breite, Zeitskala und Balkenaufbau"
              >
                <SlidersHorizontalIcon data-icon="inline-start" />
                Darstellung
                <ChevronDownIcon
                  data-icon="inline-end"
                  className={showDisplay ? "rotate-180" : ""}
                />
              </Button>
              <Button
                variant="outline"
                onClick={fitToWindow}
                title="Spurbreite und Zeitskala so wählen, dass das Diagramm das Fenster füllt"
              >
                <Maximize2Icon data-icon="inline-start" />
                An Fenster anpassen
              </Button>
              {!fullscreen && (
                <Button variant="outline" onClick={toggleFullscreen}>
                  <ExpandIcon data-icon="inline-start" />
                  Vollbild
                </Button>
              )}
            </div>
          </div>
          {showDisplay && (
            <div
              id={displayId}
              role="group"
              aria-label="Darstellung"
              className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-2"
            >
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Beschriftung</span>
                <ToggleGroup
                  variant="outline"
                  size="sm"
                  spacing={0}
                  multiple
                  value={LABEL_KEYS.filter((key) => labels[key])}
                  onValueChange={(value) =>
                    setLabels({
                      id: value.includes("id"),
                      description: value.includes("description"),
                      duration: value.includes("duration"),
                    })
                  }
                  aria-label="Segmentbeschriftung"
                >
                  <ToggleGroupItem value="id">ID</ToggleGroupItem>
                  <ToggleGroupItem value="description">Text</ToggleGroupItem>
                  <ToggleGroupItem value="duration">Dauer</ToggleGroupItem>
                </ToggleGroup>
              </div>
              <ScaleSlider
                label="Breite"
                value={laneWidth}
                min={MIN_LANE_WIDTH}
                max={MAX_LANE_WIDTH}
                unit="px"
                onChange={setLaneWidth}
              />
              <ScaleSlider
                label="Zeitskala"
                value={pxPerMinute}
                min={MIN_SCALE}
                max={MAX_SCALE}
                decimals={2}
                unit="px/min"
                onChange={setPxPerMinute}
              />
              {mode === "employee" && (
                <>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Balken</span>
                    <ToggleGroup
                      variant="outline"
                      size="sm"
                      spacing={0}
                      value={[barArrangement]}
                      onValueChange={(value) =>
                        value[0] &&
                        setBarArrangement(value[0] as BarArrangement)
                      }
                      aria-label="Balkenaufbau"
                    >
                      <ToggleGroupItem
                        value="stacked"
                        title="Arbeitsgänge lückenlos je Station, oben Wartezeit und Zuschlag"
                      >
                        Summe
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="timed"
                        title="Arbeitsgänge an ihrer Startzeit, Wartezeit davor"
                      >
                        Zeitlich
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Reihenfolge</span>
                    <ToggleGroup
                      variant="outline"
                      size="sm"
                      spacing={0}
                      value={[barOrder]}
                      onValueChange={(value) =>
                        value[0] && setBarOrder(value[0] as BarOrder)
                      }
                      aria-label="Reihenfolge"
                    >
                      <ToggleGroupItem
                        value="line"
                        title="MA 1, MA 2 … entlang der Linie"
                      >
                        Linie
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="load"
                        title="Höchste Belegung zuerst"
                      >
                        Belegung
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* E56: Hinweise rechts im Seitenpanel statt als Liste über dem Diagramm (F15). */}
      <Sheet open={showIssues} onOpenChange={setShowIssues}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Hinweise ({view.result.issues.length})</SheetTitle>
            <SheetDescription>
              {compare ? "Ziel-Szenario. " : ""}Verletzungen zuerst, dann
              Warnungen. Ein Klick öffnet den Arbeitsgang.
            </SheetDescription>
          </SheetHeader>
          <div className="px-4">
            <IssuesList
              view={view}
              onSelectStep={(stepId) => {
                setShowIssues(false);
                setSelected({ side: editSide, stepId });
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      {filtering && (
        <Alert className="border-nx-blue/30 bg-nx-blue/5">
          <FilterIcon />
          <AlertTitle>
            Gefilterte Ansicht: {visibleSteps.length} von{" "}
            {view.input.steps.length} Arbeitsgängen (
            {formatMinutes(visibleMinutes)} min)
          </AlertTitle>
          <AlertDescription>
            Balken zeigen nur die gefilterten Arbeitsgänge, lückenlos gestapelt
            und ohne Wartezeiten. Alle Kennzahlen beziehen sich weiterhin auf
            das gesamte Szenario.
          </AlertDescription>
        </Alert>
      )}

      <div ref={chartAreaRef} className="flex flex-col gap-4">
        <InitialChartFit areaRef={chartAreaRef} onFit={fitToWindow} />
        {comparison ? (
          <div className="grid gap-4 xl:grid-cols-2">
            <section aria-label="Ist" className="flex min-w-0 flex-col gap-1.5">
              <h2 className="text-sm font-semibold">
                Ist: {props.ist.name}
                <span className="ml-2 font-normal text-muted-foreground">
                  schreibgeschützt
                </span>
              </h2>
              <YamazumiChart
                {...chartProps}
                view={comparison.ist.view}
                columns={istColumns}
                bars={istBars}
                barSlots={comparison.barSlots}
                stationLabels={comparison.labels}
                slotWidths={comparison.widths}
                axisMaximum={comparison.axis}
                scrollRef={istScroll}
                onScroll={(e) => syncScroll(zielScroll, e)}
                selectedStepId={selected?.stepId ?? null}
                onSelectStep={(stepId) => setSelected({ side: "ist", stepId })}
              />
            </section>
            <section
              aria-label="Ziel"
              className="flex min-w-0 flex-col gap-1.5"
            >
              <h2 className="text-sm font-semibold">Ziel: {props.ziel.name}</h2>
              <YamazumiChart
                {...chartProps}
                view={view}
                columns={mainColumns}
                bars={mainBars}
                barSlots={comparison.barSlots}
                stationLabels={comparison.labels}
                slotWidths={comparison.widths}
                axisMaximum={comparison.axis}
                scrollRef={zielScroll}
                onScroll={(e) => syncScroll(istScroll, e)}
                movedStepIds={comparison.moved}
                selectedStepId={selected?.stepId ?? null}
                onSelectStep={(stepId) => setSelected({ side: "ziel", stepId })}
                actions={readOnly ? undefined : actions}
              />
            </section>
          </div>
        ) : (
          <YamazumiChart
            {...chartProps}
            view={view}
            columns={mainColumns}
            bars={mainBars}
            selectedStepId={selected?.stepId ?? null}
            onSelectStep={(stepId) => setSelected({ side: editSide, stepId })}
            actions={readOnly ? undefined : actions}
          />
        )}
      </div>

      <Legend
        categories={editor.doc.categories}
        onApply={readOnly ? undefined : apply}
        showMoved={!!comparison}
      />

      {optimizing && (
        <OptimizeSheet
          open
          onOpenChange={setOptimizing}
          input={editor.doc.input}
          onCreate={createProposal}
        />
      )}

      {selected && panelView.steps.has(selected.stepId) && (
        <DetailPanel
          key={`${selected.side}:${selected.stepId}`}
          view={panelView}
          stepId={selected.stepId}
          context={
            compare ? (selected.side === "ist" ? "Ist" : "Ziel") : undefined
          }
          onClose={() => setSelected(null)}
          onSelectStep={(stepId) =>
            setSelected({ side: selected.side, stepId })
          }
          onApply={panelReadOnly || readOnly ? undefined : apply}
        />
      )}
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
