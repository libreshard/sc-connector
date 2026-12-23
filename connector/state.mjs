// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// The state this connector publishes for shards: a stable schema of its own, so a change in the
// game's protos only touches this file. STATE lists every key with its type and label (the manifest
// is built from it), and createState() gives a function that turns each decoded telemetry frame into
// those keys.
//
// Everything the telemetry sends is here, so anyone can build their own shard on it. Two groups are
// shared only when the player turns them on in the connector's settings (GROUPS): the account and
// location (name, money, crime stat, seat, where they are) and the debug statistics. Off, their keys
// stay null. Left out: force feedback, 20 values a second for haptic hardware that a shard can't use.

const L = (en, es, fr, pt) => ({ en, es, fr, pt });

// The groups shared only on request: each one's setting (a toggle, off by default) and label
export const GROUPS = {
  personal: L('Share account and location (name, aUEC, CrimeStat…)', 'Compartir cuenta y ubicación (nombre, aUEC, CrimeStat…)', 'Partager compte et position (nom, aUEC, CrimeStat…)', 'Compartilhar conta e local (nome, aUEC, CrimeStat…)'),
  perf: L('Share performance stats (fps, ping, server…)', 'Compartir rendimiento (fps, ping, servidor…)', 'Partager les performances (fps, ping, serveur…)', 'Compartilhar desempenho (fps, ping, servidor…)'),
};

export const STATE = [
  // The game
  ['game.state', 'string', L('Game state (menu, loading, in-game)', 'Estado del juego (menu, loading, in-game)', 'État du jeu (menu, loading, in-game)', 'Estado do jogo (menu, loading, in-game)')],
  ['game.menu-open', 'boolean', L('Pause menu open', 'Menú de pausa abierto', 'Menu pause ouvert', 'Menu de pausa aberto')],
  ['game.mode', 'string', L('Game mode (SC_Default, EA_Duel…)', 'Modo de juego (SC_Default, EA_Duel…)', 'Mode de jeu (SC_Default, EA_Duel…)', 'Modo de jogo (SC_Default, EA_Duel…)')],

  // Events: the last one, and a count that goes up with each, so two of the same in a row show
  // spawn, dead, downed, respawn, enter-seat or leave-seat
  ['event.last', 'string', L('Last event (spawn, dead, enter-seat…)', 'Último evento (spawn, dead, enter-seat…)', 'Dernier événement (spawn, dead, enter-seat…)', 'Último evento (spawn, dead, enter-seat…)')],
  ['event.count', 'number', L('Events so far', 'Eventos hasta ahora', 'Événements jusqu\'ici', 'Eventos até agora')],

  // The player
  ['player.locomotion', 'string', L('On foot, EVA or seated', 'A pie, EVA o sentado', 'À pied, EVA ou assis', 'A pé, EVA ou sentado')],
  ['player.seated', 'boolean', L('Seated', 'Sentado', 'Assis', 'Sentado')],
  ['player.role', 'string', L('Crew role (pilot, gunner, crew)', 'Puesto (pilot, gunner, crew)', 'Rôle (pilot, gunner, crew)', 'Função (pilot, gunner, crew)')],
  ['player.mode', 'string', L('Operator mode', 'Modo de operador', 'Mode opérateur', 'Modo de operador')],
  ['player.health', 'number', L('Health (%)', 'Salud (%)', 'Santé (%)', 'Saúde (%)')],
  ['player.armistice', 'boolean', L('In an armistice zone', 'En zona de armisticio', 'En zone d\'armistice', 'Em zona de armistício')],
  ['player.oxygen', 'number', L('Blood oxygen (%)', 'Oxígeno en sangre (%)', 'Oxygène sanguin (%)', 'Oxigênio no sangue (%)')],
  ['player.hunger', 'number', L('Food (%, goes down when hungry)', 'Comida (%, baja con el hambre)', 'Nourriture (%, baisse avec la faim)', 'Comida (%, cai com a fome)')],
  ['player.thirst', 'number', L('Water (%, goes down when thirsty)', 'Agua (%, baja con la sed)', 'Eau (%, baisse avec la soif)', 'Água (%, cai com a sede)')],
  ['player.body-temp', 'number', L('Body temperature (°C)', 'Temperatura corporal (°C)', 'Température corporelle (°C)', 'Temperatura corporal (°C)')],
  ['player.heart-rate', 'number', L('Heart rate (bpm)', 'Pulso (lpm)', 'Fréquence cardiaque (bpm)', 'Frequência cardíaca (bpm)')],
  ['player.gravity', 'number', L('Gravity (G)', 'Gravedad (G)', 'Gravité (G)', 'Gravidade (G)')],
  ['player.pressure', 'number', L('Pressure (atm)', 'Presión (atm)', 'Pression (atm)', 'Pressão (atm)')],
  ['player.intoxication', 'number', L('Intoxication (0 sober to 3 overdosed)', 'Intoxicación (0 sobrio a 3 sobredosis)', 'Intoxication (0 sobre à 3 surdose)', 'Intoxicação (0 sóbrio a 3 overdose)')],
  ['env.temperature', 'number', L('Outside temperature (°C)', 'Temperatura exterior (°C)', 'Température extérieure (°C)', 'Temperatura externa (°C)')],
  ['env.radiation', 'number', L('Radiation rate', 'Radiación', 'Radiation', 'Radiação')],
  ['env.breathable', 'boolean', L('Breathable air', 'Aire respirable', 'Air respirable', 'Ar respirável')],

  // The tracked contract
  ['contract.active', 'boolean', L('Tracking a contract', 'Siguiendo un contrato', 'Contrat suivi', 'Seguindo um contrato')],
  ['contract.id', 'string', L('Contract id (the same each time it is accepted)', 'Id del contrato (igual cada vez que se acepta)', 'Id du contrat (le même à chaque acceptation)', 'Id do contrato (o mesmo a cada aceite)')],
  ['contract.title', 'string', L('Contract', 'Contrato', 'Contrat', 'Contrato')],
  ['contract.giver', 'string', L('Contract giver', 'Quién da el contrato', 'Donneur du contrat', 'Quem dá o contrato')],
  ['contract.objective', 'string', L('Current objective', 'Objetivo actual', 'Objectif actuel', 'Objetivo atual')],
  ['contract.done', 'number', L('Objectives done', 'Objetivos hechos', 'Objectifs remplis', 'Objetivos feitos')],
  ['contract.total', 'number', L('Objectives', 'Objetivos', 'Objectifs', 'Objetivos')],
  ['contract.ends-at', 'number', L('Contract ends at (ms since 1970, UTC)', 'El contrato vence (ms desde 1970, UTC)', 'Fin du contrat (ms depuis 1970, UTC)', 'O contrato vence (ms desde 1970, UTC)')],

  // Account and location: only with the "personal" setting on
  ['player.name', 'string', L('Player name', 'Nombre del jugador', 'Nom du joueur', 'Nome do jogador'), 'personal'],
  ['player.uec', 'number', L('aUEC balance', 'Saldo de aUEC', 'Solde aUEC', 'Saldo de aUEC'), 'personal'],
  ['player.crimestat', 'number', L('CrimeStat', 'CrimeStat', 'CrimeStat', 'CrimeStat'), 'personal'],
  ['player.seat', 'string', L('Seat', 'Asiento', 'Siège', 'Assento'), 'personal'],
  ['location.path', 'list', L('Location, outermost first', 'Ubicación, de lo más amplio a lo más cercano', 'Position, du plus large au plus proche', 'Local, do mais amplo ao mais próximo'), 'personal'],
  ['location.place', 'string', L('Location', 'Ubicación', 'Position', 'Local'), 'personal'],
  ['location.jurisdiction', 'string', L('Jurisdiction', 'Jurisdicción', 'Juridiction', 'Jurisdição'), 'personal'],

  // The vehicle
  ['ship.present', 'boolean', L('In a vehicle', 'En un vehículo', 'Dans un véhicule', 'Em um veículo')],
  ['ship.name', 'string', L('Vehicle model', 'Modelo del vehículo', 'Modèle du véhicule', 'Modelo do veículo')],
  ['ship.class', 'string', L('Vehicle class name (RSI_Aurora_MR…)', 'Clase del vehículo (RSI_Aurora_MR…)', 'Classe du véhicule (RSI_Aurora_MR…)', 'Classe do veículo (RSI_Aurora_MR…)')],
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
  ['flight.spacebrake-boost', 'boolean', L('Spacebrake engages boost', 'El freno espacial activa el impulso', 'Le frein spatial active le boost', 'O freio espacial ativa o boost')],
  ['flight.gsafe-off-by-boost', 'boolean', L('Boost turns G-Safe off', 'El impulso desactiva G-Safe', 'Le boost coupe le G-Safe', 'O boost desliga o G-Safe')],
  ['flight.course-prediction', 'boolean', L('Course prediction on the HUD', 'Predicción de rumbo en el HUD', 'Prédiction de trajectoire au HUD', 'Previsão de rota no HUD')],
  ['hud.advanced-scm', 'boolean', L('Advanced HUD in SCM', 'HUD avanzado en SCM', 'HUD avancé en SCM', 'HUD avançado em SCM')],
  ['hud.advanced-nav', 'boolean', L('Advanced HUD in NAV', 'HUD avanzado en NAV', 'HUD avancé en NAV', 'HUD avançado em NAV')],
  ['hud.labels', 'boolean', L('HUD labels', 'Etiquetas del HUD', 'Étiquettes du HUD', 'Rótulos do HUD')],

  // Instruments
  ['flight.speed', 'number', L('Speed (m/s)', 'Velocidad (m/s)', 'Vitesse (m/s)', 'Velocidade (m/s)')],
  ['flight.altitude', 'number', L('Altitude (m)', 'Altitud (m)', 'Altitude (m)', 'Altitude (m)')],
  ['flight.radar-altitude', 'number', L('Radar altitude (m)', 'Altitud de radar (m)', 'Altitude radar (m)', 'Altitude de radar (m)')],
  ['flight.vertical-speed', 'number', L('Vertical speed (m/s)', 'Velocidad vertical (m/s)', 'Vitesse verticale (m/s)', 'Velocidade vertical (m/s)')],
  ['flight.heading', 'number', L('Heading (°)', 'Rumbo (°)', 'Cap (°)', 'Rumo (°)')],
  ['flight.g', 'number', L('G-force', 'Fuerza G', 'Force G', 'Força G')],
  ['flight.g-max', 'number', L('Peak G-force', 'Fuerza G máxima', 'Force G maximale', 'Força G máxima')],
  ['flight.atmosphere', 'number', L('Air density (kg/m³)', 'Densidad del aire (kg/m³)', 'Densité de l\'air (kg/m³)', 'Densidade do ar (kg/m³)')],
  ['flight.boost', 'number', L('Boost reserves (%)', 'Reserva de impulso (%)', 'Réserve de boost (%)', 'Reserva de boost (%)')],
  ['flight.boosting', 'boolean', L('Boosting', 'Impulsando', 'Boost actif', 'Boost ativo')],
  ['flight.boost-output', 'number', L('Boost output (%)', 'Potencia de impulso (%)', 'Puissance du boost (%)', 'Potência do boost (%)')],
  ['flight.boost-critical', 'boolean', L('Boost reserves critical', 'Reserva de impulso crítica', 'Réserve de boost critique', 'Reserva de boost crítica')],
  ['fuel.hydrogen', 'number', L('Hydrogen fuel (%)', 'Combustible de hidrógeno (%)', 'Hydrogène (%)', 'Hidrogênio (%)')],
  ['fuel.quantum', 'number', L('Quantum fuel (%)', 'Combustible cuántico (%)', 'Carburant quantique (%)', 'Combustível quântico (%)')],

  // Power
  ['power.ship', 'boolean', L('Power plant on', 'Planta de energía encendida', 'Réacteur allumé', 'Usina ligada')],
  ['power.engines', 'boolean', L('Engines powered', 'Motores con energía', 'Moteurs alimentés', 'Motores com energia')],
  ['power.weapons', 'boolean', L('Weapons powered', 'Armas con energía', 'Armes alimentées', 'Armas com energia')],
  ['power.shields', 'boolean', L('Shield generators powered', 'Generadores de escudo con energía', 'Générateurs de bouclier alimentés', 'Geradores de escudo com energia')],
  ['power.shield-emitters', 'boolean', L('Shield emitters powered', 'Emisores de escudo con energía', 'Émetteurs de bouclier alimentés', 'Emissores de escudo com energia')],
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
  ['weapons.preset-index', 'number', L('Weapon preset number (from 0)', 'Número del grupo de armas (desde 0)', 'Numéro du groupe d\'armes (dès 0)', 'Número do grupo de armas (desde 0)')],
  ['weapons.count', 'number', L('Weapons', 'Armas', 'Armes', 'Armas')],
  ['weapons.powered', 'number', L('Weapons powered', 'Armas con energía', 'Armes alimentées', 'Armas com energia')],
  ['weapons.ready', 'number', L('Weapons ready to fire', 'Armas listas', 'Armes prêtes', 'Armas prontas')],
  // One entry per weapon, in the same order in the four lists; the last three say "true" or "false"
  ['weapons.list', 'list', L('Weapon names', 'Nombres de las armas', 'Noms des armes', 'Nomes das armas')],
  ['weapons.powered-list', 'list', L('Each weapon powered (true/false)', 'Cada arma con energía (true/false)', 'Chaque arme alimentée (true/false)', 'Cada arma com energia (true/false)')],
  ['weapons.ready-list', 'list', L('Each weapon ready (true/false)', 'Cada arma lista (true/false)', 'Chaque arme prête (true/false)', 'Cada arma pronta (true/false)')],
  ['weapons.preset-list', 'list', L('Each weapon in the preset (true/false)', 'Cada arma en el grupo (true/false)', 'Chaque arme dans le groupe (true/false)', 'Cada arma no grupo (true/false)')],
  ['weapons.gimbals-locked', 'boolean', L('Gimbals locked', 'Cardanes bloqueados', 'Cardans verrouillés', 'Cardans travados')],
  ['weapons.staggered', 'boolean', L('Staggered fire', 'Disparo escalonado', 'Tir échelonné', 'Disparo escalonado')],
  ['weapons.precision-lines', 'boolean', L('Precision lines', 'Líneas de precisión', 'Lignes de précision', 'Linhas de precisão')],
  ['weapons.pip-lag', 'boolean', L('Lag pips', 'Pips con retardo', 'Pips de latence', 'Pips com atraso')],
  ['weapons.pip-single', 'boolean', L('Single pip', 'Pip único', 'Pip unique', 'Pip único')],
  ['weapons.pip-fading', 'boolean', L('Fading pips', 'Pips que se desvanecen', 'Pips estompés', 'Pips que somem')],
  ['weapons.magnified-ui', 'boolean', L('Magnified weapon UI', 'Interfaz de armas ampliada', 'Interface d\'armes agrandie', 'Interface de armas ampliada')],
  ['weapons.fallback-convergence', 'boolean', L('Fallback convergence', 'Convergencia por defecto', 'Convergence par défaut', 'Convergência padrão')],
  ['cm.decoys', 'number', L('Decoys left', 'Señuelos', 'Leurres', 'Chamarizes')],
  ['cm.noise', 'number', L('Noise left', 'Ruido', 'Brouilleurs', 'Ruído')],
  ['turret.night-vision', 'boolean', L('Turret night vision', 'Visión nocturna de torreta', 'Vision nocturne de tourelle', 'Visão noturna da torre')],

  // Performance: only with the "perf" setting on, and while the game sends its debug information
  // (server.game.telemetry.debug.displayinfo; it did in 5.0 without the player doing anything)
  ['perf.fps', 'number', L('Frames per second', 'Fotogramas por segundo', 'Images par seconde', 'Quadros por segundo'), 'perf'],
  ['perf.frame-ms', 'number', L('Frame time (ms)', 'Tiempo de fotograma (ms)', 'Temps d\'image (ms)', 'Tempo de quadro (ms)'), 'perf'],
  ['perf.main-ms', 'number', L('Main thread (ms)', 'Hilo principal (ms)', 'Thread principal (ms)', 'Thread principal (ms)'), 'perf'],
  ['perf.render-ms', 'number', L('Render thread (ms)', 'Hilo de render (ms)', 'Thread de rendu (ms)', 'Thread de render (ms)'), 'perf'],
  ['perf.gpu-ms', 'number', L('GPU (ms)', 'GPU (ms)', 'GPU (ms)', 'GPU (ms)'), 'perf'],
  ['perf.vram-used', 'number', L('Video memory used (MiB)', 'Memoria de vídeo usada (MiB)', 'Mémoire vidéo utilisée (Mio)', 'Memória de vídeo usada (MiB)'), 'perf'],
  ['perf.vram-total', 'number', L('Video memory budget (MiB)', 'Memoria de vídeo disponible (MiB)', 'Mémoire vidéo disponible (Mio)', 'Memória de vídeo disponível (MiB)'), 'perf'],
  ['perf.ping', 'number', L('Ping (ms)', 'Ping (ms)', 'Ping (ms)', 'Ping (ms)'), 'perf'],
  ['perf.packet-loss', 'number', L('Packet loss (%)', 'Pérdida de paquetes (%)', 'Perte de paquets (%)', 'Perda de pacotes (%)'), 'perf'],
  ['perf.net-in', 'number', L('Download (kbit/s)', 'Bajada (kbit/s)', 'Réception (kbit/s)', 'Download (kbit/s)'), 'perf'],
  ['perf.net-out', 'number', L('Upload (kbit/s)', 'Subida (kbit/s)', 'Envoi (kbit/s)', 'Upload (kbit/s)'), 'perf'],
  ['perf.server-fps', 'number', L('Server frames per second', 'Fotogramas por segundo del servidor', 'Images par seconde du serveur', 'Quadros por segundo do servidor'), 'perf'],
  ['perf.server-frame-min', 'number', L('Shortest server frame (ms)', 'Fotograma más corto del servidor (ms)', 'Image serveur la plus courte (ms)', 'Quadro mais curto do servidor (ms)'), 'perf'],
  ['perf.server-frame-max', 'number', L('Longest server frame (ms)', 'Fotograma más largo del servidor (ms)', 'Image serveur la plus longue (ms)', 'Quadro mais longo do servidor (ms)'), 'perf'],
  ['perf.server-hitches', 'number', L('Server hitches', 'Tirones del servidor', 'À-coups du serveur', 'Travadas do servidor'), 'perf'],
  ['perf.shard', 'string', L('Shard', 'Shard', 'Shard', 'Shard'), 'perf'],
  ['perf.universe-time', 'number', L('Universe clock (ms since 1970)', 'Reloj del universo (ms desde 1970)', 'Horloge de l\'univers (ms depuis 1970)', 'Relógio do universo (ms desde 1970)'), 'perf'],
].map(([id, type, label, group]) => (group ? { id, type, label, group } : { id, type, label }));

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
// An int64 as the game sends it (a number), or as text in recordings made with proto-loader
const int = (v) => (typeof v === 'string' && /^-?\d+$/.test(v) ? Number(v) : num(v));
const ofMax = (g) => (g && num(g.max) ? Math.round(Math.max(0, num(g.current) || 0) / g.max * 100) : null);
const flags = (list, field) => list.map((x) => String(!!x[field]));
const on = (availability) => !!(availability && availability.active);
const isDown = (s) => s === 'deployed' || s === 'deploying';
const EVENT = shortName('GAME_EVENT_TYPE_ACTOR_');
// A weapon's name ends in its entity id, unique to the player's item: left out
const weaponName = (w) => String(w.name || '').replace(/_\d{6,}$/, '');

// A converter for one telemetry stream: give it each decoded frame and it gives every key of STATE,
// null when it doesn't apply now. It remembers what the game sends only once (the contract's details,
// once per revision) and counts events. `share` says which GROUPS are on; the others stay null.
export function createState(share = {}) {
  let contract = null; // { revision, details }
  let events = 0;
  let lastEvent = null;
  let lastSequence = null;
  return function toState(frame) {
    const out = Object.fromEntries(STATE.map((s) => [s.id, null]));
    const sequence = frame.header ? int(frame.header.sequence) : null;
    // The same frame sent again (a frozen game) doesn't count its events twice
    const fresh = sequence === null || sequence !== lastSequence;
    lastSequence = sequence;
    if (fresh) {
      for (const e of (frame.events && frame.events.events) || []) {
        const name = EVENT(e.type);
        if (name) { events++; lastEvent = name; }
      }
    }
    out['event.last'] = lastEvent;
    out['event.count'] = events;
    const tracked = frame.actor && frame.actor.state && frame.actor.state.tracked_contract;
    const revision = tracked ? int(tracked.revision) || 0 : null;
    if (!tracked) contract = null;
    else if (tracked.details) contract = { revision, details: tracked.details };
    // A new revision whose details haven't come yet: nothing until they do
    else if (!contract || contract.revision !== revision) contract = { revision, details: null };
    fill(out, frame, contract && contract.details, !!tracked, share);
    return out;
  };
}

// One frame on its own, without a stream's memory: for tests and tools
export const toState = (frame, share) => createState(share)(frame);

function fill(out, frame, details, tracking, share) {
  const game = frame.game || {};
  out['game.state'] = GAME[game.state] || null;
  out['game.menu-open'] = !!game.menu_open;
  out['game.mode'] = game.game_mode || null;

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
    const vit = actor.vitals;
    if (vit) {
      out['player.oxygen'] = ofMax(vit.oxygen);
      out['player.hunger'] = ofMax(vit.hunger);
      out['player.thirst'] = ofMax(vit.thirst);
      out['player.body-temp'] = vit.body_temperature ? round(vit.body_temperature.current || 0, 1) : null;
      out['player.heart-rate'] = round(vit.heart_rate || 0);
      out['player.gravity'] = round(vit.gravity || 0, 2);
      out['player.pressure'] = round(vit.pressure || 0, 2);
      out['player.intoxication'] = num(vit.intoxication_level) || 0;
    }
    const env = actor.environment;
    if (env) {
      out['env.temperature'] = round(env.external_temperature || 0, 1);
      out['env.radiation'] = round(env.ambient_radiation_rate || 0, 2);
      out['env.breathable'] = !!env.breathable_atmosphere;
    }
    out['contract.active'] = tracking;
    if (tracking && details) {
      out['contract.id'] = details.contract_id || null;
      out['contract.title'] = details.title || null;
      out['contract.giver'] = details.giver_name || null;
      out['contract.objective'] = (details.current_objective && details.current_objective.text) || null;
      out['contract.done'] = num(details.objectives_completed) || 0;
      out['contract.total'] = num(details.objectives_total) || 0;
      out['contract.ends-at'] = int(details.ends_at_unix_ms);
    }
    if (share.personal) {
      out['player.name'] = st.player_name || null;
      out['player.uec'] = int(st.uec_balance) ?? 0;
      out['player.crimestat'] = num(st.crime_stat) || 0;
      out['player.seat'] = st.seat_name || null;
      const loc = st.location || {};
      const path = (loc.hierarchy || []).map((x) => x.display_name || x.id).filter(Boolean);
      out['location.path'] = path;
      out['location.place'] = path.length ? path[path.length - 1] : null;
      out['location.jurisdiction'] = (loc.jurisdiction && (loc.jurisdiction.display_name || loc.jurisdiction.id)) || null;
    }
  }

  const v = frame.vehicle && frame.vehicle.state;
  out['ship.present'] = !!v;
  if (v) {
    out['ship.name'] = v.name || v.class_name || null;
    out['ship.class'] = v.class_name || null;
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
      out['flight.spacebrake-boost'] = !!set.ifcs_spacebreak_enables_boost;
      out['flight.gsafe-off-by-boost'] = !!set.ifcs_g_safe_disabled_by_boost;
      out['flight.course-prediction'] = !!set.course_prediction;
      out['hud.advanced-scm'] = !!set.advanced_hud_enabled_scm;
      out['hud.advanced-nav'] = !!set.advanced_hud_enabled_nav;
      out['hud.labels'] = !!set.advanced_hud_labels;
    }
    const ins = flight.instruments;
    if (ins) {
      out['flight.speed'] = round(ins.speed || 0);
      out['flight.altitude'] = round(ins.altitude);
      out['flight.radar-altitude'] = round(ins.radar_altitude || 0);
      out['flight.vertical-speed'] = round(ins.vertical_speed_indicator || 0, 1);
      out['flight.heading'] = round(ins.heading || 0) % 360;
      out['flight.g'] = ins.g_meter ? round(ins.g_meter.current || 0, 1) : null;
      out['flight.g-max'] = ins.g_meter ? round(ins.g_meter.max || 0, 1) : null;
      out['flight.atmosphere'] = round(ins.atmospheric_density || 0, 2);
      out['flight.boost'] = ins.boost ? percent(ins.boost.reserves || 0) : null;
      out['flight.boosting'] = !!(ins.boost && ins.boost.engaged);
      out['flight.boost-output'] = ins.boost ? percent(ins.boost.output || 0) : null;
      out['flight.boost-critical'] = ins.boost ? !!ins.boost.critical : null;
      out['fuel.hydrogen'] = percent(ins.hydrogen_fuel || 0);
      out['fuel.quantum'] = percent(ins.quantum_fuel);
    }
    const p = v.power;
    if (p) {
      out['power.ship'] = !!p.powerplants;
      out['power.engines'] = !!p.engines;
      out['power.weapons'] = !!p.weapons;
      out['power.shields'] = !!p.shield_generators;
      out['power.shield-emitters'] = !!p.shield_emitters;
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
    const list = w.weapons || [];
    const ws = w.settings || {};
    out['weapons.preset'] = w.preset_name || null;
    out['weapons.preset-index'] = num(w.preset_index) || 0;
    out['weapons.count'] = list.length;
    out['weapons.powered'] = list.filter((x) => x.is_powered).length;
    out['weapons.ready'] = list.filter((x) => x.ready_to_fire).length;
    out['weapons.list'] = list.map(weaponName);
    out['weapons.powered-list'] = flags(list, 'is_powered');
    out['weapons.ready-list'] = flags(list, 'ready_to_fire');
    out['weapons.preset-list'] = flags(list, 'contained_in_preset');
    out['weapons.gimbals-locked'] = !!ws.gimbals_locked;
    out['weapons.staggered'] = !!ws.staggered_fire;
    out['weapons.precision-lines'] = !!ws.precision_lines;
    out['weapons.pip-lag'] = !!ws.use_lag_pips;
    out['weapons.pip-single'] = !!ws.use_single_pips;
    out['weapons.pip-fading'] = !!ws.use_fading_pips;
    out['weapons.magnified-ui'] = !!ws.magnified_ui;
    out['weapons.fallback-convergence'] = !!ws.fallback_convergence_distance;
    for (const c of w.countermeasures || []) {
      if (c.type === 'COUNTERMEASURE_TYPE_DECOY') out['cm.decoys'] = (out['cm.decoys'] || 0) + (c.amount || 0);
      if (c.type === 'COUNTERMEASURE_TYPE_NOISE') out['cm.noise'] = (out['cm.noise'] || 0) + (c.amount || 0);
    }
  }
  if (frame.turret) out['turret.night-vision'] = !!frame.turret.light_amplification;

  const d = game.debug;
  if (share.perf && d) {
    out['perf.fps'] = round(d.fps, 1);
    out['perf.frame-ms'] = round(d.frame_time_ms, 1);
    out['perf.main-ms'] = round(d.main_thread_ms, 1);
    out['perf.render-ms'] = round(d.render_thread_ms, 1);
    out['perf.gpu-ms'] = round(d.gpu_ms, 1);
    if (d.vram) {
      out['perf.vram-used'] = num(d.vram.used_mb);
      out['perf.vram-total'] = num(d.vram.budget_mb);
    }
    if (d.network) {
      out['perf.ping'] = round(d.network.ping_ms || 0);
      out['perf.packet-loss'] = round(d.network.packet_loss_percent || 0, 1);
      out['perf.net-in'] = round((d.network.bits_per_second_in || 0) / 1000);
      out['perf.net-out'] = round((d.network.bits_per_second_out || 0) / 1000);
    }
    if (d.server) {
      out['perf.server-fps'] = round(d.server.fps || 0, 1);
      out['perf.server-frame-min'] = round(d.server.min_frame_time_ms || 0, 1);
      out['perf.server-frame-max'] = round(d.server.max_frame_time_ms || 0, 1);
      out['perf.server-hitches'] = num(d.server.hitch_count) || 0;
    }
    out['perf.shard'] = d.shard_name || d.shard_id || null;
    out['perf.universe-time'] = int(d.universe_time_unix_ms);
  }
}
