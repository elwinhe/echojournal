import { z } from "zod";

const Env = z.object({
  NODE_ENV: z.enum(["development","test","production"]).default("development"),
  PORT: z.string().default("8787"),
  OPENAI_API_KEY: z.string().optional(),
  DATABASE_URL: z.string().optional(),      // for Prisma/Postgres or SQLite
  QDRANT_URL: z.string().optional(),
  QDRANT_API_KEY: z.string().optional(),
  REDIS_URL: z.string().optional(),
});

export type Env = z.infer<typeof Env>;
export const env: Env = Env.parse(process.env);

export default env;
