import { NextResponse, type NextRequest } from "next/server";
import { createPublicSupabaseClient } from "@/lib/supabase-public";

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const supabase = createPublicSupabaseClient();
  const { data: item } = await supabase
    .from("items")
    .select("id, collection_id, model_bucket, model_path, download_enabled")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!item || !item.download_enabled) {
    return NextResponse.json({ error: "Descarga no disponible" }, { status: 404 });
  }

  const { data: signed, error } = await supabase.storage
    .from(item.model_bucket)
    .createSignedUrl(item.model_path, 60, { download: true });

  if (error || !signed) {
    return NextResponse.json({ error: "Archivo no disponible" }, { status: 404 });
  }

  const sessionId = request.cookies.get("glb_session")?.value ?? crypto.randomUUID();
  const { error: analyticsError } = await supabase.from("analytics_events").insert({
    event_name: "download",
    collection_id: item.collection_id,
    item_id: item.id,
    route: request.nextUrl.pathname,
    session_id: sessionId,
    referrer: request.headers.get("referer")?.slice(0, 1000) ?? null,
    source: "download",
  });

  if (analyticsError && analyticsError.code !== "23505") {
    return NextResponse.json({ error: "No se pudo registrar la descarga" }, { status: 503 });
  }

  const response = NextResponse.redirect(signed.signedUrl, 303);
  response.cookies.set("glb_session", sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return response;
}
