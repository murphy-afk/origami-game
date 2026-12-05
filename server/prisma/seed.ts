import "dotenv/config";
import { prisma } from "../src/db";

async function main() {
  const user = await prisma.user.upsert({
    where: { username: "origami" },
    update: {},
    create: {
      username: "origami",
      passwordHash: "seed-placeholder-replaced-in-session-4",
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
  console.log(`Seeded user "${user.username}" — users in database: ${userCount}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
