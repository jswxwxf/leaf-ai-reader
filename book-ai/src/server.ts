import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { config } from "dotenv";
import { app } from "./app.ts";

config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

const host = "127.0.0.1";
const port = 3001;

serve({ fetch: app.fetch, hostname: host, port }, () => {
  console.log(`book-ai listening at http://${host}:${port}`);
});
