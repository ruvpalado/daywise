import { Pool } from "pg";
const globalDB = globalThis as typeof globalThis & { daywisePool?: Pool };
export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_NOT_CONFIGURED");
  const connection = new URL(process.env.DATABASE_URL);
  connection.searchParams.set("sslmode", "verify-full");
  return (globalDB.daywisePool ??= new Pool({
    connectionString: connection.toString(),
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
  }));
}
export const models = {
  user: { modelName: "daywise_user" },
  session: { modelName: "daywise_session" },
  account: { modelName: "daywise_account" },
  verification: { modelName: "daywise_verification" },
};
