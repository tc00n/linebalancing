// Automatische Prüfungen für die Marktreife-Prüfung (nur lesend).
// Aufruf aus dem Repository:
//   node .claude/skills/marktreife-review/scripts/run-checks.mjs [--schnell]
// --schnell: ohne Typprüfung, ESLint und Unit-Tests.
// Wendet keine Migration an (nur Probelauf), pusht nicht, schreibt nicht in die Cloud.
// Zugangsdaten werden in allen Ausgaben ausgeblendet.
// Ergebnis: Bildschirm und %TEMP%\linebalancing-marktreife\ergebnis.md (anderer Ort: MARKTREIFE_OUT).
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const quick = process.argv.includes("--schnell");
const outDir =
  process.env.MARKTREIFE_OUT ?? join(tmpdir(), "linebalancing-marktreife");
const hasEnv = existsSync(join(root, ".env.local"));

// ---------------------------------------------------------------- Hilfen

const SECRET_PATTERNS = [
  /postgres(?:ql)?:\/\/\S+/g,
  /sb_(?:secret|publishable)_[A-Za-z0-9_-]{8,}/g,
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  /gh[opsu]_[A-Za-z0-9]{20,}/g,
];
const ANSI = /\x1b\[[0-9;]*m/g;
const redact = (text) =>
  SECRET_PATTERNS.reduce(
    (t, p) => t.replace(p, "[ausgeblendet]"),
    String(text).replace(ANSI, ""),
  );

function run(command, timeoutMin = 5) {
  const started = Date.now();
  const r = spawnSync(command, {
    cwd: root,
    shell: true,
    encoding: "utf8",
    timeout: timeoutMin * 60_000,
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    ok: r.status === 0,
    timedOut: r.error?.code === "ETIMEDOUT",
    seconds: Math.round((Date.now() - started) / 1000),
    stdout: redact(r.stdout ?? ""),
    output: redact(`${r.stdout ?? ""}\n${r.stderr ?? ""}`).trim(),
  };
}

const read = (path) => {
  try {
    return readFileSync(join(root, path), "utf8");
  } catch {
    return null;
  }
};
const exists = (path) => existsSync(join(root, path));

const SKIP_DIRS = new Set([
  "node_modules",
  ".next",
  ".next-e2e",
  ".git",
  "test-results",
  "playwright-report",
]);
function walk(dir, filter = () => true) {
  const abs = join(root, dir);
  if (!existsSync(abs)) return [];
  const result = [];
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walk(rel, filter));
    else if (filter(rel)) result.push(rel);
  }
  return result;
}
const slash = (p) => p.replaceAll("\\", "/");

/** Fundstellen eines Musters als „datei:zeile“. */
function grep(files, pattern) {
  const hits = [];
  for (const file of files) {
    const text = read(file);
    if (text === null) continue;
    text.split(/\r?\n/).forEach((line, i) => {
      if (pattern.test(line)) hits.push(`${slash(file)}:${i + 1}`);
    });
  }
  return hits;
}
const short = (list, n = 4) =>
  list.length <= n
    ? list.join(", ")
    : `${list.slice(0, n).join(", ")} … (+${list.length - n})`;
const tail = (text, lines = 12) =>
  text.split(/\r?\n/).filter(Boolean).slice(-lines).join("\n");

// ---------------------------------------------------------------- Bericht

const sections = [];
let current;
function section(title) {
  current = { title, rows: [], details: [] };
  sections.push(current);
  console.log(`\n## ${title}`);
}
/** status: OK | Hinweis | FEHLER | übersprungen | vorhanden | fehlt | Zahl */
function row(name, status, note = "") {
  current.rows.push({ name, status, note });
  console.log(`- ${name}: ${status}${note ? " · " + note : ""}`);
}
function detail(title, text) {
  if (!text) return;
  current.details.push({ title, text });
  console.log(text.replace(/^/gm, "    "));
}

// ---------------------------------------------------------------- 1. Arbeitsstand

section("Arbeitsstand");
{
  const head = run("git log -1 --format=%h%x20%s", 1).output;
  const branch = run("git status -sb", 1).output.split(/\r?\n/)[0];
  // stdout statt output: Die führende Leerstelle gehört zum Status („ M“).
  const porcelain = run("git status --porcelain", 1)
    .stdout.split(/\r?\n/)
    .filter(Boolean);
  const count = (re) => porcelain.filter((l) => re.test(l)).length;
  const aheadBehind = run(
    "git rev-list --left-right --count origin/main...HEAD",
    1,
  );
  row("Letzter Commit", head || "unbekannt");
  row("Zweig", branch.replace(/^## /, ""));
  row(
    "Nicht committet",
    String(porcelain.length),
    porcelain.length
      ? `${count(/^ ?M/)} geändert, ${count(/^\?\?/)} neu, ${count(/^ ?D/)} gelöscht`
      : "Arbeitsverzeichnis sauber",
  );
  if (aheadBehind.ok) {
    const [behind, ahead] = aheadBehind.output.split(/\s+/).map(Number);
    row(
      "Abstand zu origin/main",
      behind || ahead ? "Hinweis" : "OK",
      `${ahead} voraus, ${behind} zurück (Stand des letzten git fetch)`,
    );
  }
  if (porcelain.length)
    detail("Nicht committete Dateien", porcelain.join("\n"));
}

// ---------------------------------------------------------------- 2. Code

section("Code");
const codeChecks = [
  ["Typprüfung", "npm run typecheck", 10, null],
  ["ESLint", "npm run lint", 10, null],
  ["Unit-Tests", "npm test", 10, /Tests\s+\d+[^\n]*/],
];
for (const [name, command, timeout, summary] of codeChecks) {
  if (quick) {
    row(name, "übersprungen", "--schnell");
    continue;
  }
  const r = run(command, timeout);
  const note = summary ? (r.output.match(summary)?.[0] ?? "") : "";
  row(name, r.timedOut ? "Zeitüberschreitung" : r.ok ? "OK" : "FEHLER", note);
  if (!r.ok) {
    detail(`${name}: Auszug`, tail(r.output));
    if (/reading 'config'/.test(r.output))
      detail(
        "Hinweis",
        "Vitest-Startfehler „reading 'config'“: tritt in Git Bash auf, in PowerShell nicht (Befund T7 vom 01.12.2026). In PowerShell wiederholen, bevor es ein Befund wird.",
      );
  }
}

// ---------------------------------------------------------------- 3. Abhängigkeiten

section("Abhängigkeiten");
{
  const pkg = JSON.parse(read("package.json") ?? "{}");
  const deps = pkg.dependencies ?? {};
  const audit = run("npm audit --omit=dev --json", 3);
  try {
    const data = JSON.parse(audit.stdout);
    const vulns = data.vulnerabilities ?? {};
    const meta = data.metadata?.vulnerabilities ?? {};
    const total =
      meta.total ??
      ["info", "low", "moderate", "high", "critical"].reduce(
        (s, k) => s + (meta[k] ?? 0),
        0,
      );
    const bySeverity = ["critical", "high", "moderate", "low"]
      .filter((s) => meta[s])
      .map((s) => `${meta[s]} ${s}`)
      .join(", ");
    row(
      "npm audit (Produktion)",
      total ? "Hinweis" : "OK",
      total ? `${total} Hinweise: ${bySeverity}` : "keine Hinweise",
    );
    // Über welche direkte Abhängigkeit kommt jedes Paket in den Produktionsbaum?
    const lines = [];
    for (const [name, v] of Object.entries(vulns)) {
      let via = "direkt";
      if (!v.isDirect) {
        const ls = run(`npm ls ${name} --omit=dev --json`, 1);
        try {
          via = Object.keys(JSON.parse(ls.stdout).dependencies ?? {}).join(
            ", ",
          );
        } catch {
          via = "unbekannt";
        }
      }
      const fix = v.fixAvailable
        ? typeof v.fixAvailable === "object"
          ? `Korrektur: ${v.fixAvailable.name}@${v.fixAvailable.version}${v.fixAvailable.isSemVerMajor ? " (größere Version)" : ""}`
          : "Korrektur über npm audit fix"
        : "keine Korrektur";
      lines.push(
        `${name} (${v.severity}) · ${via === "direkt" ? "direkte Abhängigkeit" : `über ${via || "?"}`} · ${fix}`,
      );
    }
    detail("Betroffene Pakete", lines.join("\n"));
  } catch {
    row("npm audit (Produktion)", "FEHLER", "Ausgabe nicht lesbar");
    detail("npm audit: Auszug", tail(audit.output));
  }

  const CLI_TOOLS = [
    "shadcn",
    "supabase",
    "prettier",
    "eslint",
    "typescript",
    "vitest",
    "tsx",
    "playwright",
    "@playwright/test",
  ];
  const misplaced = CLI_TOOLS.filter((t) => t in deps);
  row(
    "Werkzeuge unter dependencies",
    misplaced.length ? "Hinweis" : "OK",
    misplaced.length
      ? `${misplaced.join(", ")} gehören nach devDependencies`
      : "",
  );

  const outdated = run("npm outdated --json", 3);
  try {
    const data = JSON.parse(outdated.stdout || "{}");
    const entries = Object.entries(data);
    const key = entries.filter(([n]) =>
      /^(next|react|react-dom|@supabase\/|exceljs)/.test(n),
    );
    row(
      "Veraltete Pakete",
      entries.length ? "Hinweis" : "OK",
      `${entries.length} insgesamt${key.length ? "; wichtig: " + key.map(([n, v]) => `${n} ${v.current} → ${v.latest}`).join(", ") : ""}`,
    );
  } catch {
    row("Veraltete Pakete", "übersprungen", "Ausgabe nicht lesbar");
  }
}

// ---------------------------------------------------------------- 4. Datenbank

section("Datenbank");
{
  const migrations = walk("supabase/migrations", (f) => f.endsWith(".sql"))
    .map(slash)
    .sort();
  row(
    "Migrationen",
    String(migrations.length),
    `neueste: ${migrations.at(-1)?.split("/").pop() ?? "–"}`,
  );
  const copies = migrations.filter((f) =>
    /function\s+app_private\.write_scenario/.test(read(f) ?? ""),
  );
  row(
    "write_scenario vollständig definiert in",
    `${copies.length} Migrationen`,
    copies.length > 2 ? "kopierter Funktionsrumpf (Befund T5)" : "",
  );
  if (!hasEnv) {
    row("Migrationsvorschau", "übersprungen", "keine .env.local");
  } else {
    const r = run("npm run db:migrate:preview", 3);
    const pending = r.output.match(/"migrations":\[([^\]]*)\]/)?.[1];
    if (pending === undefined)
      row(
        "Migrationsvorschau",
        r.ok ? "Hinweis" : "FEHLER",
        "Ergebnis nicht erkannt",
      );
    else
      row(
        "Migrationsvorschau",
        pending ? "Hinweis" : "OK",
        pending
          ? `AUSSTEHEND: ${pending} – Code und Migration nur gemeinsam ausliefern (T3)`
          : "Datenbank aktuell",
      );
    if (pending === undefined)
      detail("Migrationsvorschau: Auszug", tail(r.output));
  }
}

// ---------------------------------------------------------------- 5. Strukturmerkmale

section("Strukturmerkmale (Hinweise, im Code nachsehen)");
{
  const src = walk("src", (f) => /\.(tsx?|mjs)$/.test(f));
  const appFiles = walk("src/app", () => true).map(slash);
  const pkgText = read("package.json") ?? "";
  const feature = (name, present, where, missingNote) =>
    row(name, present ? "vorhanden" : "fehlt", present ? where : missingNote);

  const errorPages = appFiles.filter((f) =>
    /(^|\/)(error|global-error)\.tsx$/.test(f),
  );
  feature(
    "Fehlerseiten (error.tsx, global-error.tsx)",
    errorPages.length,
    short(errorPages),
    "T2",
  );
  const monitoring = pkgText.match(
    /"(@sentry\/[^"]+|@opentelemetry\/[^"]+|@vercel\/(?:analytics|speed-insights|otel)|@datadog\/[^"]+|logrocket|@highlight-run\/[^"]+|@bugsnag\/[^"]+|rollbar|@axiomhq\/[^"]+)"/g,
  );
  feature("Fehlerüberwachung", monitoring, short(monitoring ?? []), "T2");

  const headerFiles = [
    "next.config.ts",
    "next.config.mjs",
    "next.config.js",
    "src/proxy.ts",
    "src/middleware.ts",
  ].filter(exists);
  const headers = grep(
    headerFiles,
    /Content-Security-Policy|frame-ancestors|X-Frame-Options|Referrer-Policy|Strict-Transport-Security/,
  );
  feature("Sicherheits-Header", headers.length, short(headers), "I5");

  const unload = grep(src, /beforeunload/);
  feature(
    "Warnung beim Schließen mit ungespeicherten Änderungen",
    unload.length,
    short(unload),
    "T1",
  );
  const offline = grep(
    src,
    /addEventListener\(\s*["']online|navigator\.onLine|outbox|Outbox/,
  );
  feature(
    "Offline-Warteschlange / Wiederholen",
    offline.length,
    short(offline),
    "T1, F37",
  );

  const legal = [
    ...appFiles.filter((f) =>
      /\/(impressum|datenschutz|privacy|legal)\//i.test(f),
    ),
    ...grep(src, /Impressum|Datenschutzhinweis|Datenschutzerklärung/),
  ];
  feature("Impressum / Datenschutzhinweise", legal.length, short(legal), "I2");

  const docs = walk("docs", (f) => f.endsWith(".md")).map(slash);
  const fileCheck = (name, paths, note) => {
    const found = paths.filter(exists);
    feature(name, found.length, found.join(", "), note);
  };
  fileCheck("Lizenz (LICENSE)", ["LICENSE", "LICENSE.md", "LICENSE.txt"], "I9");
  fileCheck("Änderungsprotokoll (CHANGELOG)", ["CHANGELOG.md"], "I8");
  fileCheck("Betriebsdokumentation", ["docs/BETRIEB.md"], "I4, I7");
  const manual = docs.filter((f) => /handbuch|anleitung|benutzer/i.test(f));
  feature(
    "Benutzerhandbuch / Anleitung",
    manual.length,
    short(manual),
    "I7, N4",
  );

  const sso = grep(src, /signInWithSSO|saml|signInWithOAuth|azure|entra/i);
  feature("Firmenanmeldung (SSO)", sso.length, short(sso), "I6");
  const otp = grep(src, /signInWithOtp/);
  const closed = grep(src, /shouldCreateUser\s*:\s*false/);
  row(
    "Registrierung",
    otp.length && !closed.length ? "Hinweis" : "OK",
    otp.length && !closed.length
      ? `offen: signInWithOtp ohne shouldCreateUser: false (${short(otp)}) – I5`
      : "begrenzt",
  );

  const browsers = [
    ...new Set(
      [
        "playwright.config.ts",
        "playwright.auth.config.ts",
        "playwright.cloud.config.ts",
      ]
        .map((f) => read(f) ?? "")
        .flatMap((t) =>
          [...t.matchAll(/name:\s*["']([^"']+)["']/g)].map((m) => m[1]),
        ),
    ),
  ];
  row(
    "Getestete Browser",
    browsers.length ? browsers.join(", ") : "keine erkannt",
    browsers.length === 1 ? "nur einer (I-k)" : "",
  );

  // Berichte nicht mitzählen: Sie nennen Staging als Empfehlung, nicht als Stand.
  const staging = grep(
    docs.filter((f) => !f.startsWith("docs/reviews/")),
    /staging|Testumgebung|Staging-Projekt/i,
  );
  row(
    "Staging/Testumgebung in der Doku",
    String(staging.length),
    staging.length ? short(staging) : "nicht erwähnt (I1)",
  );
  const vercelEnv = (read("docs/CLOUD_SETUP.md") ?? "")
    .split(/\r?\n/)
    .find((l) => /Umgebungsvariablen in Vercel/.test(l));
  if (vercelEnv) detail("CLOUD_SETUP.md zu Vercel-Variablen", vercelEnv.trim());

  const migrations = walk("supabase/migrations", (f) => f.endsWith(".sql"));
  const fixedDomain = grep(migrations, /insert into public\.staff_domains/i);
  const fixedTakt = grep(
    walk(
      "src/domain/staffing",
      (f) => f.endsWith(".ts") && !f.includes(".test."),
    ),
    /taktMin:\s*\d+/,
  );
  row(
    "Fest eingebaute Kundenwerte",
    fixedDomain.length + fixedTakt.length ? "Hinweis" : "OK",
    short([...fixedDomain, ...fixedTakt]) +
      (fixedDomain.length + fixedTakt.length ? " (I10)" : ""),
  );

  const big = src
    .filter((f) => !/\.test\./.test(f))
    .map((f) => [slash(f), (read(f) ?? "").split(/\r?\n/).length])
    .filter(([, n]) => n > 800)
    .sort((a, b) => b[1] - a[1]);
  row(
    "Dateien über 800 Zeilen",
    String(big.length),
    big.map(([f, n]) => `${f.split("/").pop()} (${n})`).join(", "),
  );
}

// ---------------------------------------------------------------- 6. Doku-Stand

section("Doku-Stand und Umfang");
{
  const tests = read("docs/spezifikation/03_TESTS.md") ?? "";
  const open = (tests.match(/^\s*- \[ \]/gm) ?? []).length;
  const done = (tests.match(/^\s*- \[x\]/gim) ?? []).length;
  row(
    "Abnahmecheckliste 03_TESTS",
    done ? `${done} von ${open + done} abgehakt` : `0 von ${open} abgehakt`,
    done < open + done ? "N2" : "",
  );

  const decisions = read("docs/OFFENE_ENTSCHEIDUNGEN.md") ?? "";
  const status = new Map();
  for (const line of decisions.split(/\r?\n/)) {
    const table = line.match(/^\|\s*(E\d+[a-z]?)\b/);
    const bold = line.match(/^\*\*(E\d+[a-z]?)\b/);
    const id = table?.[1] ?? bold?.[1];
    if (!id) continue;
    // Bei Tabellen zählt die letzte Spalte (Status), bei Absätzen der fett gesetzte Anfang.
    const text = table
      ? (line
          .split("|")
          .filter((c) => c.trim())
          .at(-1) ?? "")
      : (line.match(/^\*\*[^*]*\*\*/)?.[0] ?? line);
    const isOpen = /\boffen\b/i.test(text);
    const isDecided = /entschieden|geliefert|entfällt/i.test(text);
    if (isOpen) status.set(id, isDecided ? "teils" : "offen");
  }
  const byNumber = (a, b) => a.localeCompare(b, "de", { numeric: true });
  const openIds = [...status]
    .filter(([, s]) => s === "offen")
    .map(([id]) => id)
    .sort(byNumber);
  const partIds = [...status]
    .filter(([, s]) => s === "teils")
    .map(([id]) => id)
    .sort(byNumber);
  row(
    "Offene Entscheidungen",
    String(openIds.length),
    `${openIds.join(", ")}${partIds.length ? `; teilweise offen: ${partIds.join(", ")}` : ""}`,
  );

  const reviews = walk("docs/reviews", (f) => f.endsWith(".md"))
    .map((f) => slash(f).split("/").pop())
    .sort()
    .reverse();
  row("Berichte in docs/reviews", String(reviews.length), short(reviews, 5));
  const lastMarket = reviews.find((r) => r.includes("marktreife"));
  row(
    "Letzter Marktreife-Bericht",
    lastMarket ?? "keiner",
    lastMarket ? "Befunde neu bewerten, Kennungen beibehalten" : "",
  );

  const plan = read("docs/ENTWICKLUNGSPLAN.md") ?? "";
  const stands = [...plan.matchAll(/Stand (\d{2}\.\d{2}\.\d{4})/g)].map(
    (m) => m[1],
  );
  row("Letzter Eintrag im Entwicklungsplan", stands.at(-1) ?? "unbekannt");

  const src = walk("src", (f) => /\.(tsx?)$/.test(f));
  const prodLines = src
    .filter((f) => !/\.test\./.test(f))
    .reduce((s, f) => s + (read(f) ?? "").split(/\r?\n/).length, 0);
  const unitFiles = [
    ...src,
    ...walk("scripts", (f) => /\.test\.ts$/.test(f)),
    ...walk("tests/unit", () => true),
  ].filter((f) => /\.test\.tsx?$/.test(f));
  const e2e = walk("tests/e2e", (f) => f.endsWith(".spec.ts"));
  const e2eCount = e2e.reduce(
    (s, f) => s + ((read(f) ?? "").match(/^\s*test\(/gm) ?? []).length,
    0,
  );
  row(
    "Umfang",
    `${prodLines} Zeilen`,
    `TypeScript in src ohne Tests; ${unitFiles.length} Unit-Testdateien; ${e2e.length} Browsertestdateien mit ${e2eCount} Tests`,
  );
}

// ---------------------------------------------------------------- 7. CI

section("CI auf GitHub");
{
  const gh = ["gh", '"C:\\Program Files\\GitHub CLI\\gh.exe"'].find(
    (cmd) => run(`${cmd} --version`, 1).ok,
  );
  if (!gh)
    row(
      "Letzte Läufe",
      "übersprungen",
      "GitHub-CLI nicht installiert oder nicht angemeldet",
    );
  else {
    const r = run(
      `${gh} run list --limit 5 --json headSha,status,conclusion,displayTitle --jq ".[] | \\"\\(.headSha[0:7]) \\(.status) \\(.conclusion) \\(.displayTitle)\\""`,
      2,
    );
    const first = r.output.split(/\r?\n/)[0] ?? "";
    row(
      "Letzter Lauf",
      r.ok ? (/success/.test(first) ? "OK" : "Hinweis") : "FEHLER",
      first,
    );
    if (r.ok) detail("Letzte 5 Läufe", r.output);
  }
}

// ---------------------------------------------------------------- Ausgabe

const now = new Date();
const md = [
  "# Automatische Prüfungen Marktreife",
  "",
  `Erstellt: ${now.toLocaleString("de-DE")} · Repository: ${root} · Modus: ${quick ? "schnell" : "voll"}`,
  "",
  "Alle Werte sind Hinweise, keine Befunde: im Code bzw. in der Doku nachsehen, bevor etwas in den Bericht kommt.",
  "",
  ...sections.flatMap((s) => [
    `## ${s.title}`,
    "",
    "| Prüfung | Ergebnis | Bemerkung |",
    "| --- | --- | --- |",
    ...s.rows.map(
      (r) =>
        `| ${r.name} | ${r.status} | ${String(r.note).replaceAll("|", "\\|")} |`,
    ),
    "",
    ...s.details.flatMap((d) => [
      `**${d.title}:**`,
      "",
      "```",
      d.text,
      "```",
      "",
    ]),
  ]),
].join("\n");

mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, "ergebnis.md");
writeFileSync(outFile, md, "utf8");
console.log(`\nErgebnis gespeichert: ${outFile}`);
