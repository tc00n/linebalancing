import { describe, expect, it } from "vitest";
import { scenario } from "../testing/builders";
import {
  buildDependencyGraph,
  predecessorCheck,
  withoutRedundantPredecessors,
} from "./dependencyGraph";

// Station S1: A → B → C, zusätzlich A → C (überflüssig), D unabhängig.
// E an S2 hat B als stationsübergreifenden Vorgänger.
function input() {
  return scenario([
    { id: "A", station: "S1", employee: "MA1", time: 1 },
    { id: "B", station: "S1", employee: "MA1", time: 1, predecessors: ["A"] },
    {
      id: "C",
      station: "S1",
      employee: "MA2",
      time: 1,
      predecessors: ["B", "A"],
    },
    { id: "D", station: "S1", employee: "MA2", time: 1 },
    { id: "E", station: "S2", employee: "MA3", time: 1, predecessors: ["B"] },
  ]);
}

describe("Abhängigkeitsgraph je Station (E54)", () => {
  it("ordnet Arbeitsgänge in Stufen nach dem längsten Vorgängerpfad", () => {
    const graph = buildDependencyGraph(input().steps, "S1");
    expect(graph.levels).toEqual([["A", "D"], ["B"], ["C"]]);
    expect(graph.level.get("C")).toBe(2);
  });

  it("berücksichtigt nur Vorgänger derselben Station und nennt die übrigen getrennt", () => {
    const graph = buildDependencyGraph(input().steps, "S2");
    expect(graph.levels).toEqual([["E"]]);
    expect(graph.predecessors.get("E")).toEqual([]);
    expect(graph.externalPredecessors.get("E")).toEqual(["B"]);
  });

  it("erkennt Pfeile, die schon über einen Umweg gelten", () => {
    const graph = buildDependencyGraph(input().steps, "S1");
    expect(graph.redundant).toEqual([{ from: "A", to: "C" }]);
  });

  it("kennzeichnet unabhängige Arbeitsgänge erst, wenn es Pfeile gibt", () => {
    expect([...buildDependencyGraph(input().steps, "S1").independent]).toEqual([
      "D",
    ]);
    const none = scenario([
      { id: "X", station: "S1", employee: "MA1", time: 1 },
      { id: "Y", station: "S1", employee: "MA1", time: 1 },
    ]);
    expect(buildDependencyGraph(none.steps, "S1").independent.size).toBe(0);
  });

  it("liefert Vor- und Nachfahren für die Bearbeitung", () => {
    const graph = buildDependencyGraph(input().steps, "S1");
    expect([...graph.ancestors.get("C")!].sort()).toEqual(["A", "B"]);
    expect([...graph.descendants.get("A")!].sort()).toEqual(["B", "C"]);
  });

  it("lehnt Vorgänger ab, die einen Kreis bilden würden", () => {
    const graph = buildDependencyGraph(input().steps, "S1");
    expect(predecessorCheck(graph, "A", "C")).toBe("cycle");
    expect(predecessorCheck(graph, "A", "A")).toBe("self");
    expect(predecessorCheck(graph, "D", "C")).toBe("ok");
  });

  it("entfernt nur überflüssige Pfeile; erreichbare Vorgänger bleiben gleich", () => {
    const before = input().steps;
    const after = withoutRedundantPredecessors(before, "S1");
    expect(after.find((s) => s.id === "C")!.predecessorIds).toEqual(["B"]);
    expect(after.find((s) => s.id === "E")!.predecessorIds).toEqual(["B"]);
    const reach = (steps: typeof before) =>
      buildDependencyGraph(steps, "S1").ancestors;
    expect(reach(after)).toEqual(reach(before));
  });

  it("lässt die Eingabe unverändert, wenn nichts überflüssig ist", () => {
    const steps = withoutRedundantPredecessors(input().steps, "S1");
    expect(withoutRedundantPredecessors(steps, "S1")).toBe(steps);
  });

  it("verträgt Kreise in Altbeständen ohne Endlosschleife", () => {
    const cyclic = scenario([
      { id: "A", station: "S1", employee: "MA1", time: 1, predecessors: ["B"] },
      { id: "B", station: "S1", employee: "MA1", time: 1, predecessors: ["A"] },
    ]);
    const graph = buildDependencyGraph(cyclic.steps, "S1");
    expect(graph.levels.flat().sort()).toEqual(["A", "B"]);
  });
});
