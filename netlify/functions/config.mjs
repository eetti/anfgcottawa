// Serves /config.js: the Supabase settings from the Netlify environment, for the
// sign-up and admin pages (they have no build step, so they can't read env vars).
// Only public values belong here: the URL and the publishable key.

import { supabaseEnv } from "../../lib/supabase.js";

// Sign-ups are also copied to this Google Sheet (its Apps Script web app). Empty to stop.
const SIGNUP_SHEET_URL =
  "https://script.google.com/macros/s/AKfycby8C8wlb2ucgkypsEACXAxFiCbyVFV4VlAy9kDwIUclpj6Ckvu3I2PXbZ8BKChl9mU/exec";

export default async () => {
  const { url, key } = supabaseEnv();
  if (!url || !key) console.error("NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set");
  const body = [
    `export const SUPABASE_URL = ${JSON.stringify(url)};`,
    `export const SUPABASE_ANON_KEY = ${JSON.stringify(key)};`,
    `export const SIGNUP_SHEET_URL = ${JSON.stringify(process.env.SIGNUP_SHEET_URL ?? SIGNUP_SHEET_URL)};`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
};

export const config = { path: "/config.js" };
