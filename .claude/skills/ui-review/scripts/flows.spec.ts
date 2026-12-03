// Abläufe des Skills ui-review mit Bildschirmfotos: Leer- und Fehlerzustände, Ziehen mit
// Rückfrage, Rückgängig, Detailpanel, Hinweise, Export (Dateien werden gespeichert),
// Qualifikation, Verteilungsvorschlag, Prozesszeit und gemeinsame Arbeitsgänge.
// Läuft mit capture.spec.ts über ui-review.config.ts. Jeder Schritt ist einzeln abgesichert:
// Schlägt einer fehl, steht das in ablauf.md (mit Bild), die übrigen laufen weiter.
import ExcelJS from "exceljs";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { createTemplate } from "@/features/import/workbook";
import { importExample, XLSX_MIME } from "../../../../tests/e2e/fixtures";

// Kurze Zeitlimits, damit ein hängender Schritt nicht den ganzen Lauf blockiert.
test.use({ actionTimeout: 10_000, navigationTimeout: 30_000 });
test.describe.configure({ timeout: 4 * 60_000 });

const OUT =
  process.env.UI_REVIEW_OUT ?? resolve(tmpdir(), "linebalancing-ui-review");
const IMG = resolve(OUT, "bilder");
mkdirSync(IMG, { recursive: true });
const log: string[] = [];
const note = (s: string) => log.push(s);

async function shot(page: Page, name: string, full = false) {
  await page.waitForTimeout(250);
  await page.screenshot({
    path: resolve(IMG, `ablauf-${name}.png`),
    fullPage: full,
  });
  note(`Bild ablauf-${name}.png`);
}

function dialogs(page: Page, mode: "accept" | "dismiss" = "dismiss") {
  page.removeAllListeners("dialog");
  page.on("dialog", (d) => {
    note(`Browser-Dialog (${d.type()}): ${d.message().replace(/\n/g, " ⏎ ")}`);
    void (mode === "accept" ? d.accept() : d.dismiss());
  });
}

async function drag(
  page: Page,
  source: Locator,
  target: Locator,
  release = true,
) {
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
  if (release) await page.mouse.up();
}

/** Schritt einzeln absichern: Fehler protokollieren, Bild sichern, weitermachen. */
async function attempt(page: Page, name: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    const first = (e as Error).message.split(/\r?\n/)[0];
    note(`SCHRITT FEHLGESCHLAGEN „${name}“: ${first}`);
    await page.keyboard.press("Escape").catch(() => {});
    await shot(page, `fehler-${name}`).catch(() => {});
  }
}

const step = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^Arbeitsgang ${name},`) });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  page.on(
    "console",
    (m) => m.type() === "error" && note(`Konsole: ${m.text().slice(0, 200)}`),
  );
  page.on("pageerror", (e) => note(`Seitenfehler: ${e.message.slice(0, 200)}`));
});

test("Leerzustände und Fehlerzustände", async ({ page }) => {
  note("## Leer- und Fehlerzustände");
  await page.goto("/");
  await shot(page, "start-leer");
  await page.setViewportSize({ width: 1366, height: 768 });
  await shot(page, "start-leer-laptop");
  await page.setViewportSize({ width: 1920, height: 1080 });

  await attempt(page, "falsche-datei", async () => {
    await page.goto("/import");
    await page.getByLabel("Excel-Datei (.xlsx)").setInputFiles({
      name: "falsch.xlsx",
      mimeType: XLSX_MIME,
      buffer: Buffer.from("keine Excel-Datei"),
    });
    await page.waitForTimeout(1500);
    await shot(page, "import-falsche-datei");
  });

  await importExample(page);
  const takt = page.getByRole("textbox", { name: /^Takt/ }).first();
  await attempt(page, "takt-ungueltig", async () => {
    await takt.fill("abc");
    await takt.press("Tab");
    await shot(page, "takt-ungueltig");
    note(`Takt nach Eingabe „abc“: ${await takt.inputValue()}`);
  });
  await attempt(page, "takt-punkt", async () => {
    await takt.fill("1.5");
    await takt.press("Tab");
    note(`Takt nach Eingabe „1.5“: ${await takt.inputValue()}`);
    await shot(page, "takt-punkt");
    await takt.fill("4,00");
    await takt.press("Tab");
  });
  await attempt(page, "suche", async () => {
    const search = page.getByPlaceholder(/suchen/).first();
    await search.fill("xyz");
    await shot(page, "suche-ohne-treffer");
    await search.fill("");
  });
  await attempt(page, "filter", async () => {
    await page
      .getByRole("button", { name: "Mitarbeiter", exact: true })
      .first()
      .click();
    await shot(page, "filter-offen");
    await page.keyboard.press("Escape");
  });
});

test("Bedienung: Ziehen, Rückfrage, Rückgängig, Details, Export", async ({
  page,
}) => {
  note("## Bedienung");
  await importExample(page, { allowance: "10" });
  dialogs(page, "dismiss");

  await attempt(page, "hover", async () => {
    await step(page, "A").hover();
    await shot(page, "hover-balken");
  });
  await attempt(page, "ziehen-rueckfrage", async () => {
    await drag(page, step(page, "B"), page.getByLabel("Station T18"), false);
    await shot(page, "ziehen-unterwegs");
    await page.mouse.up();
    const dialog = page.getByRole("alertdialog");
    await dialog.waitFor();
    await shot(page, "rueckfrage-verschieben");
    const text = (await dialog.innerText()).split(/\n+/).join(" ⏎ ");
    note(`Rückfrage: ${text}`);
    await dialog.getByRole("button", { name: "Abbrechen" }).click();
    note("B nach T18 gezogen (verletzt B → C), Rückfrage abgelehnt");
    await shot(page, "nach-rueckfrage-abgelehnt");
  });
  await attempt(page, "verschieben-rueckgaengig", async () => {
    await drag(page, step(page, "A"), page.getByLabel("Station T18"));
    await shot(page, "nach-verschieben");
    await page.getByRole("button", { name: "Rückgängig" }).first().click();
    await shot(page, "nach-rueckgaengig");
  });
  await attempt(page, "details-laptop", async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await step(page, "C").click();
    await shot(page, "details-laptop");
    await shot(page, "details-laptop-ganz", true);
    await page.keyboard.press("Escape");
  });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await attempt(page, "hinweise", async () => {
    await page.getByRole("button", { name: /^Hinweise/ }).click();
    await shot(page, "hinweise");
    await page.keyboard.press("Escape");
  });
  await attempt(page, "export", async () => {
    await page.getByRole("button", { name: "Export" }).first().click();
    await shot(page, "export-menue");
    const items = await page
      .getByRole("menuitem")
      .allInnerTexts()
      .catch(() => []);
    note(`Export-Menü: ${items.join(" | ")}`);
    await page.keyboard.press("Escape");
  });
  for (const name of [/PNG/, /Arbeitsfolge/]) {
    await attempt(page, `export-${name.source}`, async () => {
      await page.getByRole("button", { name: "Export" }).first().click();
      const item = page.getByRole("button", { name });
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 20_000 }),
        item.first().click(),
      ]);
      await download.saveAs(
        resolve(OUT, `export-${download.suggestedFilename()}`),
      );
      note(`Export ${name.source} → ${download.suggestedFilename()}`);
    });
  }
  await attempt(page, "szenarien", async () => {
    await page
      .getByRole("navigation", { name: "Hauptnavigation" })
      .getByRole("link", { name: "Szenarien" })
      .click();
    await shot(page, "szenarien");
  });
});

test("Qualifikation, Verteilungsvorschlag, Vergleich", async ({ page }) => {
  note("## Qualifikation und Vorschlag");
  await importExample(page, { allowance: "10" });
  await page.getByRole("link", { name: "Tabelle" }).click();
  await attempt(page, "qualifikation", async () => {
    // Nur Mitarbeiter 1 ist für C qualifiziert. Zwei Bedienformen: Ankreuzen (E51)
    // oder Stufen je Mitarbeiter (E53, Stufe 2 = selbstständig, 1 = unter Anleitung).
    const picker = page.getByRole("button", {
      name: /^Qualifi(ziert|kation) für C$/,
    });
    await picker.click();
    await shot(page, "qualifikation-auswahl");
    const stage = (employee: string) =>
      page.getByRole("group", { name: `Stufe von ${employee}` });
    if (await stage("Mitarbeiter 1").count()) {
      await stage("Mitarbeiter 1").getByRole("button", { name: "2" }).click();
      await stage("Mitarbeiter 2").getByRole("button", { name: "1" }).click();
    } else {
      await page
        .getByRole("list", { name: "Qualifizierte Mitarbeiter für C" })
        .getByRole("checkbox")
        .first()
        .click();
    }
    await page.keyboard.press("Escape");
    await page.getByLabel("Mitarbeiter von C").selectOption({ index: 2 });
    const dialog = page.getByRole("alertdialog");
    await dialog.waitFor();
    await shot(page, "rueckfrage-qualifikation");
    await dialog.getByRole("button", { name: "Trotzdem zuordnen" }).click();
    await shot(page, "qualifikation-warnung-tabelle");
  });
  await attempt(page, "qualifikation-diagramm", async () => {
    await page.getByRole("link", { name: "Diagramm" }).click();
    await shot(page, "qualifikation-warnung-diagramm");
  });
  const sheet = page.getByRole("dialog", { name: "Verteilung vorschlagen" });
  await attempt(page, "vorschlag", async () => {
    await page.getByRole("button", { name: "Verteilung vorschlagen" }).click();
    await sheet.getByRole("button", { name: "Berechnen" }).click();
    await shot(page, "vorschlag-rechnet");
    await expect(sheet.getByRole("region", { name: "Ergebnis" })).toBeVisible({
      timeout: 30_000,
    });
    await shot(page, "vorschlag-ergebnis");
    await shot(page, "vorschlag-ergebnis-ganz", true);
    await page.setViewportSize({ width: 1366, height: 768 });
    await shot(page, "vorschlag-ergebnis-laptop");
    await page.setViewportSize({ width: 1920, height: 1080 });
  });
  await attempt(page, "vorschlag-vergleich", async () => {
    await sheet
      .getByRole("button", {
        name: "Als neues Szenario anlegen und vergleichen",
      })
      .click();
    await expect(page).toHaveURL(/vergleich=1/);
    await shot(page, "vorschlag-vergleich");
  });
});

/** Sonderfälle: Prozesszeit (hält Station / nicht), gemeinsame Arbeitsgänge, Qualifikation. */
async function specialWorkbook(): Promise<Buffer> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await createTemplate());
  const sheet = book.getWorksheet("Arbeitsgänge")!;
  const headers: string[] = [];
  sheet.getRow(1).eachCell((cell, col) => (headers[col] = String(cell.value)));
  const rows: Record<string, unknown>[] = [
    { id: "A", st: "T17", d: "Grundieren", t: 3, ma: "Mitarbeiter 1", n: 1 },
    {
      id: "B",
      st: "T17",
      d: "Ablüften",
      t: 4,
      n: 2,
      v: "A",
      art: "Prozess",
      halt: "ja",
    },
    {
      id: "C",
      st: "T17",
      d: "Lackieren",
      t: 2,
      ma: "Mitarbeiter 1",
      n: 3,
      v: "B",
    },
    {
      id: "D",
      st: "T17",
      d: "Dach heben",
      t: 1.5,
      ma: "Mitarbeiter 1",
      n: 4,
      g: "G1",
    },
    {
      id: "E",
      st: "T17",
      d: "Dach heben",
      t: 1.5,
      ma: "Mitarbeiter 2",
      n: 5,
      g: "G1",
    },
    {
      id: "F",
      st: "T18",
      d: "Trocknen",
      t: 6,
      n: 6,
      art: "Prozess",
      halt: "nein",
    },
    {
      id: "G",
      st: "T18",
      d: "Prüfen",
      t: 2.25,
      ma: "Mitarbeiter 3",
      n: 7,
      q: "3",
    },
  ];
  for (const r of rows) {
    const values: Record<string, unknown> = {
      "Arbeitsgang-ID": r.id,
      Station: r.st,
      "Arbeitsgang/Beschreibung": r.d,
      Zeit_min: r.t,
      Mitarbeiter: r.ma ?? null,
      Reihenfolge: r.n,
      "Vorgänger-IDs": r.v ?? null,
      Zeitart: r.art ?? null,
      "Hält Station": r.halt ?? null,
      Gruppe: r.g ?? null,
      Qualifiziert: r.q ?? null,
    };
    const row: unknown[] = [];
    for (const [name, value] of Object.entries(values)) {
      const col = headers.indexOf(name);
      if (col > 0) row[col] = value;
    }
    sheet.addRow(row);
  }
  return Buffer.from(await book.xlsx.writeBuffer());
}

test("Prozesszeit und gemeinsame Arbeitsgänge", async ({ page }) => {
  note("## Prozesszeit und Gruppe");
  await page.goto("/import");
  await page.getByLabel("Excel-Datei (.xlsx)").setInputFiles({
    name: "Sonderfaelle.xlsx",
    mimeType: XLSX_MIME,
    buffer: await specialWorkbook(),
  });
  await page.waitForTimeout(1500);
  await shot(page, "sonder-import", true);
  await attempt(page, "sonder-anlegen", async () => {
    await page.getByLabel("Taktzeit [min]").fill("10,00");
    await page.getByLabel("Zuschlag [%]").fill("0");
    await page.getByRole("button", { name: "Szenario anlegen" }).click();
    await expect(page).toHaveURL(/\/szenario\?ist=/);
    await page.getByRole("button", { name: "An Fenster anpassen" }).click();
    await shot(page, "sonder-stationen");
  });
  await attempt(page, "sonder-prozess", async () => {
    await step(page, "B").click();
    await shot(page, "sonder-details-prozess");
    await page.keyboard.press("Escape");
  });
  await attempt(page, "sonder-gruppe", async () => {
    await step(page, "D").click();
    await shot(page, "sonder-details-gruppe");
    await page.keyboard.press("Escape");
  });
  await attempt(page, "sonder-mitarbeiter", async () => {
    await page
      .getByRole("group", { name: "Ansicht" })
      .getByRole("button", { name: "Mitarbeiter", exact: true })
      .click();
    await shot(page, "sonder-mitarbeiter");
  });
  await attempt(page, "sonder-tabelle", async () => {
    await page.getByRole("link", { name: "Tabelle" }).click();
    await shot(page, "sonder-tabelle", true);
  });
});

test.afterEach(() => {
  writeFileSync(resolve(OUT, "ablauf.md"), log.join("\n"));
});
