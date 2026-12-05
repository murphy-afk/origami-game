import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db";

const SEED_USERNAME = "origami";
const SEED_PASSWORD = "paper-cranes-123";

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
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
