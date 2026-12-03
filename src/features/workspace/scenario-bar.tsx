"use client";

import { ColumnsIcon, CopyIcon, InfoIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StoredScenario } from "@/data/scenarioRepository";

export type Side = "ist" | "ziel";

/**
 * Reiter Ist und Ziel mit je einer Szenarioauswahl (F103, F110, F114), Duplizieren (E20)
 * und Vergleich (F122). Ist/Ziel sind Ansichtsrollen; dasselbe Szenario darf auf beiden
 * Seiten stehen (F115). Szenarien aller Varianten sind wählbar, bei mehreren Varianten
 * nach Variante gruppiert (E48).
 *
 * E56: Der ganze Kasten ist der Reiter, nicht nur das Wort; die Auswahlliste daneben wählt
 * das Szenario. Der Vergleich steht hier als Schalter mit sichtbarem Zustand („Vergleich
 * beenden“); im Vergleich sind beide Reiter markiert, ein Klick auf einen beendet ihn.
 */
export function ScenarioBar(props: {
  choices: readonly StoredScenario[];
  istId: string;
  zielId: string;
  tab: Side;
  compare: boolean;
  onTab: (tab: Side) => void;
  onSelect: (side: Side, scenarioId: string) => void;
  onDuplicate: () => void;
  onToggleCompare: () => void;
}) {
  const groups = new Map<string, StoredScenario[]>();
  for (const s of props.choices)
    groups.set(s.variantId, [...(groups.get(s.variantId) ?? []), s]);
  const option = (s: StoredScenario) => (
    <option key={s.id} value={s.id}>
      {s.name}
    </option>
  );
  const variantOf = (id: string) =>
    props.choices.find((s) => s.id === id)?.variantId;
  const crossVariant = variantOf(props.istId) !== variantOf(props.zielId);
  const same = props.istId === props.zielId;

  const tab = (side: Side, label: string, value: string) => {
    const active = props.compare || props.tab === side;
    const hint = props.compare
      ? `Vergleich beenden und nur ${label} zeigen`
      : `${label} anzeigen und bearbeiten`;
    return (
      <div
        className={`flex cursor-pointer items-center gap-2 rounded-lg border py-1 pr-1 pl-1 transition-colors ${
          active
            ? "border-nx-blue bg-white shadow-nx-sm"
            : "border-transparent bg-secondary hover:border-nx-steel"
        }`}
        title={hint}
        // Klick irgendwo auf den Kasten wählt den Reiter; die Auswahlliste wählt das Szenario.
        onClick={(e) => {
          if (!(e.target instanceof HTMLSelectElement)) props.onTab(side);
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={active}
          className={`h-7 rounded-md px-2 text-sm font-semibold ${
            active ? "text-nx-blue" : "text-muted-foreground"
          }`}
        >
          {label}
        </button>
        <select
          aria-label={`Szenario für ${label}`}
          className="h-7 max-w-56 rounded-md border border-input bg-white px-1.5 text-sm"
          value={value}
          onChange={(e) => props.onSelect(side, e.target.value)}
        >
          {groups.size > 1
            ? [...groups.values()].map((members) => (
                <optgroup
                  key={members[0].variantId}
                  label={members[0].variantName}
                >
                  {members.map(option)}
                </optgroup>
              ))
            : props.choices.map(option)}
        </select>
      </div>
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="tablist"
        aria-label="Ist und Ziel"
        className="flex flex-wrap gap-2"
      >
        {tab("ist", "Ist", props.istId)}
        {tab("ziel", "Ziel", props.zielId)}
      </div>
      {(same || crossVariant) && (
        <span
          className="flex items-center gap-1 text-xs text-muted-foreground"
          role="note"
        >
          <InfoIcon className="size-3.5" />
          {same
            ? "Ist und Ziel sind dasselbe Szenario – für einen Vergleich erst duplizieren."
            : "Ist und Ziel stammen aus verschiedenen Varianten."}
        </span>
      )}
      <Button
        variant="outline"
        onClick={props.onDuplicate}
        title="Kopie des Ziel-Szenarios anlegen und als Ziel öffnen"
      >
        <CopyIcon data-icon="inline-start" />
        Duplizieren
      </Button>
      <Button
        variant={props.compare ? "default" : "outline"}
        onClick={props.onToggleCompare}
        title={
          props.compare
            ? "Zurück zur Einzelansicht"
            : "Ist und Ziel nebeneinander vergleichen"
        }
      >
        {props.compare ? (
          <XIcon data-icon="inline-start" />
        ) : (
          <ColumnsIcon data-icon="inline-start" />
        )}
        {props.compare ? "Vergleich beenden" : "Vergleich"}
      </Button>
    </div>
  );
}
