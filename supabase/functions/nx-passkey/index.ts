// nx-passkey: "Entrar com Face ID" da Nexos (chaves de acesso, padrão WebAuthn), sem depender da opção do painel.
// O rosto ou a digital ficam só no aparelho; aqui guardamos apenas a chave pública e conferimos a assinatura.
// Ações (POST { acao, ... }):
//   cadastro_opcoes  (com sessão)  -> { challenge_id, options }
//   cadastro_conferir(com sessão)  { challenge_id, credential } -> { ok }
//   entrada_opcoes                  -> { challenge_id, options }
//   entrada_conferir                { challenge_id, credential } -> { token_hash, email } (o app troca por sessão com verifyOtp)
//   listar / remover (com sessão)  { id }
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "npm:@simplewebauthn/server@13.1.1";
import { isoBase64URL } from "npm:@simplewebauthn/server@13.1.1/helpers";

const RP_ID = "nexosperformanceesaude.com.br";
const RP_NOME = "Nexos";
const ORIGENS = ["https://nexosperformanceesaude.com.br", "https://www.nexosperformanceesaude.com.br"];
const VALIDADE_MS = 5 * 60 * 1000;

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cors = (origem: string | null) => ({
  "Access-Control-Allow-Origin": origem && ORIGENS.includes(origem) ? origem : ORIGENS[0],
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
});

function aparelho(ua: string) {
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  return "Aparelho";
}

async function usuario(req: Request) {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await admin.auth.getUser(jwt);
  return data?.user || null;
}

async function guardarDesafio(desafio: string, tipo: string, userId: string | null) {
  await admin.from("nx_passkey_desafios").delete().lt("criado_em", new Date(Date.now() - VALIDADE_MS).toISOString());
  const { data, error } = await admin
    .from("nx_passkey_desafios")
    .insert({ desafio, tipo, user_id: userId })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

// usa o desafio uma vez só e apaga
async function pegarDesafio(id: string, tipo: string) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ""))) return null;
  const { data } = await admin.from("nx_passkey_desafios").delete().eq("id", id).eq("tipo", tipo).select().maybeSingle();
  if (!data || Date.now() - new Date(data.criado_em).getTime() > VALIDADE_MS) return null;
  return data as { desafio: string; user_id: string | null };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  const json = (d: unknown, s = 200) =>
    new Response(JSON.stringify(d), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  const erro = (codigo: string, s = 400) => json({ error_code: codigo, msg: codigo }, s);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return erro("metodo", 405);
  try {
    const b = await req.json().catch(() => ({}));
    const acao = String(b.acao || "");

    if (acao === "status") return json({ ok: true });

    // ---------- entrar ----------
    if (acao === "entrada_opcoes") {
      const options = await generateAuthenticationOptions({ rpID: RP_ID, userVerification: "required", allowCredentials: [] });
      return json({ challenge_id: await guardarDesafio(options.challenge, "entrada", null), options });
    }
    if (acao === "entrada_conferir") {
      const cred = b.credential;
      if (!cred || !cred.id) return erro("credencial");
      const d = await pegarDesafio(b.challenge_id, "entrada");
      if (!d) return erro("webauthn_challenge_expired");
      const { data: pk } = await admin.from("nx_passkeys").select("*").eq("id", cred.id).maybeSingle();
      if (!pk) return erro("webauthn_credential_not_found", 404);
      const v = await verifyAuthenticationResponse({
        response: cred,
        expectedChallenge: d.desafio,
        expectedOrigin: ORIGENS,
        expectedRPID: RP_ID,
        requireUserVerification: true,
        credential: {
          id: pk.id,
          publicKey: isoBase64URL.toBuffer(pk.chave_publica),
          counter: Number(pk.contador || 0),
          transports: pk.transportes || [],
        },
      });
      if (!v.verified) return erro("webauthn_verification_failed", 401);
      const { data: u } = await admin.auth.admin.getUserById(pk.user_id);
      const user = u?.user;
      if (!user || !user.email) return erro("webauthn_credential_not_found", 404);
      if ((user as { banned_until?: string }).banned_until && new Date((user as { banned_until: string }).banned_until) > new Date())
        return erro("user_banned", 403);
      await admin
        .from("nx_passkeys")
        .update({ contador: v.authenticationInfo.newCounter, usado_em: new Date().toISOString() })
        .eq("id", pk.id);
      // gera um link de entrada (não manda e-mail) e devolve só o código; o app troca por sessão na hora
      const { data: lk, error: le } = await admin.auth.admin.generateLink({ type: "magiclink", email: user.email });
      if (le || !lk?.properties?.hashed_token) throw le || new Error("sem link");
      return json({ token_hash: lk.properties.hashed_token, email: user.email });
    }

    // ---------- daqui para baixo precisa estar logado ----------
    const user = await usuario(req);
    if (!user) return erro("sem_sessao", 401);

    if (acao === "cadastro_opcoes") {
      const { data: minhas } = await admin.from("nx_passkeys").select("id,transportes").eq("user_id", user.id);
      if ((minhas || []).length >= 10) return erro("too_many_passkeys");
      const { data: mb } = await admin.from("nx_membros").select("nome").eq("user_id", user.id).limit(1).maybeSingle();
      const options = await generateRegistrationOptions({
        rpName: RP_NOME,
        rpID: RP_ID,
        userID: new TextEncoder().encode(user.id),
        userName: user.email || user.id,
        userDisplayName: (mb?.nome as string) || user.email || "Nexos",
        attestationType: "none",
        excludeCredentials: (minhas || []).map((m) => ({ id: m.id, transports: m.transportes || [] })),
        authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" },
      });
      return json({ challenge_id: await guardarDesafio(options.challenge, "cadastro", user.id), options });
    }
    if (acao === "cadastro_conferir") {
      const d = await pegarDesafio(b.challenge_id, "cadastro");
      if (!d || d.user_id !== user.id) return erro("webauthn_challenge_expired");
      const v = await verifyRegistrationResponse({
        response: b.credential,
        expectedChallenge: d.desafio,
        expectedOrigin: ORIGENS,
        expectedRPID: RP_ID,
        requireUserVerification: true,
      });
      if (!v.verified || !v.registrationInfo) return erro("webauthn_verification_failed", 401);
      const c = v.registrationInfo.credential;
      const { error } = await admin.from("nx_passkeys").insert({
        id: c.id,
        user_id: user.id,
        chave_publica: isoBase64URL.fromBuffer(c.publicKey),
        contador: c.counter || 0,
        transportes: c.transports || [],
        aparelho: aparelho(req.headers.get("user-agent") || ""),
      });
      if (error) return erro(error.code === "23505" ? "webauthn_credential_exists" : "falha_salvar");
      return json({ ok: true, id: c.id });
    }
    if (acao === "listar") {
      const { data } = await admin
        .from("nx_passkeys")
        .select("id,aparelho,criado_em,usado_em")
        .eq("user_id", user.id)
        .order("criado_em", { ascending: false });
      return json(
        (data || []).map((p) => ({ id: p.id, friendly_name: p.aparelho, created_at: p.criado_em, last_used_at: p.usado_em })),
      );
    }
    if (acao === "remover") {
      await admin.from("nx_passkeys").delete().eq("id", String(b.id || "")).eq("user_id", user.id);
      return json({ ok: true });
    }
    return erro("acao");
  } catch (e) {
    console.error(e);
    return json({ error_code: "erro_interno", msg: String((e as Error).message || e) }, 500);
  }
});
