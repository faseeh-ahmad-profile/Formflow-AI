import { extractProfile } from "@/lib/extractProfile";

const MAX_LENGTH = 5000;

// Profile values are never logged here.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const paragraph = (body as { paragraph?: unknown } | null)?.paragraph;
  if (typeof paragraph !== "string" || paragraph.trim() === "") {
    return Response.json({ error: "Please write a few sentences about yourself." }, { status: 400 });
  }
  if (paragraph.length > MAX_LENGTH) {
    return Response.json(
      { error: `Please keep your description under ${MAX_LENGTH} characters.` },
      { status: 413 },
    );
  }

  return Response.json({ profile: extractProfile(paragraph) });
}
