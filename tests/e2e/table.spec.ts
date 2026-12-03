import { expect, test } from "@playwright/test";
import { importExample } from "./fixtures";

test("Arbeitsgänge in der Tabellenansicht bearbeiten (F132)", async ({
  page,
}, testInfo) => {
  await importExample(page);
  await page.getByRole("link", { name: "Tabelle" }).click();
  await expect(page).toHaveURL(/\/szenario\/tabelle\?id=/);

  const table = page.getByRole("table", { name: "Arbeitsgänge" });
  // Kopfzeile + 2 Stationszeilen + 5 Arbeitsgänge + Hinweiszeilen für D und E (ohne Mitarbeiter, G4)
  await expect(table.getByRole("row")).toHaveCount(10);
  await page.screenshot({
    path: testInfo.outputPath("00-stationen.png"),
    fullPage: true,
  });
  // ID, Beschreibung und Zeit sind keine Eingabefelder (F17, F69);
  // Textfelder nur für Gruppe (E42), Reihenfolge und Vorgänger; Qualifiziert (E51) ist eine Auswahl.
  await expect(
    table.getByRole("row", { name: /^A / }).getByRole("textbox"),
  ).toHaveCount(3);

  // Mitarbeiter wechseln: C von Mitarbeiter 1 zu Mitarbeiter 2 → C hat keine Wartezeit mehr.
  await page
    .getByLabel("Mitarbeiter von C")
    .selectOption({ label: "Mitarbeiter 2 (T17)" });
  await expect(table.getByRole("row", { name: /^C / })).toContainText(
    "3,00 – 4,50",
  );

  // E50: Verletzt der Stationswechsel Vorgängerbeziehungen, wird erst nach Bestätigung verschoben.
  // U5: Rückfrage im App-Dialog, verletzte Beziehungen als Liste.
  await page.getByLabel("Station von B").selectOption({ label: "T18" });
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Vorgängerbeziehungen verletzt");
  await expect(dialog).toContainText(
    "Wenn B an Station T18 verschoben wird, sind diese Vorgängerbeziehungen verletzt:",
  );
  await expect(dialog.getByRole("listitem")).toHaveText(["B → C"]);
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await expect(page.getByLabel("Station von B")).toHaveValue("station:T17");

  // Stationswechsel ohne Verletzung: keine Rückfrage; der Mitarbeiter wird entfernt (F61).
  await page.getByLabel("Station von A").selectOption({ label: "T18" });
  await expect(page.getByLabel("Mitarbeiter von A")).toHaveValue("");

  // Vorgängerkreis wird abgelehnt (E3).
  const predecessors = page.getByLabel("Vorgänger von B");
  await predecessors.fill("C");
  await predecessors.press("Enter");
  await expect(
    table.getByRole("row", { name: /^B / }).getByRole("alert"),
  ).toHaveText("Diese Vorgänger würden einen Kreis bilden: B, C.");
  await expect(predecessors).toHaveValue("");

  // Rückgängig macht den Stationswechsel ungeschehen (F26).
  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect(page.getByLabel("Station von A")).toHaveValue("station:T17");
  await expect(page.getByLabel("Mitarbeiter von A")).toHaveValue(
    "station:T17/Mitarbeiter 1",
  );

  // Suche blendet Zeilen aus.
  // Next.js hält die Diagrammseite versteckt vor; deshalb nur sichtbare Elemente.
  await page
    .getByLabel("Arbeitsgang suchen")
    .filter({ visible: true })
    .fill("dachhaube");
  await expect(table.getByRole("row")).toHaveCount(4); // Kopfzeile + Station + 2 Treffer
  await page.screenshot({
    path: testInfo.outputPath("01-tabelle.png"),
    fullPage: true,
  });

  // Diagramm zeigt denselben gespeicherten Stand.
  await page.getByRole("link", { name: "Diagramm", exact: true }).click();
  await expect(page).toHaveURL(/\/szenario\?ist=/);
  const t17 = page.getByLabel("Station T17");
  await expect(t17.getByLabel(/^Mitarbeiter 2:/)).toHaveAttribute(
    "aria-label",
    "Mitarbeiter 2: 4,50 min",
  );
});
