// Supabase project the site reads from and the admin page writes to.
// Both values are safe to publish: the public (anon / publishable) key can only
// do what the row-level security rules in supabase/schema.sql allow.
// Never put the service_role / secret key here.
export const SUPABASE_URL = "https://hyxbrsubajgdgmbcbuqu.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_GTMLgLDJIkgXxIkc9NoKIQ_lvkjiSC7";

// Sign-ups are also copied to this Google Sheet (its Apps Script web app). Empty to stop.
export const SIGNUP_SHEET_URL =
  "https://script.google.com/macros/s/AKfycby8C8wlb2ucgkypsEACXAxFiCbyVFV4VlAy9kDwIUclpj6Ckvu3I2PXbZ8BKChl9mU/exec";

// Fetch rows from a table with the public key: rest("roles", "order=sort").
// All columns unless the query names them ("select=title,audience").
export async function rest(table, query = "", url = SUPABASE_URL, key = SUPABASE_ANON_KEY) {
  const q = /(^|&)select=/.test(query) ? query : "select=*" + (query ? "&" + query : "");
  const r = await fetch(`${url}/rest/v1/${table}?${q}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!r.ok) throw new Error(`${table}: ${r.status}`);
  return r.json();
}
