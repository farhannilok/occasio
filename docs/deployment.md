# Running the demo

Docker runs Occasio, and your own nginx on the same server handles HTTPS and passes visitors on. It
is for **sample data only**.

It shows login codes on the screen and accepts pretend payments, so anyone who finds the address can
log in as any guest.

### What you need

- **A server** (VPS) with Ubuntu 24.04, 2 processor cores, 4 to 8 GB of memory, 40 GB of disk and a
  public IP address. Shared hosting is not enough. Oracle Cloud's free `VM.Standard.A1.Flex` fits,
  but signing up needs a card for international payments.
- **nginx** on that server, outside Docker.
- **A domain**, such as `demo.example.com`. Point both `demo.example.com` and `*.demo.example.com` at
  the server, because every organization has an address of its own.
- **A certificate** that covers both names. Let's Encrypt gives a `*.` certificate only through a
  DNS check, so certbot needs the plugin of your DNS company.

Below, replace `demo.example.com` with your own name.

### 1. Open the server to visitors

Allow TCP ports `80` and `443`, for nginx. Many companies leave them open already. Leave port `22` as
it is, for you. Occasio's own ports listen on `127.0.0.1` only, so they need no rule.

### 2. Install Docker

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```

Log out and in again, so that the second line takes effect.

### 3. Get the code

The repository is private, so the server needs a key of its own that can only read:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub
```

On GitHub, open the repository's **Settings**, then **Deploy keys**, and add what was printed. Do
not allow write access. Then:

```bash
git clone git@github.com:farhannilok/occasio.git
cd occasio
```

### 4. Start it

```bash
./infrastructure/docker/create-env.sh demo.example.com
docker compose up --detach --build
docker compose run --rm seed
docker compose run --rm api node dist/create-platform-admin.js "Your Name" you@example.com
```

1. The first line writes new random passwords to `.env`. It prints the password of the sample staff
   accounts.
2. The second builds and starts everything. The first time takes a while.
3. The third adds the sample organizations.
4. The last creates your own login for the master admin and prints its first password.

### 5. Connect nginx

| Website             | Address                        | Port on the server |
| ------------------- | ------------------------------ | ------------------ |
| Public website      | `demo.example.com`             | `127.0.0.1:3300`   |
| Master admin        | `admin.demo.example.com`       | `127.0.0.1:3200`   |
| Organization portal | any other `*.demo.example.com` | `127.0.0.1:3100`   |

The API has no port. Each website passes `/api` on to it inside Docker.

Save this as `/etc/nginx/conf.d/occasio.conf`, with your own name and certificate paths:

```nginx
# An exact name wins over "*.", so the order does not matter.
map $host $occasio_port {
    hostnames;
    demo.example.com        3300;
    admin.demo.example.com  3200;
    *.demo.example.com      3100;
}

server {
    listen 80;
    server_name demo.example.com *.demo.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name www.demo.example.com;
    ssl_certificate     /etc/letsencrypt/live/demo.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/demo.example.com/privkey.pem;
    return 301 https://demo.example.com$request_uri;
}

server {
    listen 443 ssl;
    server_name demo.example.com *.demo.example.com;
    ssl_certificate     /etc/letsencrypt/live/demo.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/demo.example.com/privkey.pem;

    # Larger than any picture we accept. The usual limit of 1 MB would refuse photos.
    client_max_body_size 10m;

    add_header Strict-Transport-Security "max-age=31536000" always;
    # The demo holds invented people and events, so search engines should not list it.
    add_header X-Robots-Tag "noindex, nofollow" always;

    location / {
        proxy_pass http://127.0.0.1:$occasio_port;
        proxy_http_version 1.1;
        # These replace whatever the visitor sent. The API trusts them for login locks
        # and to choose the organization, so keep all four.
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-Host  $host;
        proxy_set_header X-Forwarded-For   $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then check it and load it:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

| Who              | Address                                       |
| ---------------- | --------------------------------------------- |
| Visitors         | `https://demo.example.com`                    |
| Guests           | `https://adsn.demo.example.com`               |
| Staff            | `https://adsn.demo.example.com/admin`         |
| The Occasio team | `https://admin.demo.example.com`              |

### Later

Run these in the `occasio` folder.

| To                           | Run                                                                 |
| ---------------------------- | ------------------------------------------------------------------- |
| Bring in new code            | `git pull && docker compose up --detach --build`                    |
| See what is running          | `docker compose ps`                                                 |
| Read the messages of a part  | `docker compose logs --tail 50 api`                                 |
| Free the space of old builds | `docker image prune`                                                |
| Stop it and keep the data    | `docker compose down`                                               |
| Start over with fresh data   | `docker compose down --volumes`, then step 4 without its first line |

### When something is wrong

- **The site does not open at all:** check the rules of step 1, and that the domain shows the right
  IP address.
- **nginx says "502 Bad Gateway":** `docker compose ps` shows whether the websites are running.
- **Every organization is "not found":** `DOMAIN` in `.env` must be the same name as in nginx.

### Before real people use it

This setup is a demo on purpose. Production also needs a real payment company and SMS service,
`APP_ENV=production`, daily backups stored somewhere else, monitoring, our own domain, and a
security test.
