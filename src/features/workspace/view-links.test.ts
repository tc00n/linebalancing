import { describe, expect, it } from "vitest";
import { scenarioViewLinks } from "./view-links";

const links = (path: string, query: string) =>
  scenarioViewLinks(path, new URLSearchParams(query));

describe("Ansichtsreiter im Szenariokopf (E55, E56)", () => {
  it("außerhalb eines Szenarios keine Ansichten", () => {
    expect(links("/", "")).toBeNull();
    expect(links("/import", "")).toBeNull();
    expect(links("/szenario", "")).toBeNull();
    expect(links("/szenario/tabelle", "")).toBeNull();
  });

  it("Diagramm: Ist wird bearbeitet, Rückweg ist die aktuelle Adresse", () => {
    const l = links("/szenario", "ist=A&ziel=B")!;
    expect(l.active).toBe("diagramm");
    expect(l.role).toBe("ist");
    expect(l.compare).toBe(false);
    expect(l.href.diagramm).toBe("/szenario?ist=A&ziel=B");
    expect(l.href.tabelle).toBe(
      "/szenario/tabelle?id=A&von=" + encodeURIComponent("ist=A&ziel=B"),
    );
    expect(l.href.abhaengigkeiten).toBe(
      "/szenario/abhaengigkeiten?id=A&von=" +
        encodeURIComponent("ist=A&ziel=B"),
    );
  });

  it("Reiter Ziel: das Ziel wird bearbeitet", () => {
    const l = links("/szenario", "ist=A&ziel=B&tab=ziel")!;
    expect(l.role).toBe("ziel");
    expect(l.href.tabelle).toMatch(/^\/szenario\/tabelle\?id=B&/);
  });

  it("Vergleich: Ziel wird bearbeitet, „Diagramm“ bleibt im Vergleich", () => {
    const query = "ist=A&ziel=B&tab=ziel&vergleich=1";
    const l = links("/szenario", query)!;
    expect(l.active).toBe("diagramm");
    expect(l.role).toBe("ziel");
    expect(l.compare).toBe(true);
    expect(l.href.diagramm).toBe(`/szenario?${query}`);
    expect(l.href.tabelle).toBe(
      "/szenario/tabelle?id=B&von=" + encodeURIComponent(query),
    );
  });

  it("Tabelle: Rückweg aus von, ohne von nur das Szenario", () => {
    const von = "ist=A&ziel=B&vergleich=1";
    const l = links(
      "/szenario/tabelle",
      `id=B&von=${encodeURIComponent(von)}`,
    )!;
    expect(l.active).toBe("tabelle");
    expect(l.role).toBe("ziel");
    expect(l.compare).toBe(true);
    expect(l.href.diagramm).toBe(`/szenario?${von}`);
    expect(l.href.abhaengigkeiten).toBe(
      `/szenario/abhaengigkeiten?id=B&von=${encodeURIComponent(von)}`,
    );

    const plain = links("/szenario/tabelle", "id=C")!;
    expect(plain.role).toBe("ist");
    expect(plain.href.diagramm).toBe("/szenario?ist=C");
    expect(plain.href.tabelle).toBe(
      "/szenario/tabelle?id=C&von=" + encodeURIComponent("ist=C"),
    );
  });

  it("Abhängigkeiten: aktiv, Station gehört nicht in den Rückweg", () => {
    const l = links(
      "/szenario/abhaengigkeiten",
      `id=A&von=${encodeURIComponent("ist=A")}&station=T17`,
    )!;
    expect(l.active).toBe("abhaengigkeiten");
    expect(l.href.diagramm).toBe("/szenario?ist=A");
    expect(l.href.tabelle).toBe(
      "/szenario/tabelle?id=A&von=" + encodeURIComponent("ist=A"),
    );
  });
});
