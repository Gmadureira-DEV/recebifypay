import { c as createClient } from "./index-CJ84ac7P.mjs";
function createSupabaseClient() {
  const SUPABASE_URL = "https://ccyopjsjkfrxkzywdkwd.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjeW9wanNqa2ZyeGt6eXdka3dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4NjI1ODcsImV4cCI6MjA5NDQzODU4N30.WYEWVNnP2ejNVIeV9AnPc5RtQt9UGCxTaADwQldUEDQ";
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      storage: void 0,
      persistSession: true,
      autoRefreshToken: true
    }
  });
}
let _supabase;
const supabase = new Proxy({}, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  }
});
export {
  supabase as s
};
