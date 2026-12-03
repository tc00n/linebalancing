"use client";

import { XIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
  buildDependencyGraph,
  predecessorCheck,
  type DependencyGraph,
} from "@/domain/model/dependencyGraph";
import { sortStations } from "@/domain/model/stationOrder";
import type { Operation } from "@/domain/ops/operations";
import type { ScenarioView } from "@/features/workspace/scenario-view";

interface Edge {
  readonly from: string;
  readonly to: string;
}

interface Wire extends Edge {
  readonly d: string;
  readonly redundant: boolean;
}

/**
 * Grafische Pflege der Vorgänger je Station (E54, F144): Stufen als Spalten von
 * links (sofort startbar) nach rechts, Pfeile = „muss vorher fertig sein“.
 * Karte anklicken, dann die Karten anklicken, die unmittelbar vorher fertig
 * sein müssen. Jede Änderung läuft über `setPredecessors` und ist damit
 * gespeichert und rückgängig zu machen wie in Diagramm und Tabelle.
 */
export function DependencyBoard(props: {
  view: ScenarioView;
  stationId: string;
  onStation: (stationId: string) => void;
  onApply: (op: Operation) => string | null;
  readOnly: boolean;
}) {
  const { view, stationId, onApply, readOnly } = props;
  const stations = useMemo(
    () => sortStations(view.input.stations),
    [view.input.stations],
  );
  const graph = useMemo(
    () => buildDependencyGraph(view.input.steps, stationId),
    [view.input.steps, stationId],
  );
  const [focus, setFocus] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // Fokus gilt nur, solange der Arbeitsgang an dieser Station liegt.
  const editing = focus && graph.predecessors.has(focus) ? focus : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocus(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const columns = useMemo(() => orderColumns(graph), [graph]);
  const arrowsByStation = useMemo(() => {
    const counts = new Map<string, number>();
    for (const station of stations) {
      const g = buildDependencyGraph(view.input.steps, station.id);
      counts.set(
        station.id,
        [...g.predecessors.values()].reduce((n, p) => n + p.length, 0),
      );
    }
    return counts;
  }, [stations, view.input.steps]);
  const arrowCount = arrowsByStation.get(stationId) ?? 0;

  function setPredecessorList(stepId: string, ids: readonly string[]) {
    // Fehler zeigt der Arbeitsbereich wie in Diagramm und Tabelle an.
    onApply({ type: "setPredecessors", stepId, predecessorIds: ids });
  }

  function onCard(id: string) {
    setMessage(null);
    if (!editing || readOnly) {
      setFocus(editing === id ? null : id);
      return;
    }
    if (id === editing) {
      setFocus(null);
      return;
    }
    const step = view.steps.get(editing)!;
    if (step.predecessorIds.includes(id)) {
      setPredecessorList(
        editing,
        step.predecessorIds.filter((p) => p !== id),
      );
      return;
    }
    if (predecessorCheck(graph, editing, id) === "cycle") {
      setMessage(
        `Geht nicht: ${id} kommt bereits nach ${editing}. Das wäre ein Kreis.`,
      );
      return;
    }
    setPredecessorList(editing, [...step.predecessorIds, id]);
  }

  // Pfeile nach dem Rendern aus den Kartenpositionen berechnen.
  const boardRef = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<{
    width: number;
    height: number;
    list: Wire[];
  }>({ width: 0, height: 0, list: [] });
  const measure = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const origin = board.getBoundingClientRect();
    const rect = new Map<string, DOMRect>();
    board
      .querySelectorAll<HTMLElement>("[data-step-id]")
      .forEach((el) =>
        rect.set(el.dataset.stepId!, el.getBoundingClientRect()),
      );
    const redundant = new Set(graph.redundant.map((r) => `${r.from}→${r.to}`));
    const edges: Edge[] = [];
    for (const [to, preds] of graph.predecessors) {
      for (const from of preds) {
        if (rect.has(from) && rect.has(to)) edges.push({ from, to });
      }
    }
    const mid = (id: string) => rect.get(id)!.top + rect.get(id)!.height / 2;
    const left = (id: string) => rect.get(id)!.left;
    // Mehrere Pfeile an einer Kartenseite über die Höhe verteilen. Sonst liegen
    // Pfeile über mehrere Stufen (überflüssige immer) auf anderen Pfeilen.
    const ports = (side: keyof Edge, order: (a: Edge, b: Edge) => number) => {
      const bySide = new Map<string, Edge[]>();
      for (const e of edges) {
        bySide.set(e[side], [...(bySide.get(e[side]) ?? []), e]);
      }
      const y = new Map<Edge, number>();
      for (const [id, list] of bySide) {
        const r = rect.get(id)!;
        list
          .sort(order)
          .forEach((e, i) =>
            y.set(
              e,
              r.top + (r.height * (i + 1)) / (list.length + 1) - origin.top,
            ),
          );
      }
      return y;
    };
    // Weiter entfernte Karten oben, damit sich die Pfeile nicht kreuzen.
    const outY = ports(
      "from",
      (a, b) => mid(a.to) - mid(b.to) || left(b.to) - left(a.to),
    );
    const inY = ports(
      "to",
      (a, b) => mid(a.from) - mid(b.from) || left(a.from) - left(b.from),
    );
    const list: Wire[] = edges.map((e) => {
      const x1 = rect.get(e.from)!.right - origin.left;
      const y1 = outY.get(e)!;
      const x2 = rect.get(e.to)!.left - origin.left - 2;
      const y2 = inY.get(e)!;
      const dx = Math.max(28, (x2 - x1) / 2);
      return {
        ...e,
        d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`,
        redundant: redundant.has(`${e.from}→${e.to}`),
      };
    });
    setWires({ width: board.scrollWidth, height: board.scrollHeight, list });
  }, [graph]);
  useLayoutEffect(() => {
    measure();
  }, [measure, columns, editing]);
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(board);
    return () => observer.disconnect();
  }, [measure]);

  const lit = editing ?? hover;
  const focusStep = editing ? view.steps.get(editing)! : null;

  return (
    <div className="flex flex-col gap-3">
      {/* E56: klebt unter dem Szenariokopf (`scenario-header.tsx` setzt die Variable). */}
      <div className="sticky top-[var(--scenario-header-bottom,0px)] z-10 flex flex-col gap-2 border-b bg-background py-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <nav aria-label="Station" className="flex flex-wrap gap-1">
            {stations.map((station) => {
              const n = arrowsByStation.get(station.id) ?? 0;
              const current = station.id === stationId;
              return (
                <button
                  key={station.id}
                  type="button"
                  aria-current={current ? "true" : undefined}
                  onClick={() => {
                    setFocus(null);
                    setMessage(null);
                    props.onStation(station.id);
                  }}
                  className={`inline-flex items-baseline gap-1.5 rounded-md border px-2.5 py-1 text-sm font-semibold ${
                    current
                      ? "border-nx-blue bg-nx-blue text-white"
                      : "bg-card hover:border-nx-blue"
                  }`}
                >
                  {station.label}
                  {n > 0 && (
                    <span
                      className={`text-xs font-normal ${current ? "text-white/80" : "text-muted-foreground"}`}
                    >
                      {n} →
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <dl
            className="flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums"
            aria-live="polite"
          >
            <Stat value={graph.stepIds.length} label="Arbeitsgänge" />
            <Stat value={arrowCount} label="Pfeile" />
            <Stat value={columns.length} label="Stufen" />
            <Stat value={graph.independent.size} label="unabhängig" />
            {graph.redundant.length > 0 && (
              <Stat value={graph.redundant.length} label="überflüssig" warn />
            )}
          </dl>
          {graph.redundant.length > 0 && !readOnly && (
            <Button
              variant="outline"
              size="sm"
              className="ml-auto border-nx-red text-nx-red"
              onClick={() => {
                setFocus(null);
                onApply({ type: "removeRedundantPredecessors", stationId });
              }}
            >
              Überflüssige Pfeile entfernen ({graph.redundant.length})
            </Button>
          )}
        </div>

        {focusStep && !readOnly && (
          <div className="flex flex-col gap-2 rounded-lg border border-nx-blue bg-secondary px-3 py-2">
            <p className="text-sm">
              Was muss fertig sein, bevor{" "}
              <b className="font-semibold">
                {focusStep.id} · {focusStep.description}
              </b>{" "}
              beginnen kann?
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {graph.predecessors.get(focusStep.id)!.length === 0 && (
                <span className="text-xs text-muted-foreground">
                  Noch kein Vorgänger an dieser Station: kann sofort starten.
                  Karten unten anklicken, um Vorgänger hinzuzufügen.
                </span>
              )}
              {graph.predecessors.get(focusStep.id)!.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-label={`Vorgänger ${p} entfernen`}
                  className="inline-flex max-w-full items-center gap-1 rounded-md border bg-card px-2 py-0.5 text-xs hover:border-nx-red"
                  onClick={() =>
                    setPredecessorList(
                      focusStep.id,
                      focusStep.predecessorIds.filter((x) => x !== p),
                    )
                  }
                >
                  <span className="truncate">
                    {p} · {view.steps.get(p)!.description}
                  </span>
                  <XIcon className="size-3 shrink-0" />
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {graph.successors.get(focusStep.id)!.length
                  ? `Danach kommt: ${graph.successors.get(focusStep.id)!.join(", ")}`
                  : "Keine Karte wartet bisher auf diese."}
              </span>
              <Button
                size="sm"
                className="ml-auto"
                onClick={() => setFocus(null)}
              >
                Fertig
              </Button>
            </div>
          </div>
        )}
        {message && (
          <p role="alert" className="text-sm text-destructive">
            {message}
          </p>
        )}
      </div>

      <div className="overflow-auto rounded-lg border bg-muted/40 [background-image:radial-gradient(var(--nx-steel)_1px,transparent_1.2px)] [background-size:18px_18px]">
        <div
          ref={boardRef}
          className="relative inline-block min-w-full p-4"
          aria-label={`Abhängigkeiten ${view.stations.get(stationId)?.label ?? ""}`}
        >
          <svg
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            width={wires.width}
            height={wires.height}
          >
            <defs>
              {(
                [
                  ["dep-h", "var(--nx-steel-dark)"],
                  ["dep-hh", "var(--nx-blue)"],
                  ["dep-hr", "var(--nx-red)"],
                ] as const
              ).map(([id, color]) => (
                <marker
                  key={id}
                  id={id}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M0,0 L10,5 L0,10 z" fill={color} />
                </marker>
              ))}
            </defs>
            {wires.list.map((w) => {
              const related = !!lit && (w.from === lit || w.to === lit);
              const dim = !!lit && !related;
              return (
                <path
                  key={`${w.from}→${w.to}`}
                  d={w.d}
                  data-wire={`${w.from}→${w.to}`}
                  fill="none"
                  stroke={
                    related
                      ? "var(--nx-blue)"
                      : w.redundant
                        ? "var(--nx-red)"
                        : "var(--nx-steel-dark)"
                  }
                  strokeWidth={related ? 2.4 : 1.6}
                  strokeDasharray={w.redundant && !related ? "5 4" : undefined}
                  opacity={dim ? 0.18 : 1}
                  markerEnd={`url(#${related ? "dep-hh" : w.redundant ? "dep-hr" : "dep-h"})`}
                />
              );
            })}
          </svg>
          <div className="relative flex items-start gap-16">
            {columns.map((ids, k) => (
              <section key={k} className="flex w-60 flex-none flex-col gap-2.5">
                <h2 className="flex flex-col">
                  <span className="text-lg font-bold">Stufe {k + 1}</span>
                  <span className="text-xs text-muted-foreground">
                    {[
                      k === 0 && "sofort startbar",
                      `${ids.length} ${ids.length === 1 ? "Arbeitsgang" : "Arbeitsgänge"}`,
                      k > 0 && ids.length > 1 && "parallel möglich",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </h2>
                {ids.map((id) => (
                  <StepCard
                    key={id}
                    id={id}
                    view={view}
                    graph={graph}
                    editing={readOnly ? null : editing}
                    selected={editing === id}
                    onClick={() => onCard(id)}
                    onHover={setHover}
                  />
                ))}
              </section>
            ))}
            {columns.length === 0 && (
              <p className="text-sm text-muted-foreground">
                An dieser Station gibt es keine Arbeitsgänge.
              </p>
            )}
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block w-6 border-t-2 border-nx-steel-dark" />
          muss vorher fertig sein
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block w-6 border-t-2 border-dashed border-nx-red" />
          überflüssig, gilt schon über einen Umweg
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-3.5 rounded-sm border-[1.5px] border-dashed border-nx-steel-dark" />
          unabhängig, kann jederzeit eingeschoben werden
        </span>
        <span>
          Gleiche Spalte = kann parallel laufen. Nur Vorgänger dieser Station;
          Esc beendet die Auswahl.
        </span>
      </footer>
    </div>
  );
}

function Stat(props: { value: number; label: string; warn?: boolean }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="sr-only">{props.label}</dt>
      <dd
        className={`text-xl font-bold ${props.warn ? "text-nx-red" : "text-nx-blue"}`}
      >
        {props.value}
      </dd>
      <span className="text-xs text-muted-foreground" aria-hidden>
        {props.label}
      </span>
    </div>
  );
}

function StepCard(props: {
  id: string;
  view: ScenarioView;
  graph: DependencyGraph;
  /** Arbeitsgang, dessen Vorgänger gerade gesetzt werden; null = keine Bearbeitung. */
  editing: string | null;
  selected: boolean;
  onClick: () => void;
  onHover: (id: string | null) => void;
}) {
  const { id, view, graph, editing } = props;
  const step = view.steps.get(id)!;
  const employee = step.employeeId
    ? view.employees.get(step.employeeId)?.label
    : null;
  const preds = graph.predecessors.get(id)!.length;
  const succs = graph.successors.get(id)!.length;
  const external = graph.externalPredecessors.get(id)!;
  const partners = step.groupId
    ? view.input.steps
        .filter((s) => s.groupId === step.groupId && s.id !== id)
        .map((s) => s.id)
    : [];

  let tag = "";
  let tone = "";
  let disabled = false;
  if (editing) {
    if (props.selected) {
      tag = "wird bearbeitet";
      tone = "border-nx-blue ring-2 ring-nx-blue";
    } else if (view.steps.get(editing)!.predecessorIds.includes(id)) {
      tag = "✓ vorher fertig";
      tone = "border-nx-blue bg-secondary";
    } else if (graph.descendants.get(editing)!.has(id)) {
      tag = "kommt danach";
      tone = "opacity-45";
      disabled = true;
    } else {
      tag = "+ als Vorgänger";
    }
  } else if (graph.independent.has(id)) {
    tag = "unabhängig";
    tone = "border-dashed border-nx-steel-dark";
  } else if (preds || succs) {
    tag = `${preds} vorher · ${succs} danach`;
  }

  return (
    <button
      type="button"
      data-step-id={id}
      aria-label={`${id}: ${step.description}. ${tag}`}
      aria-pressed={props.selected}
      aria-disabled={disabled || undefined}
      onClick={props.onClick}
      onMouseEnter={() => props.onHover(id)}
      onMouseLeave={() => props.onHover(null)}
      className={`grid gap-1 rounded-md border bg-card px-2.5 py-2 text-left shadow-nx-sm transition-colors hover:border-nx-blue focus-visible:outline-2 focus-visible:outline-nx-blue ${tone} ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-xs font-medium">{id}</span>
        <span className="text-[11px] text-muted-foreground">
          {employee ??
            (step.timeKind === "process" ? "Prozesszeit" : "ohne Mitarbeiter")}
        </span>
      </span>
      <span className="text-[13px] leading-snug">{step.description}</span>
      {partners.length > 0 && (
        <span className="text-[11px] text-muted-foreground">
          gemeinsam mit {partners.join(", ")}
        </span>
      )}
      {external.length > 0 && (
        <span className="text-[11px] text-muted-foreground">
          Vorgänger anderer Station: {external.join(", ")}
        </span>
      )}
      {tag && (
        <span className="justify-self-start rounded-sm bg-secondary px-1.5 text-[11px] text-muted-foreground tabular-nums">
          {tag}
        </span>
      )}
    </button>
  );
}

/**
 * Spalten je Stufe. Ab Stufe 2 nach der mittleren Position der Vorgänger
 * sortiert, damit sich die Pfeile möglichst wenig kreuzen; in Stufe 1 stehen
 * unabhängige Arbeitsgänge am Ende.
 */
function orderColumns(graph: DependencyGraph): string[][] {
  const position = new Map<string, number>();
  const order = new Map(graph.stepIds.map((id, i) => [id, i]));
  return graph.levels.map((ids, k) => {
    const sorted = [...ids].sort((a, b) => {
      if (k === 0) {
        const ia = graph.independent.has(a) ? 1 : 0;
        const ib = graph.independent.has(b) ? 1 : 0;
        return ia - ib || order.get(a)! - order.get(b)!;
      }
      const bary = (id: string) => {
        const preds = graph.predecessors.get(id)!;
        return (
          preds.reduce((s, p) => s + (position.get(p) ?? 0), 0) / preds.length
        );
      };
      return bary(a) - bary(b) || order.get(a)! - order.get(b)!;
    });
    sorted.forEach((id, i) => position.set(id, i));
    return sorted;
  });
}
