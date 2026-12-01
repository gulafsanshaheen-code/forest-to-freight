import { supabase } from "@/integrations/supabase/client";

const BUCKET = "compliance";
const MAX = 20 * 1024 * 1024;

/** Uploads a file under `folder` in the private evidence bucket and returns its path. */
export async function uploadEvidence(folder: string, file: File) {
  if (file.size > MAX) throw new Error("Files must be 20 MB or smaller.");
  const safe = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
  const path = `${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
  if (error) throw new Error("Upload failed — your role may not be allowed to add files.");
  return path;
}

/** Opens a private file in a new tab with a short-lived link. */
export async function openEvidence(path: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 120);
  if (error || !data) throw new Error("Couldn't open the file.");
  window.open(data.signedUrl, "_blank", "noopener");
}
