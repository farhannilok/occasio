# Running the demo

There are two ways. Both use the same files, and both are for **sample data only**.

- [On your own computer](#on-your-own-computer): free, for people on the same Wi-Fi.
- [On a server](#on-a-server): for people anywhere.

## On your own computer

Phones on the same Wi-Fi can open it, with a real certificate, so scanning tickets works too. Nobody
outside the Wi-Fi can.

1. Find your computer's address on the network. It usually starts with `192.168`:

   ```bash
   hostname -I
   ```

2. At [DuckDNS](https://www.duckdns.org), add a name and enter that address as its **current ip**, in
   place of the one it filled in by itself. Press **update ip**.
3. Start it. The first line asks for the token from the DuckDNS page, and prints the password of the
   sample staff accounts:

   ```bash
   cd infrastructure/docker
   ./create-env.sh occasio-demo.duckdns.org
   docker compose up --detach --build
   docker compose run --rm seed
   docker compose run --rm api node dist/create-platform-admin.js "Your Name" you@example.com
   ```

4. Wait about five minutes for the certificates, then open `https://occasio-demo.duckdns.org`.

On another Wi-Fi your computer gets another address, so repeat step 2 there. If the name does not
open although the certificates are ready, the router may block names that lead to a home address.
Use a phone's hotspot instead.

## On a server

It shows login codes on the screen and accepts pretend payments, so anyone who finds the address can
log in as any guest.

### What you need

- **A server** (VPS) with Ubuntu 24.04, 2 processor cores, 4 to 8 GB of memory, 40 GB of disk and a
  public IP address. Shared hosting is not enough. Oracle Cloud's free `VM.Standard.A1.Flex` fits,
  but signing up needs a card for international payments.
- **A name** from [DuckDNS](https://www.duckdns.org), such as `occasio-demo`. Enter the server's IP
  address there, and keep the token at the top of that page secret.

Below, replace `occasio-demo.duckdns.org` with your own name.

### 1. Open the server to visitors

Many companies leave this open already. At Oracle, open the server's subnet, then its security list. Add two ingress rules
from `0.0.0.0/0` for TCP: ports `80` and `443`. Leave port `22` as it is, for you.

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
cd occasio/infrastructure/docker
```

### 4. Start it

```bash
./create-env.sh occasio-demo.duckdns.org
docker compose up --detach --build
docker compose run --rm seed
docker compose run --rm api node dist/create-platform-admin.js "Your Name" you@example.com
```

1. The first line asks for the DuckDNS token and writes new random passwords to `.env`. It prints
   the password of the sample staff accounts.
2. The second builds and starts everything. The first time takes a while.
3. The third adds the sample organizations.
4. The last creates your own login for the master admin and prints its first password.

| Who              | Address                                       |
| ---------------- | --------------------------------------------- |
| Visitors         | `https://occasio-demo.duckdns.org`            |
| Guests           | `https://adsn.occasio-demo.duckdns.org`       |
| Staff            | `https://adsn.occasio-demo.duckdns.org/admin` |
| The Occasio team | `https://admin.occasio-demo.duckdns.org`      |

### Later

Run these in `infrastructure/docker`.

| To                           | Run                                                                 |
| ---------------------------- | ------------------------------------------------------------------- |
| Bring in new code            | `git pull && docker compose up --detach --build`                    |
| See what is running          | `docker compose ps`                                                 |
| Read the messages of a part  | `docker compose logs --tail 50 api`                                 |
| Free the space of old builds | `docker image prune`                                                |
| Stop it and keep the data    | `docker compose down`                                               |
| Start over with fresh data   | `docker compose down --volumes`, then step 4 without its first line |

### When something is wrong

- **The site does not open at all:** check the rules of step 1, and that DuckDNS shows the right IP
  address.
- **The browser warns about the certificate:** wait a few minutes after the first start. If it
  stays, `docker compose logs caddy` says why. A wrong DuckDNS token is the usual reason.
- **It opens for some people only:** a few networks block every DuckDNS name. Try mobile data.
  Our own domain will not have this problem.

### Before real people use it

This setup is a demo on purpose. Production also needs a real payment company and SMS service,
`APP_ENV=production`, daily backups stored somewhere else, monitoring, our own domain, and a
security test.
