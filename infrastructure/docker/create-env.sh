#!/bin/sh
# Writes .env next to docker-compose.yml, with a new random password for every part.
#   ./infrastructure/docker/create-env.sh demo.example.com
set -eu
cd "$(dirname "$0")/../.."

if [ -z "${1:-}" ]; then
  echo "Usage: ./infrastructure/docker/create-env.sh demo.example.com" >&2
  exit 1
fi
# The database keeps its first passwords, so new ones would lock everything out.
if [ -e .env ]; then
  echo ".env exists already. Nothing was changed." >&2
  exit 1
fi

random() { openssl rand -hex 24; }

# Only the owner of this file may read it.
umask 077
cat > .env <<EOF
DOMAIN=$1

POSTGRES_PASSWORD=$(random)
OWNER_PASSWORD=$(random)
APP_PASSWORD=$(random)
PLATFORM_PASSWORD=$(random)
STORAGE_PASSWORD=$(random)

# The password of every sample staff account.
SEED_PASSWORD=demo-$(openssl rand -hex 5)

# Optional. Shown on the public website when set.
CONTACT_EMAIL=
CONTACT_PHONE=
EOF
echo "Ready. The sample staff accounts use this password:"
grep SEED_PASSWORD .env | cut -d= -f2
