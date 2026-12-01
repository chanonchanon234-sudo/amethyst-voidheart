import { system, world } from "@minecraft/server";

const CORE_COMPONENT_ID = "voidheart:activate_core";
const ENERGY_PROPERTY = "voidheart:energy";
const MAX_ENERGY = 100;
const ENERGY_COST = 25;
const REGEN_PER_SECOND = 5;
const REGEN_INTERVAL_TICKS = 20;

function getEnergy(player) {
  const stored = player.getDynamicProperty(ENERGY_PROPERTY);
  if (typeof stored !== "number") {
    player.setDynamicProperty(ENERGY_PROPERTY, MAX_ENERGY);
    return MAX_ENERGY;
  }
  return Math.max(0, Math.min(MAX_ENERGY, stored));
}

function activateVoidheart(event) {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;

  const energy = getEnergy(player);
  if (energy < ENERGY_COST) {
    player.sendMessage(
      `§d[VOIDHEART] §cพลังงานไม่เพียงพอ §7(${energy}/${MAX_ENERGY})`
    );
    return;
  }

  const remaining = energy - ENERGY_COST;
  player.setDynamicProperty(ENERGY_PROPERTY, remaining);

  player.addEffect("minecraft:speed", 20 * 8, {
    amplifier: 1,
    showParticles: true
  });
  player.addEffect("minecraft:resistance", 20 * 5, {
    amplifier: 0,
    showParticles: true
  });

  const location = player.location;
  player.dimension.spawnParticle("minecraft:totem_particle", {
    x: location.x,
    y: location.y + 1,
    z: location.z
  });
  player.playSound("random.orb", {
    volume: 0.8,
    pitch: 1.2
  });

  player.sendMessage(
    `§d✦ AMETHYST VOIDHEART §f— ปลดปล่อยพลังแล้ว §7พลังงาน: ${remaining}/${MAX_ENERGY}`
  );
}

system.beforeEvents.startup.subscribe((event) => {
  event.itemComponentRegistry.registerCustomComponent(CORE_COMPONENT_ID, {
    onUse: activateVoidheart
  });
});

// Initialize energy for new players and regenerate 5 energy every second.
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const energy = getEnergy(player);
    if (energy < MAX_ENERGY) {
      player.setDynamicProperty(
        ENERGY_PROPERTY,
        Math.min(MAX_ENERGY, energy + REGEN_PER_SECOND)
      );
    }
  }
}, REGEN_INTERVAL_TICKS);
