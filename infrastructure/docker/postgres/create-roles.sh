#!/bin/sh
# Runs once, when the database is created. Each part of Occasio gets its own
# database account, so a mistake in one cannot use the powers of another:
#
#   occasio_owner     creates and changes tables, used only by migrations
#   occasio_app       serves organizations, always limited by row-level security
#   occasio_platform  serves the master admin
set -eu

psql --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set database="$POSTGRES_DB" \
  --set owner_password="$OWNER_PASSWORD" \
  --set app_password="$APP_PASSWORD" \
  --set platform_password="$PLATFORM_PASSWORD" <<'SQL'
CREATE ROLE occasio_owner LOGIN PASSWORD :'owner_password' NOSUPERUSER NOBYPASSRLS;
CREATE ROLE occasio_app LOGIN PASSWORD :'app_password' NOSUPERUSER NOBYPASSRLS;
CREATE ROLE occasio_platform LOGIN PASSWORD :'platform_password' NOSUPERUSER NOBYPASSRLS;

ALTER DATABASE :"database" OWNER TO occasio_owner;
REVOKE ALL ON DATABASE :"database" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"database" TO occasio_app, occasio_platform;
SQL
