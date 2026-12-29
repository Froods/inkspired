// supabase/functions/cleanup-user-storage/index.ts
// Called by the `on-user-deleted` trigger on auth.users. It runs without a key
// (verify_jwt = false), so it only ever deletes files of users that no longer exist.
import { createClient } from "npm:@supabase/supabase-js@2";

// New-format API keys: a JSON object keyed by key name.
const secretKey: string = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BATCH_SIZE = 100;

Deno.serve(async (req) => {
  const payload = await req.json().catch(() => null);

  // Webhooks on DELETE send the deleted row in old_record, not record
  const userId = payload?.old_record?.id;
  if (typeof userId !== "string" || !UUID.test(userId)) {
    return new Response("No user ID in payload", { status: 400 });
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, secretKey);

  // Continue only when Auth confirms that the user is gone (404).
  const { data, error: userError } = await supabase.auth.admin.getUserById(userId);
  if (data?.user) {
    return new Response("User still exists", { status: 403 });
  }
  if (userError?.status !== 404) {
    console.error("Failed to look up user:", userError?.message);
    return new Response("Could not verify user", { status: 500 });
  }

  // Storage lists a limited number of files per call, so delete in batches until
  // the user's folder is empty.
  const bucket = supabase.storage.from("tattoo-images");
  let deletedCount = 0;

  while (true) {
    const { data: files, error: listError } = await bucket.list(userId, { limit: BATCH_SIZE });

    if (listError) {
      console.error("Failed to list files:", listError.message);
      return new Response(JSON.stringify({ error: listError.message }), { status: 500 });
    }

    if (!files || files.length === 0) break;

    const paths = files.map((f: { name: string }) => `${userId}/${f.name}`);
    const { data: removed, error: deleteError } = await bucket.remove(paths);

    if (deleteError) {
      console.error("Failed to delete files:", deleteError.message);
      return new Response(JSON.stringify({ error: deleteError.message }), { status: 500 });
    }

    // Nothing was removed, so listing again would loop forever.
    if (!removed || removed.length === 0) {
      console.error(`Could not delete ${paths.length} remaining file(s) for user ${userId}`);
      return new Response(JSON.stringify({ error: "Could not delete all files" }), { status: 500 });
    }

    deletedCount += removed.length;
  }

  if (deletedCount > 0) {
    console.log(`Deleted ${deletedCount} file(s) for user ${userId}`);
  }

  return new Response(JSON.stringify({ success: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
