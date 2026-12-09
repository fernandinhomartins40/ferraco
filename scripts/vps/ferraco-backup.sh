#!/bin/bash
# Backup diario do Ferraco: banco (pg_dump) + uploads, 14 dias de historico.
# Instalado em /usr/local/bin/ferraco-backup.sh; cron em /etc/cron.d/ferraco-backup.
# Os backups do deploy (/root/ferraco-volumes-backup-*) guardam so os 5 ultimos
# deploys: num dia com varios deploys, o backup de ontem some. Este nao depende de deploy.
# Aos domingos restaura o dump num banco descartavel para provar que ele funciona.
set -euo pipefail

DIR=/root/ferraco-backups-diarios
KEEP_DAYS=14
TS=$(date +%Y%m%d-%H%M)
DB="$DIR/banco-$TS.dump"
mkdir -p "$DIR"

docker exec ferraco-postgres pg_dump -U ferraco -d ferraco_crm -Fc --no-owner --no-acl > "$DB.tmp"
# pg_restore --list le o arquivo inteiro: um dump truncado falha aqui, nao no dia de restaurar
docker exec -i ferraco-postgres pg_restore --list < "$DB.tmp" > /dev/null
mv "$DB.tmp" "$DB"

docker run --rm -v ferraco-uploads:/data:ro -v "$DIR":/backup alpine \
  tar -czf "/backup/uploads-$TS.tar.gz" -C /data .

if [ "$(date +%u)" = 7 ]; then
  docker exec ferraco-postgres dropdb -U ferraco --if-exists ferraco_restore_test
  docker exec ferraco-postgres createdb -U ferraco ferraco_restore_test
  docker exec -i ferraco-postgres pg_restore -U ferraco -d ferraco_restore_test --no-owner --no-acl < "$DB"
  LEADS=$(docker exec ferraco-postgres psql -U ferraco -d ferraco_restore_test -At -c 'select count(*) from leads')
  docker exec ferraco-postgres dropdb -U ferraco ferraco_restore_test
  echo "$(date -Is) restauracao de teste ok: $LEADS leads"
fi

find "$DIR" \( -name 'banco-*.dump' -o -name 'uploads-*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete
echo "$(date -Is) ok banco $(du -h "$DB" | cut -f1)"
