import { Hono } from "hono";
import { OCRError, recognizeImage } from "./ocr.ts";
import { generateSummary, SummaryError } from "./summarize.ts";

export const app = new Hono();

app.get("/", (context) => context.json({ status: "ok" }));

app.post("/ocr", async (context) => {
  try {
    const image = new Uint8Array(await context.req.arrayBuffer());
    if (!image.length) return context.json({ error: "Expected image bytes." }, 400);
    return context.json(await recognizeImage(image));
  } catch (error) {
    if (error instanceof OCRError) {
      return context.json({ error: error.message }, error.status);
    }
    console.error("[book-ai] Unexpected OCR error.", error);
    return context.json({ error: "Could not recognize image text." }, 502);
  }
});

app.post("/summarize", async (context) => {
  const request = await context.req.json<{ title?: unknown; content?: unknown }>().catch(() => null);
  if (typeof request?.title !== "string" || typeof request.content !== "string"
    || !/\[s-\d+\]/.test(request.content)) {
    return context.json({ error: "Expected a title and content with sentence IDs." }, 400);
  }

  try {
    console.log("[book-ai] Generating summary.");
    return context.json(await generateSummary({ title: request.title, content: request.content }));
  } catch (error) {
    if (error instanceof SummaryError) {
      return context.json({ error: error.message }, error.status);
    }
    console.error("[book-ai] Unexpected summary generation error.", error);
    return context.json({ error: "Could not generate a summary." }, 502);
  }
});
