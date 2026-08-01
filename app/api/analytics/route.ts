import { NextResponse, type NextRequest } from "next/server";
import { createPublicSupabaseClient } from "@/lib/supabase-public";

const validEvents = new Set(["collection_view", "item_view", "viewer_open"]);

export async function POST(request: NextRequest) {
  let payload: {
    event?: string;
    collectionId?: string;
    itemId?: string;
    route?: string;
    referrer?: string | null;
  };

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalido" }, { status: 400 });
  }

  if (!payload.event || !validEvents.has(payload.event) || !payload.route) {
    return NextResponse.json({ error: "Evento invalido" }, { status: 400 });
  }

  const sessionId = request.cookies.get("glb_session")?.value ?? crypto.randomUUID();
  const supabase = createPublicSupabaseClient();
  const { error } = await supabase.from("analytics_events").insert({
    event_name: payload.event,
    collection_id: payload.collectionId ?? null,
    item_id: payload.itemId ?? null,
    route: payload.route.slice(0, 500),
    session_id: sessionId,
    referrer: payload.referrer?.slice(0, 1000) ?? null,
    source: "web",
  });

  if (error && error.code !== "23505") {
    return NextResponse.json({ error: "No se pudo registrar" }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true }, { status: 202 });
  response.cookies.set("glb_session", sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return response;
}
