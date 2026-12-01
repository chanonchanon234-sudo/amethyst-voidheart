import { system } from "@minecraft/server";

const CORE_COMPONENT_ID = "voidheart:activate_core";
const COOLDOWN_TICKS = 20 * 12;
const cooldownPlayers = new Set();

function activateVoidheart(event) {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;

  if (cooldownPlayers.has(player.id)) {
    player.sendMessage("§d[Voidheart] §7แกนคริสตัลกำลังฟื้นพลัง...");
    return;
  }

  cooldownPlayers.add(player.id);
  system.runTimeout(() => cooldownPlayers.delete(player.id), COOLDOWN_TICKS);

  // Temporary support effects: improved movement and protection.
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
  player.sendMessage("§d✦ AMETHYST VOIDHEART §f— แกนคริสตัลตอบสนองแล้ว!");
}

system.beforeEvents.startup.subscribe((event) => {
  event.itemComponentRegistry.registerCustomComponent(CORE_COMPONENT_ID, {
    onUse: activateVoidheart
  });
});
