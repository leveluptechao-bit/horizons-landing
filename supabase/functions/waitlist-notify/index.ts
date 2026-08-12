// Supabase Edge Function: waitlist-notify
// Acionada por trigger Postgres (pg_net) em cada INSERT na tabela horizons_waitlist.
// Envia: (1) notificacao para o dono do produto, (2) confirmacao para quem se inscreveu.
//
// Variaveis de ambiente necessarias (Supabase Edge Function secrets):
//   RESEND_API_KEY   - chave da API da Resend
//   NOTIFY_TO        - email que recebe a notificacao de cada inscricao
//   FROM_ADDRESS     - remetente (ex: "Horizons <onboarding@resend.dev>")
//   WEBHOOK_SECRET   - segredo partilhado com o trigger Postgres (header x-webhook-secret)

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const NOTIFY_TO = Deno.env.get("NOTIFY_TO") ?? "";
const FROM_ADDRESS = Deno.env.get("FROM_ADDRESS") ?? "Horizons <onboarding@resend.dev>";
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";

async function sendEmail(to: string, subject: string, html: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM_ADDRESS, to: [to], subject, html }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405 });
  }

  const secretHeader = req.headers.get("x-webhook-secret");
  if (secretHeader !== WEBHOOK_SECRET) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid json" }), { status: 400 });
  }

  const { tipo, nome, email, telefone, provincia, nicho, mensagem } = payload;

  const results: Record<string, unknown> = {};

  const notifyHtml = `
    <div style="font-family: Georgia, serif; background:#0A0A12; color:#F2F0FA; padding:24px;">
      <h2 style="color:#C4B0F0;">Nova inscricao na Horizons</h2>
      <p><strong>Tipo:</strong> ${tipo}</p>
      <p><strong>Nome:</strong> ${nome}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Telefone:</strong> ${telefone || "-"}</p>
      <p><strong>Provincia:</strong> ${provincia || "-"}</p>
      <p><strong>Nicho:</strong> ${nicho || "-"}</p>
      <p><strong>Mensagem:</strong> ${mensagem || "-"}</p>
    </div>
  `;
  results.notify = await sendEmail(NOTIFY_TO, `Nova inscricao Horizons - ${nome} (${tipo})`, notifyHtml);

  if (typeof email === "string" && email.length > 0) {
    const isMarca = tipo === "marca";
    const confirmHtml = `
      <div style="font-family: Georgia, serif; background:#0A0A12; color:#F2F0FA; padding:32px; border-radius:8px;">
        <p style="font-family: 'Courier New', monospace; text-transform:uppercase; letter-spacing:0.2em; font-size:12px; color:#C4B0F0;">Horizons</p>
        <h2 style="color:#F2F0FA;">Estas na lista, ${nome}.</h2>
        <p style="color:#B8B4CC; line-height:1.6;">
          Obrigado por te inscreveres como ${isMarca ? "marca" : "criador(a)"}. Vamos avisar-te assim que a Horizons abrir acesso.
        </p>
        <p style="color:#B8B4CC; font-size:13px; margin-top:24px;">Um produto Vexa Tech Studios - Angola</p>
      </div>
    `;
    results.confirm = await sendEmail(email, "Estas na lista de espera da Horizons", confirmHtml);
  } else {
    results.confirm = { skipped: true, reason: "email ausente" };
  }

  return new Response(JSON.stringify({ ok: true, results }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
