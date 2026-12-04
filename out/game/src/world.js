import { WORLD, VIEW } from './config.js';
import { createShip, updateShip } from './ship.js';
import { createPlanets, updatePlanets, updateSites, updateClusters } from './planets.js';
import { createRandom } from './random.js';

export function createWorld(seed) {
  const random = createRandom(seed);
  const ship = createShip(WORLD.width / 2, WORLD.height / 2);
  const { planets, sites, clusters } = createPlanets(random, WORLD);

  let crystalsTotal = 0;
  for (const p of planets) {
    for (const c of p.crystals) if (!c.collected) crystalsTotal++;
  }
  for (const c of clusters) if (!c.collected) crystalsTotal++;

  const camera = {
    x: ship.x - VIEW.width / 2,
    y: ship.y - VIEW.height / 2,
  };

  const state = {
    seed,
    world: WORLD,
    ship,
    planets,
    sites,
    clusters,
    camera,
    log: [],
    time: 0,
    crystalsCollected: 0,
    crystalsTotal,
    resources: 0,
    minerals: 0,
    discoveredCount: 0,
    sitesFound: 0,
    dockedCount: 0,
    score: 0,
    pingEffects: [],
    floatTexts: [],
    sectorName: makeSectorName(seed),
  };

  function addLog(text, color) {
    state.log.push({ text, color, time: 0 });
    if (state.log.length > 40) state.log.shift();
  }

  addLog('Stellar Drift expedition launched. Systems green.', '#9fd8ff');
  addLog('Fly near planets to chart them. Dock to mine minerals. Scan for signals.', '#c8d8ef');

  function discoverPlanet(planet) {
    state.discoveredCount++;
    state.score += 100;
    addLog(`Charted ${planet.name} — ${planet.type}.`, '#9ff0c8');
    addLog(planet.note, '#cfe6ff');
    state.pingEffects.push({ x: planet.x, y: planet.y, r: planet.radius, age: 0, life: 1.2, color: planet.colors[0] });
  }

  function collectCrystal(planet, crystal) {
    state.crystalsCollected++;
    state.resources += 10;
    state.score += 10;
    state.pingEffects.push({ x: crystal.x, y: crystal.y, r: 10, age: 0, life: 0.6, color: '#9dffea' });
    spawnFloat(`+10`, crystal.x, crystal.y - 8, '#9dffea');
    if (state.crystalsCollected === state.crystalsTotal) {
      addLog('All crystal shards secured. Rich sector!', '#ffd36a');
    } else if (state.crystalsCollected % 10 === 0) {
      addLog(`Resource haul: ${state.resources} units. Keep surveying.`, '#ffdca0');
    }
  }

  function collectClusterShard(crystal) {
    state.crystalsCollected++;
    state.resources += 8;
    state.score += 8;
    state.pingEffects.push({ x: crystal.x, y: crystal.y, r: 8, age: 0, life: 0.55, color: '#ffd978' });
    spawnFloat('+8', crystal.x, crystal.y - 8, '#ffd978');
  }

  function discoverSite(site) {
    state.sitesFound++;
    const gain = site.reward * 15;
    state.resources += gain;
    state.score += site.reward * 20;
    addLog(`Found ${site.name} (${site.kind}): ${site.note}`, '#ffdca0');
    state.pingEffects.push({ x: site.x, y: site.y, r: 12, age: 0, life: 1.0, color: '#ffd36a' });
    spawnFloat(`+${gain} minerals`, site.x, site.y - 16, '#ffd36a');
  }

  function dockAtPlanet(planet) {
    if (!planet.discovered) {
      planet.discovered = true;
      discoverPlanet(planet);
    }
    if (planet.docked) {
      addLog(`${planet.name} outpost already mined. Resources stable.`, '#b8cde8');
      return false;
    }
    planet.docked = true;
    state.dockedCount++;
    const minerals = planet.mineralYield;
    state.minerals += minerals;
    state.resources += minerals;
    state.score += minerals * 8;
    state.ship.fuel = Math.min(100, state.ship.fuel + 35);
    addLog(`Docked at ${planet.name}. +${minerals} minerals, fuel refilled.`, '#ffe08a');
    state.pingEffects.push({ x: planet.x, y: planet.y, r: planet.radius, age: 0, life: 1.4, color: '#ffd36a', ring: true, maxR: planet.radius + 90 });
    state.pingEffects.push({ x: planet.x, y: planet.y, r: planet.radius, age: 0, life: 0.9, color: '#8fffe6', dock: true });
    spawnFloat(`+${minerals} MINERALS`, planet.x, planet.y - planet.radius - 20, '#ffe08a', 1.6);
    if (state.dockedCount === state.planets.length) {
      addLog('All planetary outposts visited. Legendary expedition!', '#fff0a8');
    }
    return true;
  }

  function spawnFloat(text, x, y, color, life = 1.1) {
    state.floatTexts.push({ text, x, y, color, age: 0, life });
  }

  function step(dt, input) {
    state.time += dt;
    updateShip(state.ship, input, dt);

    const targetCamX = state.ship.x - VIEW.width / 2;
    const targetCamY = state.ship.y - VIEW.height / 2;
    const lerp = 1 - Math.pow(1 - 0.12, dt * 60);
    state.camera.x += (targetCamX - state.camera.x) * lerp;
    state.camera.y += (targetCamY - state.camera.y) * lerp;
    state.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, state.camera.x));
    state.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, state.camera.y));

    updatePlanets(state.planets, state.ship, dt, state.time, discoverPlanet, collectCrystal);
    updateSites(state.sites, state.ship, state.time, discoverSite);
    updateClusters(state.clusters, state.ship, state.time, collectClusterShard);

    for (const e of state.pingEffects) e.age += dt;
    state.pingEffects = state.pingEffects.filter((e) => e.age < e.life);
    for (const f of state.floatTexts) f.age += dt;
    state.floatTexts = state.floatTexts.filter((f) => f.age < f.life);
    for (const l of state.log) l.time += dt;
  }

  function reset(newSeed) {
    const nextSeed = newSeed ?? ((Math.random() * 0xffffffff) >>> 0);
    const fresh = createWorld(nextSeed);
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, fresh.state);
  }

  const api = { state, reset, step, addLog, discoverPlanet, dockAtPlanet };
  return api;
}

function makeSectorName(seed) {
  const a = ['Lumen', 'Vega', 'Orion', 'Helios', 'Nova', 'Cygnus', 'Aster', 'Rift'];
  const b = ['Drift', 'Reach', 'Expanse', 'Veil', 'Wake', 'Frontier', 'Run', 'Hollow'];
  return `${a[seed % a.length]} ${b[Math.floor(seed / 7) % b.length]}-${(seed % 90) + 10}`;
}
