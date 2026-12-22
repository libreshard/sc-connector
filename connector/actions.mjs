// SPDX-FileCopyrightText: 2026 Gabriel Hernandez
// SPDX-License-Identifier: Apache-2.0
//
// The game actions this connector offers shards: our own stable id, the game's action name and a
// label. Each one runs only when the player presses a button that has it; the connector never
// runs one on its own. Left out on purpose: self-destruct, eject, emergency exit, emotes, head
// tracking and FOIP. The manifest allows 100 actions.

const L = (en, es, fr, pt) => ({ en, es, fr, pt });

const GROUPS = {
  lights: L('Lights', 'Luces', 'Éclairage', 'Luzes'),
  doors: L('Doors', 'Puertas', 'Portes', 'Portas'),
  seat: L('Seat and modes', 'Asiento y modos', 'Siège et modes', 'Assento e modos'),
  ship: L('Ship', 'Nave', 'Vaisseau', 'Nave'),
  power: L('Power', 'Energía', 'Énergie', 'Energia'),
  flight: L('Flight', 'Vuelo', 'Vol', 'Voo'),
  assists: L('Flight assists', 'Asistencias de vuelo', 'Assistances de vol', 'Assistências de voo'),
  nav: L('Quantum, scanning and comms', 'Cuántico, escaneo y comunicaciones', 'Quantique, scan et communications', 'Quântico, varredura e comunicações'),
  weapons: L('Weapons', 'Armas', 'Armes', 'Armas'),
  mining: L('Mining', 'Minería', 'Minage', 'Mineração'),
  salvage: L('Salvage', 'Rescate', 'Récupération', 'Salvamento'),
  player: L('Player', 'Jugador', 'Joueur', 'Jogador'),
};

// [id, game action, group, label]
const TABLE = [
  ['lights.toggle', 'v_lights', 'lights', L('Lights on/off', 'Encender/apagar luces', 'Allumer/éteindre les phares', 'Ligar/desligar luzes')],
  ['lights.on', 'v_lights_on', 'lights', L('Lights on', 'Encender luces', 'Allumer les phares', 'Ligar luzes')],
  ['lights.off', 'v_lights_off', 'lights', L('Lights off', 'Apagar luces', 'Éteindre les phares', 'Desligar luzes')],

  ['doors.toggle', 'v_toggle_all_doors', 'doors', L('Open/close doors', 'Abrir/cerrar puertas', 'Ouvrir/fermer les portes', 'Abrir/fechar portas')],
  ['doors.open', 'v_open_all_doors', 'doors', L('Open doors', 'Abrir puertas', 'Ouvrir les portes', 'Abrir portas')],
  ['doors.close', 'v_close_all_doors', 'doors', L('Close doors', 'Cerrar puertas', 'Fermer les portes', 'Fechar portas')],
  ['doors.lock-toggle', 'v_toggle_all_doorlocks', 'doors', L('Lock/unlock doors', 'Bloquear/desbloquear puertas', 'Verrouiller/déverrouiller les portes', 'Trancar/destrancar portas')],
  ['doors.lock', 'v_lock_all_doors', 'doors', L('Lock doors', 'Bloquear puertas', 'Verrouiller les portes', 'Trancar portas')],
  ['doors.unlock', 'v_unlock_all_doors', 'doors', L('Unlock doors', 'Desbloquear puertas', 'Déverrouiller les portes', 'Destrancar portas')],
  ['ports.lock-toggle', 'v_toggle_all_portlocks', 'doors', L('Lock/unlock ports', 'Bloquear/desbloquear puertos', 'Verrouiller/déverrouiller les ports', 'Trancar/destrancar portas de componentes')],

  ['mode.next', 'v_operator_mode_cycle_forward', 'seat', L('Next operator mode', 'Siguiente modo de operador', 'Mode opérateur suivant', 'Próximo modo de operador')],
  ['mode.previous', 'v_operator_mode_cycle_back', 'seat', L('Previous operator mode', 'Modo de operador anterior', 'Mode opérateur précédent', 'Modo de operador anterior')],
  ['mode.flight', 'v_set_flight_mode', 'seat', L('Flight mode', 'Modo vuelo', 'Mode vol', 'Modo voo')],
  ['mode.guns', 'v_set_guns_mode', 'seat', L('Guns mode', 'Modo armas', 'Mode armes', 'Modo armas')],
  ['mode.quantum', 'v_set_quantum_mode', 'seat', L('Quantum mode', 'Modo cuántico', 'Mode quantique', 'Modo quântico')],
  ['mode.scan', 'v_set_scan_mode', 'seat', L('Scan mode', 'Modo escaneo', 'Mode scan', 'Modo varredura')],
  ['mode.mining', 'v_set_mining_mode', 'seat', L('Mining mode', 'Modo minería', 'Mode minage', 'Modo mineração')],
  ['mode.salvage', 'v_set_salvage_mode', 'seat', L('Salvage mode', 'Modo rescate', 'Mode récupération', 'Modo salvamento')],
  ['mode.refuel', 'v_set_refuel_mode', 'seat', L('Refuel mode', 'Modo repostaje', 'Mode ravitaillement', 'Modo reabastecimento')],
  ['turret.remote-1', 'v_enter_remote_turret_1', 'seat', L('Remote turret 1', 'Torreta remota 1', 'Tourelle à distance 1', 'Torre remota 1')],
  ['turret.remote-2', 'v_enter_remote_turret_2', 'seat', L('Remote turret 2', 'Torreta remota 2', 'Tourelle à distance 2', 'Torre remota 2')],
  ['turret.remote-3', 'v_enter_remote_turret_3', 'seat', L('Remote turret 3', 'Torreta remota 3', 'Tourelle à distance 3', 'Torre remota 3')],
  ['night-vision.toggle', 'v_light_amplification_toggle', 'seat', L('Night vision on/off', 'Activar/desactivar visión nocturna', 'Activer/désactiver la vision nocturne', 'Ligar/desligar visão noturna')],

  ['ship.flight-ready', 'v_flightready', 'ship', L('Flight ready', 'Preparar para el vuelo', 'Prêt au vol', 'Pronto para voo')],
  ['gear.toggle', 'v_toggle_landing_system', 'ship', L('Landing gear up/down', 'Subir/bajar tren', 'Rentrer/sortir le train', 'Recolher/baixar trem')],
  ['gear.down', 'v_deploy_landing_system', 'ship', L('Landing gear down', 'Bajar tren', 'Sortir le train', 'Baixar trem')],
  ['gear.up', 'v_retract_landing_system', 'ship', L('Landing gear up', 'Subir tren', 'Rentrer le train', 'Recolher trem')],
  ['vtol.toggle', 'v_vtol_toggle', 'ship', L('VTOL on/off', 'Activar/desactivar VTOL', 'Activer/désactiver le VTOL', 'Ligar/desligar VTOL')],
  ['transform.cycle', 'v_transform_cycle', 'ship', L('Transform', 'Transformar', 'Transformer', 'Transformar')],
  ['master-mode.cycle', 'v_master_mode_cycle', 'ship', L('Switch master mode', 'Cambiar modo maestro', 'Changer de mode maître', 'Alternar modo mestre')],
  ['master-mode.nav', 'v_master_mode_set_nav', 'ship', L('NAV mode', 'Modo NAV', 'Mode NAV', 'Modo NAV')],
  ['master-mode.scm', 'v_master_mode_set_scm', 'ship', L('SCM mode', 'Modo SCM', 'Mode SCM', 'Modo SCM')],
  ['hud.advanced-toggle', 'v_flight_advanced_hud_toggle', 'ship', L('Advanced HUD on/off', 'Activar/desactivar HUD avanzado', 'Activer/désactiver le HUD avancé', 'Ligar/desligar HUD avançado')],

  ['power.toggle', 'v_power_toggle', 'power', L('Power on/off', 'Encender/apagar energía', 'Allumer/éteindre l\'alimentation', 'Ligar/desligar energia')],
  ['power.on', 'v_power_set_on', 'power', L('Power on', 'Encender energía', 'Allumer l\'alimentation', 'Ligar energia')],
  ['power.off', 'v_power_set_off', 'power', L('Power off', 'Apagar energía', 'Éteindre l\'alimentation', 'Desligar energia')],
  ['power.engines-toggle', 'v_power_toggle_thrusters', 'power', L('Engines power on/off', 'Energía de motores sí/no', 'Alimentation moteurs oui/non', 'Energia dos motores sim/não')],
  ['power.shields-toggle', 'v_power_toggle_shields', 'power', L('Shields power on/off', 'Energía de escudos sí/no', 'Alimentation boucliers oui/non', 'Energia dos escudos sim/não')],
  ['power.weapons-toggle', 'v_power_toggle_weapons', 'power', L('Weapons power on/off', 'Energía de armas sí/no', 'Alimentation armes oui/non', 'Energia das armas sim/não')],

  ['flight.decoupled-toggle', 'v_ifcs_vector_decoupling_toggle', 'assists', L('Coupled/decoupled', 'Acoplado/desacoplado', 'Couplé/découplé', 'Acoplado/desacoplado')],
  ['flight.gsafe-toggle', 'v_ifcs_toggle_gforce_safety', 'assists', L('G-Safe on/off', 'Activar/desactivar G-Safe', 'Activer/désactiver le G-Safe', 'Ligar/desligar G-Safe')],
  ['flight.esp-toggle', 'v_ifcs_toggle_esp', 'assists', L('ESP on/off', 'Activar/desactivar ESP', 'Activer/désactiver l\'ESP', 'Ligar/desligar ESP')],
  ['flight.speed-limiter-toggle', 'v_ifcs_speed_limiter_toggle', 'assists', L('Speed limiter on/off', 'Activar/desactivar limitador', 'Activer/désactiver le limiteur', 'Ligar/desligar limitador')],
  ['flight.speed-limiter-up', 'v_ifcs_speed_limiter_up', 'assists', L('Speed limit up', 'Subir límite de velocidad', 'Augmenter la limite de vitesse', 'Aumentar limite de velocidade')],
  ['flight.speed-limiter-down', 'v_ifcs_speed_limiter_down', 'assists', L('Speed limit down', 'Bajar límite de velocidad', 'Réduire la limite de vitesse', 'Diminuir limite de velocidade')],
  ['flight.proximity-assist-toggle', 'v_ifcs_proximity_assist_toggle', 'assists', L('Proximity assist on/off', 'Activar/desactivar asistencia de proximidad', 'Activer/désactiver l\'assistance de proximité', 'Ligar/desligar assistência de proximidade')],
  ['flight.stability-toggle', 'v_ifcs_stability_toggle', 'assists', L('Stability assist on/off', 'Activar/desactivar estabilidad', 'Activer/désactiver la stabilité', 'Ligar/desligar estabilidade')],
  ['flight.core-toggle', 'v_ifcs_core_toggle', 'assists', L('IFCS core on/off', 'Activar/desactivar núcleo IFCS', 'Activer/désactiver le cœur IFCS', 'Ligar/desligar núcleo IFCS')],
  ['flight.gravity-compensation-toggle', 'v_ifcs_gravity_compensation_toggle', 'assists', L('Gravity compensation on/off', 'Activar/desactivar compensación de gravedad', 'Activer/désactiver la compensation de gravité', 'Ligar/desligar compensação de gravidade')],
  ['flight.wind-compensation-toggle', 'v_ifcs_wind_compensation_toggle', 'assists', L('Wind compensation on/off', 'Activar/desactivar compensación de viento', 'Activer/désactiver la compensation du vent', 'Ligar/desligar compensação de vento')],
  ['flight.command-toggle', 'v_ifcs_command_toggle', 'assists', L('Command behaviour on/off', 'Activar/desactivar comportamiento de mando', 'Activer/désactiver le comportement de commande', 'Ligar/desligar comportamento de comando')],
  ['flight.gmeter-reset', 'v_ifcs_reset_gmeter_max', 'assists', L('Reset G-meter peak', 'Reiniciar pico de G', 'Réinitialiser le pic de G', 'Zerar pico de G')],
  ['flight.throttle-mode', 'v_ifcs_throttle_swap_mode', 'assists', L('Switch throttle mode', 'Cambiar modo de acelerador', 'Changer le mode des gaz', 'Alternar modo do acelerador')],

  ['quantum.engage', 'v_toggle_qdrive_engagement', 'nav', L('Quantum drive on/off', 'Activar/desactivar motor cuántico', 'Activer/désactiver le moteur quantique', 'Ligar/desligar motor quântico')],
  ['scan.ping', 'v_invoke_ping', 'nav', L('Radar ping', 'Ping de radar', 'Ping radar', 'Ping de radar')],
  ['scan.trigger', 'v_scanning_trigger_scan', 'nav', L('Scan', 'Escanear', 'Scanner', 'Escanear')],
  ['scan.focus-up', 'v_inc_scan_focus_level', 'nav', L('Scan focus up', 'Aumentar foco de escaneo', 'Augmenter la focale du scan', 'Aumentar foco da varredura')],
  ['scan.focus-down', 'v_dec_scan_focus_level', 'nav', L('Scan focus down', 'Reducir foco de escaneo', 'Réduire la focale du scan', 'Diminuir foco da varredura')],
  ['comms.atc', 'v_atc_request', 'nav', L('Request landing', 'Pedir aterrizaje', 'Demander l\'atterrissage', 'Pedir pouso')],
  ['comms.atc-loading', 'v_atc_loading_area_request', 'nav', L('Request loading area', 'Pedir zona de carga', 'Demander une zone de chargement', 'Pedir área de carga')],
  ['comms.docking', 'v_toggle_docking_request', 'nav', L('Request docking', 'Pedir atraque', 'Demander l\'amarrage', 'Pedir acoplamento')],
  ['comms.hail', 'v_target_hail', 'nav', L('Hail target', 'Llamar al objetivo', 'Héler la cible', 'Chamar o alvo')],

  ['weapons.gimbals-toggle', 'v_weapon_gimbals_state_toggle', 'weapons', L('Lock/unlock gimbals', 'Bloquear/desbloquear cardanes', 'Verrouiller/déverrouiller les cardans', 'Travar/destravar cardans')],
  ['weapons.staggered-toggle', 'v_weapon_staggered_fire_toggle', 'weapons', L('Staggered fire on/off', 'Disparo escalonado sí/no', 'Tir échelonné oui/non', 'Disparo escalonado sim/não')],
  ['weapons.pip-lead-lag', 'v_weapon_pip_toggle_lead_lag', 'weapons', L('Lead/lag pips', 'Pips de adelanto/retraso', 'Pips d\'avance/retard', 'Pips de avanço/atraso')],
  ['weapons.pip-combined', 'v_weapon_pip_combination_type_toggle', 'weapons', L('Combined/single pips', 'Pips combinados/individuales', 'Pips combinés/individuels', 'Pips combinados/individuais')],
  ['weapons.pip-fade', 'v_weapon_pip_fade_toggle', 'weapons', L('Fading pips on/off', 'Pips que se desvanecen sí/no', 'Pips en fondu oui/non', 'Pips esmaecidos sim/não')],
  ['weapons.precision-lines', 'v_weapon_pip_prec_line_toggle', 'weapons', L('Precision lines on/off', 'Líneas de precisión sí/no', 'Lignes de précision oui/non', 'Linhas de precisão sim/não')],

  ['mining.laser-type', 'v_toggle_mining_laser_type', 'mining', L('Switch laser type', 'Cambiar tipo de láser', 'Changer le type de laser', 'Alternar tipo de laser')],
  ['mining.module-1', 'v_mining_use_consumable1', 'mining', L('Module 1', 'Módulo 1', 'Module 1', 'Módulo 1')],
  ['mining.module-2', 'v_mining_use_consumable2', 'mining', L('Module 2', 'Módulo 2', 'Module 2', 'Módulo 2')],
  ['mining.module-3', 'v_mining_use_consumable3', 'mining', L('Module 3', 'Módulo 3', 'Module 3', 'Módulo 3')],
  ['mining.permanent-modifier', 'v_mining_use_permanent_modifier', 'mining', L('Permanent modifier', 'Modificador permanente', 'Modificateur permanent', 'Modificador permanente')],
  ['mining.jettison', 'v_jettison_volatile_cargo', 'mining', L('Jettison volatile cargo', 'Soltar carga volátil', 'Larguer la cargaison volatile', 'Ejetar carga volátil')],

  ['salvage.gimbal-mode', 'v_salvage_toggle_gimbal_mode', 'salvage', L('Switch gimbal mode', 'Cambiar modo de cardán', 'Changer le mode de cardan', 'Alternar modo do cardan')],
  ['salvage.gimbal-reset', 'v_salvage_reset_gimbal', 'salvage', L('Reset gimbal', 'Centrar cardán', 'Recentrer le cardan', 'Centralizar cardan')],
  ['salvage.spacing-up', 'v_salvage_increase_beam_spacing', 'salvage', L('Wider beam spacing', 'Más separación de haces', 'Écarter les faisceaux', 'Afastar feixes')],
  ['salvage.spacing-down', 'v_salvage_decrease_beam_spacing', 'salvage', L('Narrower beam spacing', 'Menos separación de haces', 'Rapprocher les faisceaux', 'Aproximar feixes')],
  ['salvage.spacing-axis', 'v_salvage_toggle_beam_spacing_axis', 'salvage', L('Switch beam axis', 'Cambiar eje de haces', 'Changer l\'axe des faisceaux', 'Alternar eixo dos feixes')],
  ['salvage.focus-all', 'v_salvage_focus_all_heads', 'salvage', L('Focus all heads', 'Enfocar todos los cabezales', 'Viser avec toutes les têtes', 'Focar todas as cabeças')],
  ['salvage.focus-left', 'v_salvage_focus_left', 'salvage', L('Focus left head', 'Enfocar cabezal izquierdo', 'Viser avec la tête gauche', 'Focar cabeça esquerda')],
  ['salvage.focus-right', 'v_salvage_focus_right', 'salvage', L('Focus right head', 'Enfocar cabezal derecho', 'Viser avec la tête droite', 'Focar cabeça direita')],
  ['salvage.focus-fracture', 'v_salvage_focus_fracture', 'salvage', L('Focus fracture head', 'Enfocar cabezal de fractura', 'Viser avec la tête de fracture', 'Focar cabeça de fratura')],
  ['salvage.focus-disintegrate', 'v_salvage_focus_disintegrate', 'salvage', L('Focus disintegration head', 'Enfocar cabezal de desintegración', 'Viser avec la tête de désintégration', 'Focar cabeça de desintegração')],
  ['salvage.modifier-focused', 'v_salvage_cycle_modifiers_focused', 'salvage', L('Next modifier (focused)', 'Siguiente modificador (enfocado)', 'Modificateur suivant (visé)', 'Próximo modificador (focado)')],
  ['salvage.modifier-left', 'v_salvage_cycle_modifiers_left', 'salvage', L('Next modifier (left)', 'Siguiente modificador (izquierdo)', 'Modificateur suivant (gauche)', 'Próximo modificador (esquerdo)')],
  ['salvage.modifier-right', 'v_salvage_cycle_modifiers_right', 'salvage', L('Next modifier (right)', 'Siguiente modificador (derecho)', 'Modificateur suivant (droit)', 'Próximo modificador (direito)')],
  ['salvage.modifier-structural', 'v_salvage_cycle_modifiers_structural', 'salvage', L('Next modifier (structural)', 'Siguiente modificador (estructural)', 'Modificateur suivant (structurel)', 'Próximo modificador (estrutural)')],
  ['tractor.farther', 'tractor_beam_vehicle_increase_distance', 'salvage', L('Tractor beam farther', 'Alejar rayo tractor', 'Éloigner le rayon tracteur', 'Afastar raio trator')],
  ['tractor.closer', 'tractor_beam_vehicle_decrease_distance', 'salvage', L('Tractor beam closer', 'Acercar rayo tractor', 'Rapprocher le rayon tracteur', 'Aproximar raio trator')],

  ['player.mobiglas', 'mobiglas', 'player', L('mobiGlas', 'mobiGlas', 'mobiGlas', 'mobiGlas')],
  ['player.starmap', 'v_starmap', 'player', L('Star map', 'Mapa estelar', 'Carte stellaire', 'Mapa estelar')],
  ['player.helmet', 'toggleEquipHelmet', 'player', L('Helmet on/off', 'Ponerse/quitarse el casco', 'Mettre/retirer le casque', 'Colocar/tirar capacete')],
  ['player.flashlight', 'toggle_flashlight', 'player', L('Flashlight on/off', 'Encender/apagar linterna', 'Allumer/éteindre la lampe', 'Ligar/desligar lanterna')],
  ['player.visor-wipe', 'visor_wipe', 'player', L('Wipe visor', 'Limpiar visor', 'Essuyer la visière', 'Limpar viseira')],
];

export const ACTIONS = TABLE.map(([id, game, group, label]) => ({ id, game, group, label }));
export const GROUP_LABELS = GROUPS;
const BY_ID = new Map(ACTIONS.map((a) => [a.id, a]));

// The game's action name for one of ours, or null
export const gameAction = (id) => (BY_ID.get(id) || {}).game || null;
