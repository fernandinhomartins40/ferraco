#!/bin/sh
# Mantém o certificado "ferraco-produtos" com um nome por produto ativo:
# <slug>.metalurgicaferraco.com.br. Roda no host da VPS pelo cron (a cada 10 min).
#
# O DNS tem um registro curinga `*` -> VPS, então criar o produto no CRM já faz
# o subdomínio responder; este script só emite o HTTPS dele (validação HTTP-01
# pelo /var/www/certbot, a mesma do certificado principal). Nenhum token de DNS
# fica no servidor.
#
# Instalação (uma vez):
#   install -m 755 ferraco-product-certs.sh /usr/local/bin/
#   echo '*/10 * * * * root /usr/local/bin/ferraco-product-certs.sh >> /var/log/ferraco-product-certs.log 2>&1' > /etc/cron.d/ferraco-product-certs
set -eu

DOMAIN=metalurgicaferraco.com.br
CERT=ferraco-produtos
LIVE=/etc/letsencrypt/live/$CERT/cert.pem
BACKOFF=/var/tmp/ferraco-product-certs.failed

# Depois de uma falha espera 1 h: o Let's Encrypt limita tentativas falhas por hora
if [ -f "$BACKOFF" ] && [ $(( $(date +%s) - $(stat -c %Y "$BACKOFF") )) -lt 3600 ]; then exit 0; fi

SLUGS=$(curl -fsS --max-time 10 http://127.0.0.1:3050/api/public/product-slugs \
  | python3 -c 'import json,sys,re; print(" ".join(s for s in json.load(sys.stdin)["slugs"] if re.fullmatch(r"[a-z0-9-]{1,63}", s)))')
[ -n "$SLUGS" ] || exit 0

WANT=$(for s in $SLUGS; do echo "$s.$DOMAIN"; done | sort -u)
HAVE=$( [ -f "$LIVE" ] && openssl x509 -in "$LIVE" -noout -ext subjectAltName | grep -o "[a-z0-9-]*\.$DOMAIN" | sort -u || true)
[ "$WANT" = "$HAVE" ] && exit 0

echo "$(date -Is) produtos mudaram: $(echo $WANT)"
ARGS=$(for d in $WANT; do printf -- '-d %s ' "$d"; done)
# shellcheck disable=SC2086
if certbot certonly --webroot -w /var/www/certbot --cert-name "$CERT" $ARGS --non-interactive --agree-tos; then
  rm -f "$BACKOFF"
  nginx -t && systemctl reload nginx
  echo "$(date -Is) certificado $CERT atualizado"
else
  touch "$BACKOFF"
  echo "$(date -Is) certbot falhou; nova tentativa em 1 h" >&2
  exit 1
fi
