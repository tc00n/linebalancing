import { expect, test, type Locator, type Page } from "@playwright/test";
import { importExample } from "./fixtures";

async function drag(page: Page, source: Locator, target: Locator) {
  await source.scrollIntoViewIfNeeded();
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    from.x + from.width / 2 + 12,
    from.y + from.height / 2,
    { steps: 4 },
  );
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
}

test("Ziel duplizieren, umverteilen und mit dem Ist vergleichen", async ({
  page,
}, testInfo) => {
  await importExample(page);

  // E20: Kopie wird als Ziel geöffnet und bearbeitet.
  await page.getByRole("button", { name: "Duplizieren" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Beispiel XT – Kopie",
  );
  await expect(page.getByLabel("Szenario für Ziel")).toHaveValue(/.+/);
  await drag(
    page,
    page.getByRole("button", { name: "Arbeitsgang A, 2,00 min" }),
    page.getByLabel("Station T18"),
  );
  await expect(
    page.getByRole("complementary", { name: "Details zu Arbeitsgang A" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  // F122: Vergleich mit zwei Diagrammen, Ist schreibgeschützt (F118).
  await page.getByRole("button", { name: "Vergleich", exact: true }).click();
  const ist = page.getByRole("region", { name: "Ist", exact: true });
  const ziel = page.getByRole("region", { name: "Ziel", exact: true });
  await expect(ist).toContainText("schreibgeschützt");

  // F113/F116: A ist im Ziel als verschoben markiert, im Ist nicht.
  await expect(
    ziel.getByRole("button", {
      name: "Arbeitsgang A, 2,00 min, nicht zugeordnet, verschoben",
    }),
  ).toBeVisible();
  await expect(
    ist.getByRole("button", { name: "Arbeitsgang A, 2,00 min" }),
  ).toBeVisible();
  const table = page.getByRole("table", { name: "Kennzahlen Ist und Ziel" });
  // U4: Kennzahlen als Spalten; „Verschobene Arbeitsgänge“ ist die letzte.
  await expect(table.getByRole("columnheader").last()).toHaveText(
    "Verschobene Arbeitsgänge",
  );
  await expect(
    table.getByRole("row", { name: /^Ziel/ }).getByRole("cell").last(),
  ).toHaveText("1");

  // Gleiche Stationsfolge auf beiden Seiten (F111) und kein Bearbeiten im Ist.
  await expect(
    ist.getByRole("button", { name: "Mitarbeiter an T17 hinzufügen" }),
  ).toHaveCount(0);
  await expect(
    ziel.getByRole("button", { name: "Mitarbeiter an T17 hinzufügen" }),
  ).toBeVisible();
  await ist.getByRole("button", { name: "Arbeitsgang A, 2,00 min" }).click();
  const panel = page.getByRole("complementary", {
    name: "Details zu Arbeitsgang A",
  });
  await expect(panel).toContainText("Ist · schreibgeschützt");
  await expect(panel.getByLabel("Station")).toBeDisabled();
  await page.screenshot({
    path: testInfo.outputPath("01-vergleich.png"),
    fullPage: true,
  });

  // Nach Neuladen bleiben Ist, Ziel und Vergleich über die URL erhalten.
  await page.reload();
  await expect(
    page.getByRole("table", { name: "Kennzahlen Ist und Ziel" }),
  ).toBeVisible();

  // E56: Der Vergleich ist ein Schalter im Szenariokopf, eingeschaltet „Vergleich beenden“.
  // Ein Reiter Ist/Ziel beendet ihn ebenfalls (E55).
  await page.getByRole("tab", { name: "Ist", exact: true }).click();
  await expect(page).not.toHaveURL(/vergleich=1/);
  await expect(
    page.getByRole("table", { name: "Kennzahlen Ist und Ziel" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Vergleich", exact: true }).click();
  await expect(page).toHaveURL(/vergleich=1/);
  // Aus der Tabelle führt „Diagramm“ zurück in den Vergleich.
  const views = page.getByRole("navigation", { name: "Ansichten" });
  await views.getByRole("link", { name: "Tabelle" }).click();
  await expect(
    page.getByText("bearbeitet als").filter({ visible: true }),
  ).toContainText("Ziel");
  await views.getByRole("link", { name: "Diagramm" }).click();
  await expect(page).toHaveURL(/vergleich=1/);
  await page.getByRole("button", { name: "Vergleich beenden" }).click();
  // Zurück dorthin, wo der Vergleich begann: Reiter Ist.
  await expect(page).not.toHaveURL(/vergleich=1/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Beispiel XT",
  );
});

test("Ist und Ziel aus verschiedenen Varianten vergleichen (E48)", async ({
  page,
}) => {
  // Zwei getrennte Importe, je als eigene Variante.
  await importExample(page, { variantName: "XT Ist" });
  await importExample(page, { variantName: "XT Ziel" });
  const zielId = new URL(page.url()).searchParams.get("ist")!;
  await page.goto("/");
  await page
    .getByRole("region", { name: "Variante XT Ist" })
    .getByRole("link", { name: "Öffnen" })
    .click();
  await expect(page).toHaveURL(/\/szenario\?ist=/);

  // Die Auswahl gruppiert nach Variante; das Ziel kommt aus der anderen Variante.
  const select = page.getByLabel("Szenario für Ziel");
  await expect(select.locator("optgroup")).toHaveCount(2);
  await select.selectOption(zielId);
  await expect(
    page.getByText("Ist und Ziel stammen aus verschiedenen Varianten."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Vergleich", exact: true }).click();
  const ist = page.getByRole("region", { name: "Ist", exact: true });
  const ziel = page.getByRole("region", { name: "Ziel", exact: true });
  await expect(ist).toContainText("schreibgeschützt");
  await expect(
    ziel.getByRole("button", { name: "Arbeitsgang A, 2,00 min" }),
  ).toBeVisible();
});
