-- Lead que respondeu "sair"/"parar" no WhatsApp: automações e recorrências param de enviar.
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "whatsappOptOutAt" TIMESTAMP(3);
