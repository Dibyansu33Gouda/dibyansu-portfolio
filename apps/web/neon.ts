import { defineConfig } from "@neon/config/v1";

// Portfolio Neon infrastructure-as-code policy:
// Postgres (default on branch), Object Storage (`uploads` + `certificates`),
// Managed Better Auth, and `portfolio` Neon Function.
export default defineConfig({
  preview: {
    realtime: true,
  },
  auth: true,
  buckets: {
    uploads: { access: "private" },
    certificates: { access: "public_read" },
  },
  functions: {
    portfolio: {
      name: "Portfolio Telemetry API",
      source: "neon-functions/portfolio.ts",
    },
  },
});
