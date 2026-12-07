// Checks that a Supabase project is reachable and that anonymous sign-ins work.
// Usage: npm run check:supabase -- [env file]   (default: .env.local)
// The test user is deleted afterwards when SUPABASE_SERVICE_ROLE_KEY is set.
import { createClient } from "@supabase/supabase-js";

const envFile = process.argv[2] ?? ".env.local";
try {
  process.loadEnvFile(envFile);
} catch {
  console.error(`✖ Fichier introuvable : ${envFile}`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey) {
  console.error(
    "✖ NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY sont requis.",
  );
  process.exit(1);
}

console.log(`Projet : ${url} (fichier ${envFile})`);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const supabase = createClient(url, anonKey, options);

// 1. Anonymous sign-in
const { data, error } = await supabase.auth.signInAnonymously();
if (error) {
  console.error(`✖ Connexion anonyme refusée : ${error.message}`);
  if (error.code === "anonymous_provider_disabled") {
    console.error(
      "  → Activez « Allow anonymous sign-ins » dans Authentication → Sign In / Providers.",
    );
  }
  process.exit(1);
}
const user = data.user;
console.log(
  `✔ Connexion anonyme OK (utilisateur ${user?.id}, is_anonymous=${user?.is_anonymous})`,
);

// 2. The session token is accepted by the server
const { data: me, error: meError } = await supabase.auth.getUser();
if (meError || me.user?.id !== user?.id) {
  console.error(
    `✖ Le jeton de session n'est pas reconnu : ${meError?.message}`,
  );
  process.exit(1);
}
console.log("✔ Jeton de session reconnu par le serveur");
await supabase.auth.signOut();

// 3. Cleanup (and check of the service role key)
if (!serviceKey) {
  console.log(
    "ℹ SUPABASE_SERVICE_ROLE_KEY absente : supprimez l'utilisateur de test à la main (Authentication → Users).",
  );
  process.exit(0);
}
const admin = createClient(url, serviceKey, options);
const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
if (deleteError) {
  console.error(
    `✖ Clé service_role invalide ou refusée : ${deleteError.message}`,
  );
  process.exit(1);
}
console.log("✔ Clé service_role valide, utilisateur de test supprimé");
