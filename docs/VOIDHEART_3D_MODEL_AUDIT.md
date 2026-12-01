# Voidheart Full Armor — 3D model prototype

This is the first full-body Bedrock geometry prototype for the Amethyst Voidheart concept.

- Geometry identifier: `geometry.voidheart_full_armor`
- Skeleton bones: root, body, head, rightArm, leftArm, rightLeg, leftLeg, crystal_spikes
- Texture atlas: 128x128
- Design language: dark amethyst plate armor, raised shoulder crystals, chest core, helmet crest, arm and leg guards.

## Important status

This file is a geometry prototype committed for inspection. It is **not yet wired into the in-game wearable item**. The current in-game chest attachable remains a separate asset and needs correct slot/bone binding, texture UV verification, and in-game testing on Bedrock 26.60 before it can be called functional. The accompanying concept preview is an artistic blockout, not a screenshot from Minecraft.

## Next validation gates

1. Validate geometry schema and UV layout.
2. Build a matching 128x128 texture atlas.
3. Bind each armor section to the corresponding player bone / equipment slot.
4. Import into Minecraft Bedrock 26.60 and verify first-person, third-person, crouch, walk, and attack poses.
