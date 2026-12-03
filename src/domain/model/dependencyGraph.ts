import { compareSteps } from "./stepOrder";
import type { Step } from "./types";

/**
 * Abhängigkeitsgraph einer Station für die grafische Pflege der Vorgänger
 * (E54, F144). Betrachtet werden nur Vorgänger derselben Station, denn nur sie
 * sind zeitlich wirksam (E1a); Vorgänger anderer Stationen werden getrennt
 * genannt und nie verändert.
 */
export interface DependencyGraph {
  /** Arbeitsgänge der Station in fester Ordnung (compareSteps). */
  readonly stepIds: readonly string[];
  /** Direkte Vorgänger derselben Station. */
  readonly predecessors: ReadonlyMap<string, readonly string[]>;
  /** Direkte Nachfolger derselben Station. */
  readonly successors: ReadonlyMap<string, readonly string[]>;
  /** Vorgänger an anderen Stationen (nur zur Anzeige). */
  readonly externalPredecessors: ReadonlyMap<string, readonly string[]>;
  /** Stufe = Länge des längsten Vorgängerpfads; 0 = sofort startbar. */
  readonly level: ReadonlyMap<string, number>;
  /** Arbeitsgänge je Stufe, innerhalb der Stufe nach compareSteps. */
  readonly levels: readonly (readonly string[])[];
  /** Alle Vorgänger, auch über Umwege. */
  readonly ancestors: ReadonlyMap<string, ReadonlySet<string>>;
  /** Alle Nachfolger, auch über Umwege. */
  readonly descendants: ReadonlyMap<string, ReadonlySet<string>>;
  /**
   * Überflüssige Pfeile: `from` ist schon Vorfahre eines anderen direkten
   * Vorgängers von `to`; die Beziehung gilt also bereits über einen Umweg.
   */
  readonly redundant: readonly { readonly from: string; readonly to: string }[];
  /**
   * Ohne Vorgänger und Nachfolger, sobald die Station überhaupt Pfeile hat;
   * kann jederzeit eingeschoben werden.
   */
  readonly independent: ReadonlySet<string>;
}

type GraphStep = Pick<Step, "id" | "sequence" | "stationId" | "predecessorIds">;

export function buildDependencyGraph(
  steps: readonly GraphStep[],
  stationId: string,
): DependencyGraph {
  const own = steps.filter((s) => s.stationId === stationId).sort(compareSteps);
  const ids = new Set(own.map((s) => s.id));
  const stationOf = new Map(steps.map((s) => [s.id, s.stationId]));

  const predecessors = new Map<string, string[]>();
  const external = new Map<string, string[]>();
  const successors = new Map<string, string[]>(own.map((s) => [s.id, []]));
  for (const step of own) {
    const inside = step.predecessorIds.filter(
      (p) => ids.has(p) && p !== step.id,
    );
    predecessors.set(step.id, inside);
    external.set(
      step.id,
      step.predecessorIds.filter(
        (p) => stationOf.has(p) && stationOf.get(p) !== stationId,
      ),
    );
    for (const p of inside) successors.get(p)!.push(step.id);
  }

  // Altbestände können Kreise enthalten; Rückkanten zählen dann nicht.
  const level = new Map<string, number>();
  const busy = new Set<string>();
  const levelOf = (id: string): number => {
    const known = level.get(id);
    if (known !== undefined) return known;
    if (busy.has(id)) return -1;
    busy.add(id);
    const value = Math.max(-1, ...predecessors.get(id)!.map(levelOf)) + 1;
    busy.delete(id);
    level.set(id, value);
    return value;
  };
  own.forEach((s) => levelOf(s.id));

  const levels: string[][] = [];
  for (const step of own) {
    const l = level.get(step.id)!;
    (levels[l] ??= []).push(step.id);
  }

  const closure = (next: ReadonlyMap<string, readonly string[]>) => {
    const result = new Map<string, Set<string>>();
    for (const step of own) {
      const seen = new Set<string>();
      const stack = [...next.get(step.id)!];
      while (stack.length) {
        const id = stack.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        stack.push(...next.get(id)!);
      }
      seen.delete(step.id);
      result.set(step.id, seen);
    }
    return result;
  };
  const ancestors = closure(predecessors);
  const descendants = closure(successors);

  const redundant: { from: string; to: string }[] = [];
  for (const step of own) {
    const direct = predecessors.get(step.id)!;
    for (const from of direct) {
      const viaOther = direct.some(
        (q) =>
          q !== from &&
          ancestors.get(q)!.has(from) &&
          !ancestors.get(from)!.has(q),
      );
      if (viaOther) redundant.push({ from, to: step.id });
    }
  }

  const hasEdges = own.some((s) => predecessors.get(s.id)!.length > 0);
  const independent = new Set(
    hasEdges
      ? own
          .filter(
            (s) =>
              predecessors.get(s.id)!.length === 0 &&
              successors.get(s.id)!.length === 0,
          )
          .map((s) => s.id)
      : [],
  );

  return {
    stepIds: own.map((s) => s.id),
    predecessors,
    successors,
    externalPredecessors: external,
    level,
    levels,
    ancestors,
    descendants,
    redundant,
    independent,
  };
}

/**
 * Darf `predecessorId` als Vorgänger von `stepId` eingetragen werden? „cycle“,
 * wenn `predecessorId` schon nach `stepId` kommt (E3: keine Kreise).
 */
export function predecessorCheck(
  graph: DependencyGraph,
  stepId: string,
  predecessorId: string,
): "ok" | "self" | "cycle" {
  if (stepId === predecessorId) return "self";
  if (graph.descendants.get(stepId)?.has(predecessorId)) return "cycle";
  return "ok";
}

/**
 * Entfernt die überflüssigen Pfeile der Station. Welche Arbeitsgänge vorher
 * fertig sein müssen, ändert sich dadurch nicht. Ohne Änderung kommt dieselbe
 * Liste zurück.
 */
export function withoutRedundantPredecessors<S extends GraphStep>(
  steps: readonly S[],
  stationId: string,
): readonly S[] {
  const { redundant } = buildDependencyGraph(steps, stationId);
  if (redundant.length === 0) return steps;
  const drop = new Map<string, Set<string>>();
  for (const { from, to } of redundant) {
    drop.set(to, (drop.get(to) ?? new Set()).add(from));
  }
  return steps.map((s) =>
    drop.has(s.id)
      ? {
          ...s,
          predecessorIds: s.predecessorIds.filter(
            (p) => !drop.get(s.id)!.has(p),
          ),
        }
      : s,
  );
}
