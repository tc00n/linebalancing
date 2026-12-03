"use client";

import {
  BarChart3Icon,
  Redo2Icon,
  TableIcon,
  Undo2Icon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { SaveStatus } from "./use-scenario-editor";
import { scenarioViewLinks, type ScenarioView } from "./view-links";
import { SaveIndicator } from "./workspace-controls";

const VIEWS: readonly {
  view: ScenarioView;
  label: string;
  icon: LucideIcon;
}[] = [
  { view: "diagramm", label: "Diagramm", icon: BarChart3Icon },
  { view: "tabelle", label: "Tabelle", icon: TableIcon },
  { view: "abhaengigkeiten", label: "Abhängigkeiten", icon: WorkflowIcon },
];

/**
 * E56: gemeinsamer Szenariokopf für Diagramm, Tabelle und Abhängigkeiten. Er bleibt beim
 * Scrollen unter der Kopfzeile stehen und beantwortet „Woran arbeite ich?“:
 * Zeile 1 Pfad, Name, Speicherstatus, Rückgängig/Wiederholen, rechts Hauptaktion und Export;
 * Zeile 2 die Ansichten des Szenarios, rechts Ist/Ziel und Vergleich (nur im Diagramm) bzw.
 * die Rolle des bearbeiteten Szenarios.
 */
export function ScenarioHeader(props: {
  name: string;
  variantName: string;
  /** z. B. „zuletzt geändert 02.12.2026, 08:52 von …“ */
  changed: string;
  /** Herkunft als Tooltip, z. B. „Kopie von …“ oder der Dateiname. */
  origin?: string;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  /** Rechts in Zeile 1: Hauptaktion und Export. */
  actions?: ReactNode;
  /** Rechts in Zeile 2; ohne Angabe die Rolle (Ist/Ziel) des bearbeiteten Szenarios. */
  context?: ReactNode;
  /** Im Vollbild: nicht kleben, keine Ansichtsreiter (sie würden das Vollbild verlassen). */
  fullscreen?: boolean;
  /** Im Vollbild ausgeblendete Bedienelemente (F34): Zeile 2 entfällt. */
  compact?: boolean;
}) {
  const links = scenarioViewLinks(usePathname(), useSearchParams());
  const ref = useRef<HTMLDivElement>(null);
  // Unterkante als CSS-Variable, damit klebende Leisten darunter (Abhängigkeiten) nicht
  // hinter dem Kopf verschwinden. 56 px = Kopfzeile (`app-header.tsx`, h-14).
  useEffect(() => {
    const element = ref.current;
    if (!element || props.fullscreen) return;
    const root = document.documentElement;
    const update = () =>
      root.style.setProperty(
        "--scenario-header-bottom",
        `${56 + element.offsetHeight}px`,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    // Nicht entfernen: Next.js versteckt die verlassene Seite erst, nachdem die neue den
    // Wert gesetzt hat; ein Entfernen hier würde ihn der neuen Seite wegnehmen.
    return () => observer.disconnect();
  }, [props.fullscreen]);
  return (
    <div
      ref={ref}
      className={`z-20 -mx-4 flex flex-col border-b bg-background px-4 sm:-mx-6 sm:px-6 ${
        props.fullscreen ? "" : "sticky top-14"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 pb-2">
        <nav
          aria-label="Pfad"
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link href="/" className="hover:text-nx-blue hover:underline">
            Szenarien
          </Link>
          <span aria-hidden>›</span>
          <span>Variante {props.variantName}</span>
          <span aria-hidden>›</span>
        </nav>
        <h1 className="text-xl font-semibold" title={props.origin}>
          {props.name}
        </h1>
        <SaveIndicator status={props.saveStatus} />
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={props.onUndo}
            disabled={!props.canUndo}
            aria-label="Rückgängig"
            title="Rückgängig (Strg+Z)"
          >
            <Undo2Icon />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={props.onRedo}
            disabled={!props.canRedo}
            aria-label="Wiederholen"
            title="Wiederholen (Strg+Y)"
          >
            <Redo2Icon />
          </Button>
        </div>
        <span className="text-xs text-muted-foreground" title={props.origin}>
          {props.changed}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {props.actions}
        </div>
      </div>
      {!props.compact && (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          {!props.fullscreen && links && (
            <nav aria-label="Ansichten" className="-mb-px flex gap-1">
              {VIEWS.map(({ view, label, icon: Icon }) => {
                const active = links.active === view;
                return (
                  <Link
                    key={view}
                    href={links.href[view]}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-1.5 border-b-2 px-3 pt-1 pb-2 text-sm font-medium transition-colors ${
                      active
                        ? "border-nx-blue text-nx-blue"
                        : "border-transparent text-muted-foreground hover:border-nx-steel hover:text-nx-blue"
                    }`}
                  >
                    <Icon aria-hidden className="size-4" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2 pb-2">
            {props.context ??
              (links && (
                <span
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  title="Ist und Ziel wählen und vergleichen im Diagramm."
                >
                  bearbeitet als
                  <span className="rounded-md bg-secondary px-2 py-0.5 font-medium text-nx-blue">
                    {links.role === "ziel" ? "Ziel" : "Ist"}
                  </span>
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
