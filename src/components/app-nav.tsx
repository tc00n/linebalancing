"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * U12: eine Navigation in der Kopfzeile für alle Seiten statt eigener Rückwege je Seite.
 * E56: Die Kopfzeile gilt für alles darunter und enthält nur die Szenarioliste. Die
 * Ansichten eines Szenarios und der Vergleich stehen im Szenariokopf (`scenario-header.tsx`).
 * Die Personalplanung hat vorerst keinen Einstieg (E55).
 */
export function AppNav() {
  const path = usePathname();
  const active =
    path === "/" || path === "/import" || path.startsWith("/szenario");
  return (
    <nav aria-label="Hauptnavigation" className="flex items-center gap-1">
      <Link
        href="/"
        aria-current={active ? "page" : undefined}
        className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          active
            ? "bg-secondary text-nx-blue"
            : "text-muted-foreground hover:bg-muted hover:text-nx-blue"
        }`}
      >
        Szenarien
      </Link>
    </nav>
  );
}
