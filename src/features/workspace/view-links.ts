/** Ansichten eines geöffneten Szenarios im Szenariokopf (E55, E56). */
export type ScenarioView = "diagramm" | "tabelle" | "abhaengigkeiten";

export interface ScenarioViewLinks {
  readonly active: ScenarioView;
  /** Bearbeitet wird im Vergleich und im Reiter Ziel das Ziel, sonst das Ist (F48, F118). */
  readonly role: "ist" | "ziel";
  /** Diagramm im Vergleich bzw. Rückweg in den Vergleich. */
  readonly compare: boolean;
  readonly href: Readonly<Record<ScenarioView, string>>;
}

/**
 * Ziele der Ansichtsreiter allein aus Pfad und Adresse.
 * Das Diagramm trägt Ist/Ziel/Vergleich in der Adresse; Tabelle und Abhängigkeiten
 * zeigen das bearbeitete Szenario (`id`) und merken sich den Rückweg (`von`, F132).
 * „Diagramm“ führt dorthin zurück, auch in einen laufenden Vergleich (E56).
 * Liefert null außerhalb eines Szenarios.
 */
export function scenarioViewLinks(
  path: string,
  search: URLSearchParams,
): ScenarioViewLinks | null {
  let active: ScenarioView;
  let diagram: URLSearchParams;
  let editable: string | null;
  if (path === "/szenario") {
    const ist = search.get("ist") ?? search.get("id");
    if (!ist) return null;
    active = "diagramm";
    diagram = new URLSearchParams(search);
    const ziel =
      search.get("vergleich") === "1" || search.get("tab") === "ziel";
    editable = ziel ? (search.get("ziel") ?? ist) : ist;
  } else if (
    path === "/szenario/tabelle" ||
    path === "/szenario/abhaengigkeiten"
  ) {
    editable = search.get("id");
    if (!editable) return null;
    active = path === "/szenario/tabelle" ? "tabelle" : "abhaengigkeiten";
    diagram = new URLSearchParams(search.get("von") ?? `ist=${editable}`);
  } else return null;

  const compare = diagram.get("vergleich") === "1";
  const role = compare || diagram.get("tab") === "ziel" ? "ziel" : "ist";
  const sub = (page: string) =>
    `/szenario/${page}?id=${encodeURIComponent(editable)}&von=${encodeURIComponent(diagram.toString())}`;
  return {
    active,
    role,
    compare,
    href: {
      diagramm: `/szenario?${diagram}`,
      tabelle: sub("tabelle"),
      abhaengigkeiten: sub("abhaengigkeiten"),
    },
  };
}
