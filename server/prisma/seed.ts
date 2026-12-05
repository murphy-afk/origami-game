import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db";

const SEED_USERNAME = "origami";
const SEED_PASSWORD = "paper-cranes-123";

const FIRST_LEVEL = {
  order: 1,
  name: "First Fold",
  difficulty: 1,
  par: 1,
  allowedFolds: [{ a: { x: 0.5, y: 0 }, b: { x: 0.5, y: 1 } }],
  targetShape: {
    polygons: [
      [
        [0, 0],
        [0.5, 0],
        [0.5, 1],
        [0, 1],
      ],
    ],
  },
};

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

  await prisma.level.upsert({
    where: { order: FIRST_LEVEL.order },
    update: FIRST_LEVEL,
    create: FIRST_LEVEL,
  });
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
