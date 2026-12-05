export type DatabaseEnv = {
  host: string;
  port: string;
  user: string;
  password: string;
  name: string;
};

export function readDatabaseEnv(): DatabaseEnv {
  return {
    host: process.env.DB_HOST ?? "localhost",
    port: process.env.DB_PORT ?? "3306",
    user: process.env.DB_USER ?? "",
    password: process.env.DB_PASSWORD ?? "",
    name: process.env.DB_NAME ?? "origami",
  };
}

export function databaseUrl(): string {
  const { host, port, user, password, name } = readDatabaseEnv();
  const userInfo = `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;
  return `mysql://${userInfo}@${host}:${port}/${name}`;
}
