// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// The state this connector publishes for shards: a stable schema of its own, so a change in the
// game's protos only touches this file. STATE lists every key with its type and label (the manifest
// is built from it), and toState(frame) turns one decoded telemetry frame into those keys.
//
// Left out on purpose: the player's name, money, location, crime stat, seat and contract, and the
// debug statistics. Only what a cockpit panel needs.

const L = (en, es, fr, pt) => ({ en, es, fr, pt });

export const STATE = [
  // The game
  ['game.state', 'string', L('Game state (menu, loading, in-game)', 'Estado del juego (menu, loading, in-game)', 'État du jeu (menu, loading, in-game)', 'Estado do jogo (menu, loading, in-game)')],
  ['game.menu-open', 'boolean', L('Pause menu open', 'Menú de pausa abierto', 'Menu pause ouvert', 'Menu de pausa aberto')],

  // The player
  ['player.locomotion', 'string', L('On foot, EVA or seated', 'A pie, EVA o sentado', 'À pied, EVA ou assis', 'A pé, EVA ou sentado')],
  ['player.seated', 'boolean', L('Seated', 'Sentado', 'Assis', 'Sentado')],
  ['player.role', 'string', L('Crew role (pilot, gunner, crew)', 'Puesto (pilot, gunner, crew)', 'Rôle (pilot, gunner, crew)', 'Função (pilot, gunner, crew)')],
  ['player.mode', 'string', L('Operator mode', 'Modo de operador', 'Mode opérateur', 'Modo de operador')],
  ['player.health', 'number', L('Health (%)', 'Salud (%)', 'Santé (%)', 'Saúde (%)')],
  ['player.armistice', 'boolean', L('In an armistice zone', 'En zona de armisticio', 'En zone d\'armistice', 'Em zona de armistício')],

  // The vehicle
  ['ship.present', 'boolean', L('In a vehicle', 'En un vehículo', 'Dans un véhicule', 'Em um veículo')],
  ['ship.name', 'string', L('Vehicle model', 'Modelo del vehículo', 'Modèle du véhicule', 'Modelo do veículo')],
  ['ship.manufacturer', 'string', L('Manufacturer', 'Fabricante', 'Constructeur', 'Fabricante')],
  ['ship.type', 'string', L('Vehicle type', 'Tipo de vehículo', 'Type de véhicule', 'Tipo de veículo')],
  ['ship.health', 'number', L('Vehicle health (%)', 'Salud del vehículo (%)', 'Santé du véhicule (%)', 'Saúde do veículo (%)')],
  ['ship.lights', 'boolean', L('Lights on', 'Luces encendidas', 'Phares allumés', 'Luzes acesas')],
  ['ship.doors-open', 'boolean', L('Doors open', 'Puertas abiertas', 'Portes ouvertes', 'Portas abertas')],
  ['ship.doors-locked', 'boolean', L('Doors locked', 'Puertas bloqueadas', 'Portes verrouillées', 'Portas trancadas')],
  ['ship.landed', 'boolean', L('Landed', 'Aterrizado', 'Posé', 'Pousado')],
  ['ship.gear', 'string', L('Landing gear (retracted, deploying…)', 'Tren (retracted, deploying…)', 'Train (retracted, deploying…)', 'Trem (retracted, deploying…)')],
  ['ship.gear-down', 'boolean', L('Landing gear down', 'Tren bajado', 'Train sorti', 'Trem baixado')],
  ['ship.vtol', 'string', L('VTOL (retracted, deploying…)', 'VTOL (retracted, deploying…)', 'VTOL (retracted, deploying…)', 'VTOL (retracted, deploying…)')],
  ['ship.vtol-on', 'boolean', L('VTOL on', 'VTOL activado', 'VTOL activé', 'VTOL ligado')],
  ['ship.transform', 'string', L('Transformation (retracted, deploying…)', 'Transformación (retracted, deploying…)', 'Transformation (retracted, deploying…)', 'Transformação (retracted, deploying…)')],
  ['ship.mode', 'string', L('Master mode (nav, scm, stealth)', 'Modo maestro (nav, scm, stealth)', 'Mode maître (nav, scm, stealth)', 'Modo mestre (nav, scm, stealth)')],
  ['ship.mode-spooled', 'boolean', L('Master mode spooled', 'Modo maestro listo', 'Mode maître prêt', 'Modo mestre pronto')],
  ['ship.night-vision', 'boolean', L('Night vision', 'Visión nocturna', 'Vision nocturne', 'Visão noturna')],

  // Flight assists (on while in effect)
  ['flight.coupled', 'boolean', L('Coupled', 'Acoplado', 'Couplé', 'Acoplado')],
  ['flight.esp', 'boolean', L('ESP', 'ESP', 'ESP', 'ESP')],
  ['flight.gsafe', 'boolean', L('G-Safe', 'G-Safe', 'G-Safe', 'G-Safe')],
  ['flight.cruise', 'boolean', L('Cruise control', 'Control de crucero', 'Régulateur de vitesse', 'Controle de cruzeiro')],
  ['flight.speed-limiter', 'boolean', L('Speed limiter', 'Limitador de velocidad', 'Limiteur de vitesse', 'Limitador de velocidade')],
  ['flight.proximity-assist', 'boolean', L('Proximity assist', 'Asistencia de proximidad', 'Assistance de proximité', 'Assistência de proximidade')],
  ['flight.proximity-assist-landing', 'boolean', L('Landing proximity assist', 'Asistencia de proximidad al aterrizar', 'Assistance de proximité à l\'atterrissage', 'Assistência de proximidade no pouso')],
  ['flight.stability', 'boolean', L('Stability assist', 'Asistencia de estabilidad', 'Assistance de stabilité', 'Assistência de estabilidade')],
  ['flight.core', 'boolean', L('IFCS core', 'Núcleo IFCS', 'Cœur IFCS', 'Núcleo IFCS')],
  ['flight.gravity-compensation', 'boolean', L('Gravity compensation', 'Compensación de gravedad', 'Compensation de gravité', 'Compensação de gravidade')],
  ['flight.wind-compensation', 'boolean', L('Wind compensation', 'Compensación de viento', 'Compensation du vent', 'Compensação de vento')],
  ['flight.command', 'boolean', L('Command behaviour', 'Comportamiento de mando', 'Comportement de commande', 'Comportamento de comando')],

  // Instruments
  ['flight.speed', 'number', L('Speed (m/s)', 'Velocidad (m/s)', 'Vitesse (m/s)', 'Velocidade (m/s)')],
  ['flight.altitude', 'number', L('Altitude (m)', 'Altitud (m)', 'Altitude (m)', 'Altitude (m)')],
  ['flight.radar-altitude', 'number', L('Radar altitude (m)', 'Altitud de radar (m)', 'Altitude radar (m)', 'Altitude de radar (m)')],
  ['flight.vertical-speed', 'number', L('Vertical speed (m/s)', 'Velocidad vertical (m/s)', 'Vitesse verticale (m/s)', 'Velocidade vertical (m/s)')],
  ['flight.heading', 'number', L('Heading (°)', 'Rumbo (°)', 'Cap (°)', 'Rumo (°)')],
  ['flight.g', 'number', L('G-force', 'Fuerza G', 'Force G', 'Força G')],
  ['flight.boost', 'number', L('Boost reserves (%)', 'Reserva de impulso (%)', 'Réserve de boost (%)', 'Reserva de boost (%)')],
  ['flight.boosting', 'boolean', L('Boosting', 'Impulsando', 'Boost actif', 'Boost ativo')],
  ['fuel.hydrogen', 'number', L('Hydrogen fuel (%)', 'Combustible de hidrógeno (%)', 'Hydrogène (%)', 'Hidrogênio (%)')],
  ['fuel.quantum', 'number', L('Quantum fuel (%)', 'Combustible cuántico (%)', 'Carburant quantique (%)', 'Combustível quântico (%)')],

  // Power
  ['power.ship', 'boolean', L('Power plant on', 'Planta de energía encendida', 'Réacteur allumé', 'Usina ligada')],
  ['power.engines', 'boolean', L('Engines powered', 'Motores con energía', 'Moteurs alimentés', 'Motores com energia')],
  ['power.weapons', 'boolean', L('Weapons powered', 'Armas con energía', 'Armes alimentées', 'Armas com energia')],
  ['power.shields', 'boolean', L('Shields powered', 'Escudos con energía', 'Boucliers alimentés', 'Escudos com energia')],
  ['power.coolers', 'boolean', L('Coolers powered', 'Refrigeración con energía', 'Refroidissement alimenté', 'Resfriamento com energia')],
  ['power.life-support', 'boolean', L('Life support powered', 'Soporte vital con energía', 'Survie alimentée', 'Suporte de vida com energia')],
  ['power.gravity', 'boolean', L('Gravity generators powered', 'Gravedad con energía', 'Gravité alimentée', 'Gravidade com energia')],
  ['power.sensors', 'boolean', L('Sensors powered', 'Sensores con energía', 'Capteurs alimentés', 'Sensores com energia')],

  // Shields
  ['shields.level', 'number', L('Shields (%)', 'Escudos (%)', 'Boucliers (%)', 'Escudos (%)')],
  ['shields.front', 'number', L('Front shield (%)', 'Escudo delantero (%)', 'Bouclier avant (%)', 'Escudo frontal (%)')],
  ['shields.back', 'number', L('Back shield (%)', 'Escudo trasero (%)', 'Bouclier arrière (%)', 'Escudo traseiro (%)')],
  ['shields.left', 'number', L('Left shield (%)', 'Escudo izquierdo (%)', 'Bouclier gauche (%)', 'Escudo esquerdo (%)')],
  ['shields.right', 'number', L('Right shield (%)', 'Escudo derecho (%)', 'Bouclier droit (%)', 'Escudo direito (%)')],

  // Quantum travel
  ['quantum.state', 'string', L('Quantum drive (off, idle, aligning…)', 'Motor cuántico (off, idle, aligning…)', 'Moteur quantique (off, idle, aligning…)', 'Motor quântico (off, idle, aligning…)')],
  ['quantum.spool', 'number', L('Quantum spool (%)', 'Carga cuántica (%)', 'Charge quantique (%)', 'Carga quântica (%)')],
  ['quantum.calibration', 'number', L('Quantum calibration (%)', 'Calibración cuántica (%)', 'Calibrage quantique (%)', 'Calibração quântica (%)')],
  ['quantum.destination', 'string', L('Quantum destination', 'Destino cuántico', 'Destination quantique', 'Destino quântico')],
  ['quantum.eta', 'number', L('Quantum arrival in (s)', 'Llegada cuántica en (s)', 'Arrivée quantique dans (s)', 'Chegada quântica em (s)')],
  ['quantum.distance', 'number', L('Quantum distance left (km)', 'Distancia cuántica restante (km)', 'Distance quantique restante (km)', 'Distância quântica restante (km)')],

  // Warning panel
  ['warn.pwr', 'string', L('Power warning', 'Aviso de energía', 'Alerte énergie', 'Alerta de energia')],
  ['warn.wpn', 'string', L('Weapons warning', 'Aviso de armas', 'Alerte armes', 'Alerta de armas')],
  ['warn.thr', 'string', L('Thrusters warning', 'Aviso de propulsores', 'Alerte propulseurs', 'Alerta de propulsores')],
  ['warn.shld', 'string', L('Shields warning', 'Aviso de escudos', 'Alerte boucliers', 'Alerta de escudos')],
  ['warn.cool', 'string', L('Cooling warning', 'Aviso de refrigeración', 'Alerte refroidissement', 'Alerta de resfriamento')],
  ['warn.qdrv', 'string', L('Quantum drive warning', 'Aviso del motor cuántico', 'Alerte moteur quantique', 'Alerta do motor quântico')],
  ['warn.radr', 'string', L('Radar warning', 'Aviso de radar', 'Alerte radar', 'Alerta de radar')],
  ['warn.prox', 'string', L('Proximity warning', 'Aviso de proximidad', 'Alerte proximité', 'Alerta de proximidade')],
  ['warn.hit', 'string', L('Hit warning', 'Aviso de impacto', 'Alerte impact', 'Alerta de impacto')],
  ['warn.misl', 'string', L('Missile warning', 'Aviso de misil', 'Alerte missile', 'Alerta de míssil')],
  ['warn.caution', 'boolean', L('Any warning', 'Algún aviso', 'Une alerte', 'Algum alerta')],
  ['warn.master', 'boolean', L('Any major warning', 'Algún aviso grave', 'Une alerte majeure', 'Algum alerta grave')],

  // Weapons
  ['weapons.preset', 'string', L('Weapon preset', 'Grupo de armas', 'Groupe d\'armes', 'Grupo de armas')],
  ['weapons.ready', 'number', L('Weapons ready to fire', 'Armas listas', 'Armes prêtes', 'Armas prontas')],
  ['weapons.gimbals-locked', 'boolean', L('Gimbals locked', 'Cardanes bloqueados', 'Cardans verrouillés', 'Cardans travados')],
  ['weapons.staggered', 'boolean', L('Staggered fire', 'Disparo escalonado', 'Tir échelonné', 'Disparo escalonado')],
  ['cm.decoys', 'number', L('Decoys left', 'Señuelos', 'Leurres', 'Chamarizes')],
  ['cm.noise', 'number', L('Noise left', 'Ruido', 'Brouilleurs', 'Ruído')],
  ['turret.night-vision', 'boolean', L('Turret night vision', 'Visión nocturna de torreta', 'Vision nocturne de tourelle', 'Visão noturna da torre')],
].map(([id, type, label]) => ({ id, type, label }));

// The game's enum names, shorter
const shortName = (prefix) => (v) => (typeof v === 'string' && v.startsWith(prefix) && !v.endsWith('_UNSPECIFIED') ? v.slice(prefix.length).toLowerCase().replace(/_/g, '-') : null);
const deployment = shortName('VEHICLE_COMPONENT_DEPLOYMENT_STATE_');
const GAME = { GAME_STATE_FRONT_END: 'menu', GAME_STATE_LOADING: 'loading', GAME_STATE_IN_GAME: 'in-game' };
const MASTER = { VEHICLE_MASTER_MODE_NAVIGATION: 'nav', VEHICLE_MASTER_MODE_SCM: 'scm', VEHICLE_MASTER_MODE_STEALTH: 'stealth' };
const OPERATOR = {
  ACTOR_OPERATOR_MODE_INACTIVE: 'inactive', ACTOR_OPERATOR_MODE_FLIGHT: 'flight', ACTOR_OPERATOR_MODE_COMBAT: 'combat',
  ACTOR_OPERATOR_MODE_TURRET: 'turret', ACTOR_OPERATOR_MODE_MISSILE: 'missile', ACTOR_OPERATOR_MODE_SCANNING: 'scanning',
  ACTOR_OPERATOR_MODE_MINING: 'mining', ACTOR_OPERATOR_MODE_QUANTUM_NAVIGATION: 'quantum', ACTOR_OPERATOR_MODE_REFUEL: 'refuel',
  ACTOR_OPERATOR_MODE_SALVAGE: 'salvage',
};
const ANNUNCIATOR = {
  ANNUNCIATOR_STATE_NOMINAL: 'nominal', ANNUNCIATOR_STATE_OFF: 'off', ANNUNCIATOR_STATE_MINOR_FLASHING: 'minor-flashing',
  ANNUNCIATOR_STATE_MINOR_ON: 'minor', ANNUNCIATOR_STATE_MAJOR_FLASHING: 'major-flashing', ANNUNCIATOR_STATE_MAJOR_ON: 'major',
};
const WARNINGS = ['pwr', 'wpn', 'thr', 'shld', 'cool', 'qdrv', 'radr', 'prox', 'hit', 'misl'];

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const round = (v, digits = 0) => { const n = num(v); if (n === null) return null; const f = 10 ** digits; return Math.round(n * f) / f; };
const percent = (v) => { const n = num(v); return n === null ? null : Math.round(Math.max(0, Math.min(1, n)) * 100); };
const on = (availability) => !!(availability && availability.active);
const isDown = (s) => s === 'deployed' || s === 'deploying';

// Every key of STATE from one decoded frame: a key that doesn't apply now is null (cleared)
export function toState(frame) {
  const out = Object.fromEntries(STATE.map((s) => [s.id, null]));
  const game = frame.game || {};
  out['game.state'] = GAME[game.state] || null;
  out['game.menu-open'] = !!game.menu_open;

  const actor = frame.actor;
  if (actor) {
    const st = actor.state || {};
    const loco = shortName('ACTOR_LOCOMOTION_STATE_')(st.locomotion);
    out['player.locomotion'] = loco;
    out['player.seated'] = loco === 'seated';
    out['player.role'] = shortName('ACTOR_CREW_ROLE_')(st.crew_role);
    out['player.mode'] = OPERATOR[st.operator_mode] || null;
    const health = actor.vitals && actor.vitals.health;
    out['player.health'] = health && num(health.max) ? Math.round((num(health.current) || 0) / health.max * 100) : null;
    out['player.armistice'] = !!(st.location && st.location.armistice_zone);
  }

  const v = frame.vehicle && frame.vehicle.state;
  out['ship.present'] = !!v;
  if (v) {
    out['ship.name'] = v.name || v.class_name || null;
    out['ship.manufacturer'] = v.manufacturer || null;
    out['ship.type'] = shortName('VEHICLE_TYPE_')(v.type);
    out['ship.health'] = percent(v.health);
    out['ship.lights'] = !!v.lights_enabled;
    if (v.doors) {
      out['ship.doors-open'] = v.doors.open_state === 'DOOR_OPEN_STATE_OPENED';
      out['ship.doors-locked'] = v.doors.lock_state === 'DOOR_LOCK_STATE_LOCKED';
    }
    const flight = v.flight || {};
    const fs = flight.state || {};
    out['ship.landed'] = !!fs.is_landed;
    out['ship.gear'] = deployment(fs.gear);
    out['ship.gear-down'] = out['ship.gear'] === null ? null : isDown(out['ship.gear']);
    out['ship.vtol'] = deployment(fs.vtol);
    out['ship.vtol-on'] = out['ship.vtol'] === null ? null : isDown(out['ship.vtol']);
    out['ship.transform'] = deployment(fs.transformation);
    if (v.master_mode) {
      out['ship.mode'] = MASTER[v.master_mode.mode] || null;
      out['ship.mode-spooled'] = !!v.master_mode.spooled;
    }
    const set = flight.settings;
    if (set) {
      out['ship.night-vision'] = !!set.flight_light_amplification;
      out['flight.coupled'] = on(set.ifcs_coupled);
      out['flight.esp'] = on(set.ifcs_esp);
      out['flight.gsafe'] = on(set.ifcs_g_safe);
      out['flight.cruise'] = on(set.ifcs_cruise_mode);
      out['flight.speed-limiter'] = on(set.ifcs_speed_limiter);
      out['flight.proximity-assist'] = on(set.ifcs_proximity_assist);
      out['flight.proximity-assist-landing'] = on(set.ifcs_proximity_assist_landing);
      out['flight.stability'] = on(set.ifcs_stability);
      out['flight.core'] = on(set.ifcs_core);
      out['flight.gravity-compensation'] = on(set.ifcs_gravity_compensation);
      out['flight.wind-compensation'] = on(set.ifcs_wind_compensation);
      out['flight.command'] = on(set.ifcs_command_behaviour);
    }
    const ins = flight.instruments;
    if (ins) {
      out['flight.speed'] = round(ins.speed || 0);
      out['flight.altitude'] = round(ins.altitude);
      out['flight.radar-altitude'] = round(ins.radar_altitude || 0);
      out['flight.vertical-speed'] = round(ins.vertical_speed_indicator || 0, 1);
      out['flight.heading'] = round(ins.heading || 0) % 360;
      out['flight.g'] = ins.g_meter ? round(ins.g_meter.current || 0, 1) : null;
      out['flight.boost'] = ins.boost ? percent(ins.boost.reserves || 0) : null;
      out['flight.boosting'] = !!(ins.boost && ins.boost.engaged);
      out['fuel.hydrogen'] = percent(ins.hydrogen_fuel || 0);
      out['fuel.quantum'] = percent(ins.quantum_fuel);
    }
    const p = v.power;
    if (p) {
      out['power.ship'] = !!p.powerplants;
      out['power.engines'] = !!p.engines;
      out['power.weapons'] = !!p.weapons;
      out['power.shields'] = !!p.shield_generators;
      out['power.coolers'] = !!p.coolers;
      out['power.life-support'] = !!p.life_support;
      out['power.gravity'] = !!p.gravity_generators;
      out['power.sensors'] = !!p.sensors;
    }
    if (v.shields) {
      out['shields.level'] = percent(v.shields.level || 0);
      const faces = (v.shields.faces || []).map(percent);
      // In face order: front, back, left, right; a bubble shield is one face all round
      const sides = faces.length === 1 ? [faces[0], faces[0], faces[0], faces[0]] : faces;
      ['front', 'back', 'left', 'right'].forEach((side, i) => { out['shields.' + side] = sides[i] ?? null; });
    }
    const q = v.quantum_travel;
    if (q) {
      out['quantum.state'] = shortName('QUANTUM_TRAVEL_STATE_')(q.state);
      out['quantum.spool'] = percent(q.spool_ratio || 0);
      out['quantum.calibration'] = percent(q.calibration_ratio || 0);
      out['quantum.destination'] = (q.destination && q.destination.display_name) || null;
      out['quantum.eta'] = round(q.eta_seconds);
      out['quantum.distance'] = q.remaining_distance_m === undefined ? null : round(q.remaining_distance_m / 1000, 1);
    }
    if (v.annunciators) {
      for (const w of WARNINGS) out['warn.' + w] = ANNUNCIATOR[v.annunciators[w]] || null;
      const states = WARNINGS.map((w) => out['warn.' + w] || '');
      out['warn.caution'] = states.some((s) => s.startsWith('minor') || s.startsWith('major'));
      out['warn.master'] = states.some((s) => s.startsWith('major'));
    }
  }

  const w = frame.weapons;
  if (w) {
    out['weapons.preset'] = w.preset_name || null;
    out['weapons.ready'] = (w.weapons || []).filter((x) => x.ready_to_fire).length;
    out['weapons.gimbals-locked'] = !!(w.settings && w.settings.gimbals_locked);
    out['weapons.staggered'] = !!(w.settings && w.settings.staggered_fire);
    for (const c of w.countermeasures || []) {
      if (c.type === 'COUNTERMEASURE_TYPE_DECOY') out['cm.decoys'] = (out['cm.decoys'] || 0) + (c.amount || 0);
      if (c.type === 'COUNTERMEASURE_TYPE_NOISE') out['cm.noise'] = (out['cm.noise'] || 0) + (c.amount || 0);
    }
  }
  if (frame.turret) out['turret.night-vision'] = !!frame.turret.light_amplification;
  return out;
}
