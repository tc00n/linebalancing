import { expect, test } from "@playwright/test";
import { importExample } from "./fixtures";

test("Vorgänger grafisch je Station pflegen (E54, F144)", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await importExample(page);
  // Kopf des Diagramms mit der zusätzlichen Schaltfläche bei 1366 px.
  const open = page.getByRole("link", { name: "Abhängigkeiten" });
  await expect(open).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("00-diagramm.png") });
  await open.click();
  await expect(page).toHaveURL(/\/szenario\/abhaengigkeiten\?id=/);

  // Next.js hält vorige Seiten versteckt vor; deshalb nur sichtbare Elemente.
  const board = page.getByLabel("Abhängigkeiten T17").filter({ visible: true });
  const card = (id: string) =>
    board.getByRole("button", { name: new RegExp(`^${id}: `) });
  const wire = (from: string, to: string) =>
    board.locator(`[data-wire="${from}→${to}"]`);

  // Beispiel T17: C nach B, A ohne Beziehung. Stufe 1 = A, B; Stufe 2 = C.
  await expect(board.getByRole("heading")).toHaveText([
    /^Stufe 1sofort startbar · 2 Arbeitsgänge$/,
    /^Stufe 2/,
  ]);
  await expect(card("A")).toHaveAccessibleName(
    "A: Kabelbaum verlegen. unabhängig",
  );
  await expect(wire("B", "C")).toHaveCount(1);
  await page.screenshot({
    path: testInfo.outputPath("01-abhaengigkeiten.png"),
    fullPage: true,
  });

  // B bekommt A als Vorgänger.
  await card("B").click();
  await expect(page.getByText("Was muss fertig sein, bevor")).toContainText(
    "B · Dachhaube montieren",
  );
  await card("A").click();
  await expect(wire("A", "B")).toHaveCount(1);
  await page.getByRole("button", { name: "Fertig", exact: true }).click();

  // C zusätzlich nach A: gilt schon über B, also überflüssig.
  await card("C").click();
  await card("A").click();
  await expect(wire("A", "C")).toHaveCount(1);
  await page.getByRole("button", { name: "Fertig", exact: true }).click();
  const prune = page.getByRole("button", {
    name: "Überflüssige Pfeile entfernen (1)",
  });
  await expect(prune).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("02-ueberfluessig.png"),
    fullPage: true,
  });

  // Kreis wird verhindert (E3): C kommt bereits nach A.
  await card("A").click();
  await expect(card("C")).toHaveAttribute("aria-disabled", "true");
  // Gedimmte Karte bleibt anklickbar und erklärt, warum es nicht geht.
  await card("C").click({ force: true });
  await expect(
    page.getByRole("alert").filter({ hasText: "Geht nicht" }),
  ).toHaveText("Geht nicht: C kommt bereits nach A. Das wäre ein Kreis.");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Was muss fertig sein, bevor")).toHaveCount(0);

  // Überflüssige Pfeile in einem Schritt entfernen, rückgängig und wiederholen.
  await prune.click();
  await expect(wire("A", "C")).toHaveCount(0);
  await expect(prune).toHaveCount(0);
  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect(wire("A", "C")).toHaveCount(1);
  await page.getByRole("button", { name: "Wiederholen" }).click();
  await expect(wire("A", "C")).toHaveCount(0);

  // T18: Vorgänger anderer Stationen nur als Hinweis; Station steht in der URL.
  await page
    .getByRole("navigation", { name: "Station" })
    .getByRole("button", { name: /^T18/ })
    .click();
  await expect(page).toHaveURL(/station=/);
  const t18 = page.getByLabel("Abhängigkeiten T18").filter({ visible: true });
  await expect(t18.getByRole("button", { name: /^D: / })).toContainText(
    "Vorgänger anderer Station: C",
  );

  // Tabelle zeigt denselben gespeicherten Stand.
  await expect(
    page.getByText("gespeichert", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Tabelle" }).click();
  await expect(page).toHaveURL(/\/szenario\/tabelle\?id=/);
  await expect(
    page.getByLabel("Vorgänger von B").filter({ visible: true }),
  ).toHaveValue("A");
  await expect(
    page.getByLabel("Vorgänger von C").filter({ visible: true }),
  ).toHaveValue("B");
});
