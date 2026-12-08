import { serve } from "@hono/node-server";
import { app } from "./app.ts";

const host = "127.0.0.1";
const port = 3001;

serve({ fetch: app.fetch, hostname: host, port }, () => {
  console.log(`book-ai listening at http://${host}:${port}`);
});
