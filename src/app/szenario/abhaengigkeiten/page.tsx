import { Suspense as GateSuspense } from "react";
import { ProjectGate } from "@/features/projects/project-gate";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { DependencyWorkspace } from "@/features/dependencies/dependency-workspace";

export default function ScenarioDependenciesPage() {
  return (
    <GateSuspense fallback={<p className="p-8">Zugang wird geprüft …</p>}>
      <ProjectGate>
        <AppHeader />
        <main className="flex flex-1 flex-col">
          {/* Die Szenario-ID steht in der URL und wird im Browser gelesen. */}
          <Suspense
            fallback={<p className="p-8 text-muted-foreground">Lade …</p>}
          >
            <DependencyWorkspace />
          </Suspense>
        </main>
      </ProjectGate>
    </GateSuspense>
  );
}
