// Supabase settings come from the Netlify environment variables
//   NEXT_PUBLIC_SUPABASE_URL              e.g. https://abcd1234.supabase.co
//   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  the publishable (public) key, never the secret one
// Functions read them with supabaseEnv(); pages load them from /config.js.

export function supabaseEnv(env = process.env) {
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || "",
    key: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || "",
  };
}

// Fetch rows from a table with the public key: rest(url, key, "roles", "order=sort").
// All columns unless the query names them ("select=title,audience").
export async function rest(url, key, table, query = "") {
  const q = /(^|&)select=/.test(query) ? query : "select=*" + (query ? "&" + query : "");
  const r = await fetch(`${url}/rest/v1/${table}?${q}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!r.ok) throw new Error(`${table}: ${r.status}`);
  return r.json();
}
