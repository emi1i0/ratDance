// Simulador de balance: corre muchas partidas sin gráficos y muestra una tabla.
//
//   npm run sim                      armas, con perks al azar
//   npm run sim -- perks             cada arma concentrada en cada perk
//   npm run sim -- personajes        cada arma con cada personaje
//   npm run sim -- temas             cada arma con cada tema en todas las que se elige
//   npm run sim -- jefas             cada arma con cada jefa de los puestos que se sortean
//
// Opciones: --runs=200  --skill=novato|medio|bueno|perfecto  --weapon=ID  --character=ID
//           --perks=volley,volley,cheddar (los busca en ese orden)
import { availableParallelism, tmpdir } from "node:os";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";

if (isMainThread) await main();
else {
  const { simulate } = await import(workerData.bundle);
  parentPort.on("message", (jobs) => parentPort.postMessage(jobs.map((job) => ({ row: job.row, ...simulate(job) }))));
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args.find((a) => !a.startsWith("--")) ?? "armas";
  const flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
  const dir = mkdtempSync(join(tmpdir(), "ratdance-sim-"));
  try {
    const bundle = await build(dir);
    const { WEAPONS, CHARACTERS, PERKS, SKILLS, THEMES, WAVES, RAT_TYPES } = await import(bundle);
    const pick = (name, all) => {
      if (!flags[name]) return Object.keys(all);
      return flags[name].split(",").map((id) => {
        if (!all[id]) throw new Error(`--${name}: "${id}" no existe. Opciones: ${Object.keys(all).join(", ")}`);
        return id;
      });
    };
    const runs = Number(flags.runs ?? 200);
    if (!(runs >= 1)) throw new Error("--runs tiene que ser un número mayor que 0");
    const skill = pick("skill", SKILLS).length === 1 ? flags.skill : "medio";
    const fixedPerks = flags.perks ? pick("perks", PERKS) : [];
    for (const id of new Set(fixedPerks)) {
      const max = PERKS[id].levels.length;
      if (fixedPerks.filter((p) => p === id).length > max) throw new Error(`--perks: "${id}" llega hasta nivel ${max}`);
    }

    const rows = [];
    for (const weapon of pick("weapon", WEAPONS)) {
      if (mode === "armas") {
        rows.push({ name: WEAPONS[weapon].name, weapon, character: flags.character ?? "cook", perks: fixedPerks });
      } else if (mode === "personajes") {
        for (const character of pick("character", CHARACTERS)) {
          rows.push({ name: `${WEAPONS[weapon].name} + ${CHARACTERS[character].name}`, weapon, character, perks: fixedPerks });
        }
      } else if (mode === "temas") {
        for (const [theme, { name }] of Object.entries(THEMES)) {
          rows.push({ name: `${WEAPONS[weapon].name} + ${name}`, weapon, character: flags.character ?? "cook", perks: fixedPerks, theme });
        }
      } else if (mode === "jefas") {
        for (const boss of WAVES.flatMap(({ bosses = [] }) => (bosses.length > 1 ? bosses : []))) {
          rows.push({ name: `${WEAPONS[weapon].name} + ${RAT_TYPES[boss].name}`, weapon, character: flags.character ?? "cook", perks: fixedPerks, boss });
        }
      } else if (mode === "perks") {
        const character = flags.character ?? "cook";
        rows.push({ name: `${WEAPONS[weapon].name} + al azar`, weapon, character, perks: [] });
        for (const [id, perk] of Object.entries(PERKS)) {
          const fan = WEAPONS[weapon].projectiles > 1;
          if (perk.noSplash && WEAPONS[weapon].splash) continue;
          if (perk.directHit && (WEAPONS[weapon].splash || WEAPONS[weapon].returns)) continue;
          if (fan ? perk.singleShot : perk.needsFan) continue; // no se lo ofrecerían
          rows.push({ name: `${WEAPONS[weapon].name} + ${perk.name}`, weapon, character, perks: perk.levels.map(() => id) });
        }
      } else throw new Error(`Modo "${mode}" desconocido. Usá: armas, perks, personajes, temas o jefas`);
    }
    pick("character", CHARACTERS); // valida el id también en los modos que usan uno solo

    const start = performance.now();
    const results = await runAll(bundle, rows, runs, skill);
    print(rows, results);
    const seconds = ((performance.now() - start) / 1000).toFixed(1);
    console.log(`\n${rows.length * runs} partidas en ${seconds} s · jugador ${skill} · ${runs} por fila`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Empaqueta sim.ts y los sistemas del juego para Node. */
async function build(dir) {
  const { build } = await import("vite");
  await build({
    configFile: false,
    logLevel: "error",
    root: fileURLToPath(new URL("../..", import.meta.url)),
    plugins: [
      {
        // Los proyectiles se pintan en un canvas, que en Node no existe. Solo son el dibujo.
        name: "sin-dibujo",
        enforce: "pre",
        load(id) {
          if (!id.endsWith("/src/scene/projectileModels.ts")) return null;
          return `const vector = () => ({ x: 0, copyFrom() { return this; }, addInPlace() { return this; }, add() { return this; } });
            export const PROJECTILES = new Proxy({}, { get: () => ({ spin: 0 }) });
            export const createProjectile = () => ({ position: vector(), rotation: vector(), lookAt() {}, dispose() {} });`;
        },
      },
    ],
    ssr: { noExternal: true },
    build: { ssr: fileURLToPath(new URL("sim.ts", import.meta.url)), outDir: dir, emptyOutDir: false, minify: false },
  });
  return pathToFileURL(join(dir, "sim.js")).href;
}

/** Reparte las partidas entre varios hilos, dejando dos núcleos libres para no trabar la máquina. */
async function runAll(bundle, rows, runs, skill) {
  const jobs = rows.flatMap((row, i) =>
    // Todas las filas usan las mismas semillas: se comparan sobre las mismas partidas.
    Array.from({ length: runs }, (_, seed) => ({ row: i, skill, seed, ...row })),
  );
  const batches = [];
  while (jobs.length) batches.push(jobs.splice(0, 10));
  const results = rows.map(() => []);
  const threads = Math.max(1, Math.min(batches.length, availableParallelism() - 2));
  await Promise.all(
    Array.from({ length: threads }, () => {
      const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { bundle } });
      return new Promise((resolve, reject) => {
        const next = () => (batches.length ? worker.postMessage(batches.shift()) : resolve(worker.terminate()));
        worker.on("message", (done) => {
          for (const result of done) results[result.row].push(result);
          next();
        });
        worker.on("error", reject);
        next();
      });
    }),
  );
  return results;
}

/** Entre qué valores está el porcentaje real, con 95% de confianza (intervalo de Wilson). */
function interval(p, n) {
  const z = 1.96;
  const center = p + (z * z) / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  const scale = 1 + (z * z) / n;
  return [(center - margin) / scale, (center + margin) / scale];
}

/** Las 3 oleadas donde más se pierde, con el porcentaje de todas las partidas. */
function deadliest(list) {
  const deaths = new Map();
  for (const r of list) if (!r.won) deaths.set(r.wave, (deaths.get(r.wave) ?? 0) + 1);
  const top = [...deaths].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return top.map(([wave, count]) => `${wave}: ${Math.round((count / list.length) * 100)}%`).join(" ") || "-";
}

function print(rows, results) {
  const mean = (list, f) => list.reduce((sum, r) => sum + f(r), 0) / list.length;
  const table = rows.map((row, i) => {
    const list = results[i];
    const wins = mean(list, (r) => (r.won ? 1 : 0));
    const [low, high] = interval(wins, list.length);
    const winners = list.filter((r) => r.won);
    return {
      Build: row.name,
      "Gana %": Math.round(wins * 100),
      "Rango real": `${Math.round(low * 100)}-${Math.round(high * 100)}`,
      "Oleada media": mean(list, (r) => r.wave).toFixed(1),
      "Daño recibido": Math.round(mean(list, (r) => r.damageTaken)),
      "Segundos al ganar": winners.length ? Math.round(mean(winners, (r) => r.time)) : "-",
      "Muere más en": deadliest(list),
      Queso: Math.round(mean(list, (r) => r.money)),
    };
  });
  const headers = Object.keys(table[0]);
  const width = (h) => Math.max(h.length, ...table.map((r) => String(r[h]).length));
  const line = (cells) => cells.map((c, i) => (i ? String(c).padStart(width(headers[i])) : String(c).padEnd(width(headers[i])))).join("  ");
  console.log(line(headers));
  console.log(headers.map((h) => "-".repeat(width(h))).join("  "));
  for (const row of table) console.log(line(Object.values(row)));
}
