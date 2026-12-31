# Caddy with one addition: it can prove to Let's Encrypt that a DuckDNS name is ours.
# That is the only way to get a certificate for every organization's address at once.
FROM caddy:2-builder AS build
RUN xcaddy build --with github.com/caddy-dns/duckdns

FROM caddy:2-alpine
COPY --from=build /usr/bin/caddy /usr/bin/caddy
COPY Caddyfile /etc/caddy/Caddyfile
