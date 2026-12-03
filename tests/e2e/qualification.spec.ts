import { expect, test } from "@playwright/test";
import { importExample } from "./fixtures";

// E51, E53: Beispiel T17 – C (1,5 min) liegt bei Mitarbeiter 1.

test("Qualifikationsstufen setzen, Rückfrage und Korrektur durch den Verteilungsvorschlag", async ({
  page,
}) => {
  await importExample(page);
  await page.getByRole("link", { name: "Tabelle" }).click();
  const table = page.getByRole("table", { name: "Arbeitsgänge" });
  const employee = page.getByLabel("Mitarbeiter von C");

  // Stufen je Mitarbeiter: Mitarbeiter 1 selbstständig, Mitarbeiter 2 unter Anleitung.
  const picker = page.getByRole("button", { name: "Qualifikation für C" });
  await expect(picker).toHaveText("jeder");
  await picker.click();
  const list = page.getByRole("list", {
    name: "Qualifikationsstufen für C",
  });
  await list
    .getByRole("group", { name: "Stufe von Mitarbeiter 1" })
    .getByRole("button", { name: "2" })
    .click();
  await expect(picker).toHaveText("1");
  await list
    .getByRole("group", { name: "Stufe von Mitarbeiter 2" })
    .getByRole("button", { name: "1" })
    .click();
  await expect(
    list
      .getByRole("group", { name: "Stufe von Mitarbeiter 2" })
      .getByRole("button", { name: "1" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");

  // Nicht qualifizierte sind in der Auswahl mit Stufe gekennzeichnet.
  await expect(
    employee.locator("option", { hasText: "Mitarbeiter 2" }),
  ).toHaveText("Mitarbeiter 2 (T17) – nicht qualifiziert (Stufe 1)");

  // Abbrechen: C bleibt bei Mitarbeiter 1 (Rückfrage im App-Dialog).
  await employee.selectOption({ index: 2 });
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Nicht qualifiziert");
  await expect(dialog).toContainText(
    "Mitarbeiter 2 ist für C nicht qualifiziert: Stufe 1 (unter Anleitung).",
  );
  await expect(dialog).toContainText(
    "Qualifiziert (Stufe 2 oder 3): Mitarbeiter 1.",
  );
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await expect(dialog).toBeHidden();
  await expect(employee).toHaveValue("station:T17/Mitarbeiter 1");

  // Bestätigen: Zuordnung mit dauerhafter Warnung.
  await employee.selectOption({ index: 2 });
  await dialog.getByRole("button", { name: "Trotzdem zuordnen" }).click();
  await expect(employee).toHaveValue("station:T17/Mitarbeiter 2");
  await expect(table).toContainText(
    "Mitarbeiter 2 ist für diesen Arbeitsgang nicht qualifiziert: Stufe 1 (unter Anleitung).",
  );

  // Verteilungsvorschlag plant Stufe 1 nicht ein und korrigiert die Zuordnung (E43).
  await page.getByRole("link", { name: "Diagramm" }).click();
  await page.getByRole("button", { name: "Verteilung vorschlagen" }).click();
  const sheet = page.getByRole("dialog", { name: "Verteilung vorschlagen" });
  await sheet.getByRole("button", { name: "Berechnen" }).click();
  const result = sheet.getByRole("region", { name: "Ergebnis" });
  await expect(
    result.getByRole("row", { name: /nicht qualifiziert/ }),
  ).toHaveText(/zugeordnet\s*1\s*0/, { timeout: 20000 });
  await expect(
    sheet.getByRole("button", {
      name: "Als neues Szenario anlegen und vergleichen",
    }),
  ).toBeVisible();
});

test("Ohne Qualifizierung möglich hebt die Einschränkung auf (E53)", async ({
  page,
}) => {
  await importExample(page);
  await page.getByRole("link", { name: "Tabelle" }).click();
  const picker = page.getByRole("button", { name: "Qualifikation für C" });
  await picker.click();
  await page
    .getByRole("group", { name: "Stufe von Mitarbeiter 1" })
    .getByRole("button", { name: "0" })
    .click();
  await expect(picker).toHaveText("niemand");
  await expect(page.getByRole("table", { name: "Arbeitsgänge" })).toContainText(
    "Mitarbeiter 1 ist für diesen Arbeitsgang nicht qualifiziert: Stufe 0 (keine Qualifizierung).",
  );
  await page
    .getByRole("checkbox", { name: "Ohne Qualifizierung möglich" })
    .click();
  await expect(picker).toHaveText("ohne");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("table", { name: "Arbeitsgänge" }),
  ).not.toContainText("nicht qualifiziert: Stufe 0");
});
