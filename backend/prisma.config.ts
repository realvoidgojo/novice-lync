import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    /* Use the DIRECT_URL (Session mode/Direct) for CLI commands like db push */
    url: env("DIRECT_URL") || env("DATABASE_URL"),
  },
});
