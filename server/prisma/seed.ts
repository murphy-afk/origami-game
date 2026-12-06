import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db";
import { applyFold, createSquare } from "../../client/src/fold/sheet";
import { sheetPolygons } from "../../client/src/fold/target";
import type { Crease, FoldSide } from "../../client/src/fold/types";

const SEED_USERNAME = "origami";
const SEED_PASSWORD = "paper-cranes-123";

type Step = {
  text: string;
  crease: Crease;
  side: FoldSide;
};

function buildLevel(order: number, name: string, difficulty: number, steps: Step[]) {
  let sheet = createSquare(1);
  for (const step of steps) {
    sheet = applyFold(sheet, step.crease, step.side);
  }
  return {
    order,
    name,
    difficulty,
    par: steps.length,
    allowedFolds: steps.map((step) => step.crease),
    instructions: steps,
    targetShape: { polygons: sheetPolygons(sheet) },
  };
}

const LEVELS = [
  buildLevel(1, "First Fold", 1, [
    {
      text: "Fold the right edge over to the left",
      crease: { a: { x: 0.5, y: 0 }, b: { x: 0.5, y: 1 } },
      side: "positive",
    },
  ]),
  buildLevel(2, "Quarter Fold", 2, [
    {
      text: "Fold the right edge over to the left",
      crease: { a: { x: 0.5, y: 0 }, b: { x: 0.5, y: 1 } },
      side: "positive",
    },
    {
      text: "Fold the top edge down to the bottom",
      crease: { a: { x: 0, y: 0.5 }, b: { x: 1, y: 0.5 } },
      side: "negative",
    },
  ]),
  buildLevel(3, "The Triangle", 3, [
    {
      text: "Fold corner to corner along the diagonal",
      crease: { a: { x: 0, y: 0 }, b: { x: 1, y: 1 } },
      side: "positive",
    },
    {
      text: "Fold the right point over to the left edge",
      crease: { a: { x: 0.5, y: 0 }, b: { x: 0.5, y: 1 } },
      side: "positive",
    },
  ]),
];

async function main() {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  const user = await prisma.user.upsert({
    where: { username: SEED_USERNAME },
    update: { passwordHash },
    create: {
      username: SEED_USERNAME,
      passwordHash,
      progress: {
        create: { levelId: 1, moves: 7 },
      },
      folds: {
        create: {
          levelId: 1,
          name: "Classic crane base",
          steps: [
            { type: "valley", edge: "diagonal" },
            { type: "mountain", edge: "center" },
          ],
        },
      },
    },
  });

  const userCount = await prisma.user.count();
  console.log(
    `Seeded user "${user.username}" (password: ${SEED_PASSWORD}) — users in database: ${userCount}`,
  );

  for (const level of LEVELS) {
    await prisma.level.upsert({
      where: { order: level.order },
      update: level,
      create: level,
    });
    console.log(`${level.name} -> ${level.par} steps, target ${JSON.stringify(level.targetShape)}`);
  }
  const levelCount = await prisma.level.count();
  console.log(`Seeded levels in database: ${levelCount}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
