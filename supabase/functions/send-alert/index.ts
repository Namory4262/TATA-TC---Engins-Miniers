// Supabase Edge Function : send-alert
// Envoi sécurisé d'alertes e-mail via Resend (offre gratuite : 3 000 e-mails/mois, 100/jour)
// Déploiement : supabase functions deploy send-alert
// Secrets requis : supabase secrets set RESEND_API_KEY=... ALERT_FROM_EMAIL=alertes@votre-domaine.com

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface AlertPayload {
  evenement:
    | "nouvelle_panne"
    | "engin_immobilise"
    | "maintenance_proche"
    | "maintenance_retard"
    | "reparation_terminee"
    | "rapport_periodique";
  sujet: string;
  corpsHtml: string;
  destinataires?: string[];
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Méthode non autorisée", { status: 405 });
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("ALERT_FROM_EMAIL") ?? "TATA TC <onboarding@resend.dev>";
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  if (!resendKey) {
    return new Response(JSON.stringify({ error: "RESEND_API_KEY manquant" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  const payload = (await req.json()) as AlertPayload;

  let destinataires = payload.destinataires ?? [];
  if (destinataires.length === 0) {
    const { data: regle } = await supabase
      .from("regles_alertes_email")
      .select("actif, destinataires")
      .eq("evenement", payload.evenement)
      .single();

    if (!regle || !regle.actif || !regle.destinataires?.length) {
      return new Response(JSON.stringify({ skipped: true, reason: "Règle inactive ou sans destinataires" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    destinataires = regle.destinataires;
  }

  const resendRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: destinataires,
      subject: `[TATA TC] ${payload.sujet}`,
      html: payload.corpsHtml,
    }),
  });

  const ok = resendRes.ok;
  const details = ok ? null : await resendRes.text();

  await supabase.from("journaux_emails").insert({
    evenement: payload.evenement,
    destinataires,
    sujet: payload.sujet,
    statut: ok ? "envoye" : "erreur",
    erreur: details,
  });

  return new Response(JSON.stringify({ ok, details }), {
    status: ok ? 200 : 502,
    headers: { "Content-Type": "application/json" },
  });
});
