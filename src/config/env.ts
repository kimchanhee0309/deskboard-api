import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().min(1).default("0.0.0.0"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  FRONTEND_ORIGIN: z.string().url().default("http://localhost:8081"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const fields = [
    ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
  ];

  throw new Error(`환경변수 설정을 확인해주세요: ${fields.join(", ")}`);
}

export const env = {
  port: result.data.PORT,
  host: result.data.HOST,
  nodeEnv: result.data.NODE_ENV,
  frontendOrigin: new URL(result.data.FRONTEND_ORIGIN).origin,
};
