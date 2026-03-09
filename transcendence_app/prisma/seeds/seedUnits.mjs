import { prisma } from "../tools/client.mjs";
import { UNITS } from "./units.mjs";
import { PREFERRED_UNITS } from "./preferredUnits.mjs";

export async function seedUnits() {
  for (const u of UNITS) {
    await prisma.unit.upsert({
      where: { symbol: u.symbol },
      update: { name: u.name, dimension: u.dimension, toBase: u.toBase, aliases: u.aliases },
      create: u,
    });
  }
  console.log(`✔ Units seeded (${UNITS.length})`);
}

export async function seedPreferredUnits() {
  // Wipe and re-insert so position order is always consistent.
  await prisma.preferredUnit.deleteMany();

  for (const p of PREFERRED_UNITS) {
    const unit = await prisma.unit.findUnique({ where: { symbol: p.symbol } });
    if (!unit) throw new Error(`PreferredUnit seed: unit symbol "${p.symbol}" not found`);

    await prisma.preferredUnit.create({
      data: {
        dimension:    p.dimension,
        unitId:       unit.id,
        thresholdMin: p.thresholdMin,
        thresholdMax: p.thresholdMax,
        position:     p.position,
      },
    });
  }
  console.log(`✔ PreferredUnits seeded (${PREFERRED_UNITS.length})`);
}
