import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { readDatabaseEnv } from "./db-url.js";

const { host, port, user, password, name } = readDatabaseEnv();

const adapter = new PrismaMariaDb({
  host,
  port: Number(port),
  user,
  password,
  database: name,
});

export const prisma = new PrismaClient({ adapter });
