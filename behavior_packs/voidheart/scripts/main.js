import { system, world, ItemStack, EquipmentSlot } from "@minecraft/server";

const ENERGY_PROPERTY = "voidheart:energy";
const MAX_ENERGY = 100;
const ENERGY_COSTS = {
  burst: 20,
  shield: 30,
  awakening: 60
};
const skillCooldowns = new Map();
const activeAwakenings = new Map();
const previousChestArmor = new Map();
const AWAKENING_DURATION = 20 * 15;

function getEnergy(player) {
  const stored = player.getDynamicProperty(ENERGY_PROPERTY);
  if (typeof stored !== "number") {
    player.setDynamicProperty(ENERGY_PROPERTY, MAX_ENERGY);
    return MAX_ENERGY;
  }
  return Math.max(0, Math.min(MAX_ENERGY, stored));
}

function spendEnergy(player, amount, skillName) {
  const energy = getEnergy(player);
  if (energy < amount) {
    player.sendMessage(`§d[VOIDHEART] §cพลังงานไม่พอสำหรับ ${skillName} §7(${energy}/${MAX_ENERGY})`);
    return false;
  }
  player.setDynamicProperty(ENERGY_PROPERTY, energy - amount);
  player.sendMessage(`§d[VOIDHEART] §f${skillName} §7พลังงานคงเหลือ ${energy - amount}/${MAX_ENERGY}`);
  return true;
}

function cooldownReady(player, key) {
  const id = player.id + ":" + key;
  const until = skillCooldowns.get(id) ?? 0;
  if (system.currentTick < until) {
    player.sendMessage("§d[VOIDHEART] §7สกิลนี้ยังอยู่ในช่วงพักฟื้น");
    return false;
  }
  return true;
}

function startCooldown(player, key, ticks) {
  skillCooldowns.set(player.id + ":" + key, system.currentTick + ticks);
}

function playCoreBurst(player) {
  const p = player.location;
  try {
    player.dimension.spawnParticle("minecraft:totem_particle", { x: p.x, y: p.y + 1, z: p.z });
  } catch {}
  try {
    player.playSound("random.orb", { volume: 1, pitch: 0.8 });
  } catch {}
}

function spawnAwakeningAura(player) {
  const p = player.location;
  const tick = system.currentTick;
  const radius = 1.15;
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i / 8) + tick * 0.035;
    const point = {
      x: p.x + Math.cos(angle) * radius,
      y: p.y + 0.15 + Math.sin(tick * 0.08 + i) * 0.12,
      z: p.z + Math.sin(angle) * radius
    };
    try {
      player.dimension.spawnParticle("minecraft:totem_particle", point);
    } catch {}
  }
  try {
    player.dimension.spawnParticle("minecraft:totem_particle", { x: p.x, y: p.y + 1.2, z: p.z });
  } catch {}
}

function useBurst(event) {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;
  if (!cooldownReady(player, "burst")) return;
  if (!spendEnergy(player, ENERGY_COSTS.burst, "Voidheart Burst")) return;
  startCooldown(player, "burst", 20 * 5);

  const targets = player.dimension.getEntities({
    location: player.location,
    maxDistance: 6,
    families: ["monster"]
  });
  for (const target of targets) {
    if (target.id === player.id) continue;
    try {
      target.addEffect("minecraft:slowness", 20 * 5, { amplifier: 1, showParticles: true });
      target.addEffect("minecraft:weakness", 20 * 5, { amplifier: 0, showParticles: true });
    } catch {}
  }
  playCoreBurst(player);
  player.sendMessage("§d✦ VOIDHEART BURST §f— คลื่นคริสตัลถูกปลดปล่อย!");
}

function useShield(event) {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;
  if (!cooldownReady(player, "shield")) return;
  if (!spendEnergy(player, ENERGY_COSTS.shield, "Amethyst Shield")) return;
  startCooldown(player, "shield", 20 * 8);

  player.addEffect("minecraft:resistance", 20 * 12, { amplifier: 1, showParticles: true });
  player.addEffect("minecraft:absorption", 20 * 12, { amplifier: 1, showParticles: true });
  playCoreBurst(player);
  player.sendMessage("§5✧ AMETHYST SHIELD §f— เกราะคริสตัลปกป้องคุณแล้ว!");
}

function useAwakening(event) {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;
  if (!cooldownReady(player, "awakening")) return;
  if (getEnergy(player) < ENERGY_COSTS.awakening) {
    spendEnergy(player, ENERGY_COSTS.awakening, "Voidheart Awakening");
    return;
  }

  const equippable = player.getComponent("minecraft:equippable");
  if (!equippable) {
    player.sendMessage("§d[VOIDHEART] §cไม่สามารถเรียกเกราะร่างพลังได้ในขณะนี้");
    return;
  }

  try {
    const currentChest = equippable.getEquipment(EquipmentSlot.Chest);
    previousChestArmor.set(player.id, currentChest ? currentChest.clone() : undefined);
    const equipped = equippable.setEquipment(
      EquipmentSlot.Chest,
      new ItemStack("voidheart:awakening_armor", 1)
    );
    if (!equipped) {
      previousChestArmor.delete(player.id);
      player.sendMessage("§d[VOIDHEART] §cสวมเกราะร่างพลังไม่สำเร็จ");
      return;
    }
  } catch {
    previousChestArmor.delete(player.id);
    player.sendMessage("§d[VOIDHEART] §cเกิดข้อผิดพลาดขณะสวมเกราะร่างพลัง");
    return;
  }

  if (!spendEnergy(player, ENERGY_COSTS.awakening, "Voidheart Awakening")) {
    try { equippable.setEquipment(EquipmentSlot.Chest, previousChestArmor.get(player.id)); } catch {}
    previousChestArmor.delete(player.id);
    return;
  }
  startCooldown(player, "awakening", 20 * 20);

  player.addEffect("minecraft:speed", AWAKENING_DURATION, { amplifier: 2, showParticles: true });
  player.addEffect("minecraft:strength", AWAKENING_DURATION, { amplifier: 1, showParticles: true });
  player.addEffect("minecraft:resistance", AWAKENING_DURATION, { amplifier: 1, showParticles: true });
  activeAwakenings.set(player.id, system.currentTick + AWAKENING_DURATION);
  playCoreBurst(player);
  player.sendMessage("§d✦ VOIDHEART AWAKENING §f— สถานะตื่นรู้เริ่มทำงาน!");
}

system.beforeEvents.startup.subscribe((event) => {
  const registry = event.itemComponentRegistry;
  registry.registerCustomComponent("voidheart:activate_core", {
    onUse(event) {
      const player = event.source;
      if (!player || player.typeId !== "minecraft:player") return;
      const energy = getEnergy(player);
      if (energy < 25) {
        player.sendMessage(`§d[VOIDHEART] §cพลังงานไม่เพียงพอ §7(${energy}/${MAX_ENERGY})`);
        return;
      }
      player.setDynamicProperty(ENERGY_PROPERTY, energy - 25);
      player.addEffect("minecraft:speed", 20 * 8, { amplifier: 1, showParticles: true });
      player.addEffect("minecraft:resistance", 20 * 5, { amplifier: 0, showParticles: true });
      playCoreBurst(player);
      player.sendMessage(`§d✦ AMETHYST VOIDHEART §f— แกนคริสตัลตอบสนองแล้ว §7พลังงาน ${energy - 25}/${MAX_ENERGY}`);
    }
  });
  registry.registerCustomComponent("voidheart:burst", { onUse: useBurst });
  registry.registerCustomComponent("voidheart:shield", { onUse: useShield });
  registry.registerCustomComponent("voidheart:awakening", { onUse: useAwakening });
});

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const energy = getEnergy(player);
    if (energy < MAX_ENERGY) {
      player.setDynamicProperty(ENERGY_PROPERTY, Math.min(MAX_ENERGY, energy + 5));
    }

    const currentEnergy = getEnergy(player);
    const filled = Math.floor(currentEnergy / 10);
    const bar = "§d" + "▰".repeat(filled) + "§8" + "▱".repeat(10 - filled);
    try {
      player.onScreenDisplay.setActionBar("§5VOIDHEART §r" + bar + " §f" + currentEnergy + "/" + MAX_ENERGY);
    } catch {}
  }
}, 20);

// Visual aura while Awakening is active: a rotating purple particle ring.
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const endTick = activeAwakenings.get(player.id);
    if (endTick === undefined) continue;
    if (system.currentTick >= endTick) {
      activeAwakenings.delete(player.id);
      try {
        const equippable = player.getComponent("minecraft:equippable");
        if (equippable) {
          const current = equippable.getEquipment(EquipmentSlot.Chest);
          if (current?.typeId === "voidheart:awakening_armor") {
            equippable.setEquipment(EquipmentSlot.Chest, previousChestArmor.get(player.id));
          }
        }
      } catch {}
      previousChestArmor.delete(player.id);
      player.sendMessage("§5✧ VOIDHEART FORM §f— พลังตื่นรู้สิ้นสุดลงแล้ว");
      continue;
    }
    spawnAwakeningAura(player);
  }
}, 4);
