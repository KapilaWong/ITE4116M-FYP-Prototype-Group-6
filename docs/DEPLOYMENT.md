# Deployment

The application is a single long-lived Node process (Next.js + Socket.IO). It needs a filesystem that
persists, so a VPS or a container host with a volume is the right target — not Vercel/Netlify.

## Live instance

| Item | Value |
| --- | --- |
| URL | `http://172.245.39.190:8080` |
| Host | AlmaLinux 8.9, 2 vCPU / 2.4 GB RAM |
| App directory | `/opt/pixel-vtt` |
| Node | `/opt/node` → portable Node 22 (system Node 10 untouched) |
| Process manager | systemd `pixel-vtt.service` |
| Reverse proxy | BT-Panel nginx, new vhost `/www/server/panel/vhost/nginx/pixel-vtt.conf` on `:8080` |
| Database | `/opt/pixel-vtt/prisma/prod.db` (SQLite, WAL) |
| Uploads | `/opt/pixel-vtt/public/uploads` |
| Firewall | `8080/tcp` opened in firewalld; `:3000` stays private |

Demo accounts use the password stored in `/opt/pixel-vtt/.env` (`SEED_PASSWORD`).

### Operations

```bash
systemctl status pixel-vtt
systemctl restart pixel-vtt
journalctl -u pixel-vtt -f
```

Update flow:

```bash
# from the workstation
tar -czf deploy.tar.gz --exclude=node_modules --exclude=.next --exclude=.git \
    --exclude=prisma/dev.db --exclude=.env .
pscp deploy.tar.gz root@HOST:/opt/pixel-vtt-deploy.tar.gz
# on the server
cd /opt/pixel-vtt
tar -xzf /opt/pixel-vtt-deploy.tar.gz
PATH=/opt/node/bin:$PATH npm ci
PATH=/opt/node/bin:$PATH npm run build
systemctl restart pixel-vtt
```

Never overwrite `.env` during an update. Never run `prisma db push --force-reset` on the server.

### Backup

```bash
cp /opt/pixel-vtt/prisma/prod.db /opt/backups/prod-$(date +%F).db
tar -czf /opt/backups/uploads-$(date +%F).tar.gz -C /opt/pixel-vtt/public uploads
```

## First-time setup (blank server)

1. **Node 22 without touching system packages**

   ```bash
   cd /opt
   V=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/ | grep -o 'node-v22[0-9.]*-linux-x64.tar.xz' | head -1)
   curl -fsSLO "https://nodejs.org/dist/latest-v22.x/$V"
   tar -xJf "$V" && ln -s "/opt/${V%.tar.xz}" /opt/node
   ```

2. **Upload and configure**

   ```bash
   mkdir -p /opt/pixel-vtt && tar -xzf /opt/pixel-vtt-deploy.tar.gz -C /opt/pixel-vtt
   cd /opt/pixel-vtt
   ```

   `.env`:

   ```ini
   NODE_ENV=production
   PORT=3000
   HOSTNAME=127.0.0.1
   DATABASE_URL="file:./prod.db"
   AUTH_SECRET="<openssl rand -hex 48>"
   SESSION_DAYS=7
   COOKIE_SECURE=false        # set true once TLS is in place
   AI_PROVIDER=disabled
   UPLOAD_DIR=public/uploads
   SEED_PASSWORD=<demo password>
   ```

3. **Install, migrate, build**

   ```bash
   export PATH=/opt/node/bin:$PATH
   npm ci
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   npm run build
   ```

4. **systemd** — `/etc/systemd/system/pixel-vtt.service`

   ```ini
   [Unit]
   Description=Pixel VTT (Next.js + Socket.IO)
   After=network.target

   [Service]
   Type=simple
   WorkingDirectory=/opt/pixel-vtt
   EnvironmentFile=/opt/pixel-vtt/.env
   Environment=NODE_ENV=production
   ExecStart=/opt/node/bin/node /opt/pixel-vtt/node_modules/tsx/dist/cli.mjs server.ts
   Restart=always
   RestartSec=3
   User=root
   LimitNOFILE=65535

   [Install]
   WantedBy=multi-user.target
   ```

   ```bash
   systemctl daemon-reload && systemctl enable --now pixel-vtt
   ```

5. **nginx vhost** (WebSocket-aware) — `/www/server/panel/vhost/nginx/pixel-vtt.conf`

   ```nginx
   server {
       listen 8080;
       client_max_body_size 10m;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection $http_connection;
           proxy_read_timeout 3600s;
           proxy_buffering off;
       }
   }
   ```

   `nginx -t && nginx -s reload`

6. **Firewall** — `firewall-cmd --permanent --add-port=8080/tcp && firewall-cmd --reload`

## Verification

```bash
# from the server
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/
# full realtime check through the proxy
cd /opt/pixel-vtt
BASE_URL=http://127.0.0.1:8080 SMOKE_PASSWORD=<demo password> \
  /opt/node/bin/node scripts/smoke-socket.mjs
```

## Hardening checklist

- [ ] Change the root password that was used during setup; prefer SSH keys and disable password login.
- [ ] Point a domain at the server, issue TLS (BT-Panel Let's Encrypt or certbot), then set
      `COOKIE_SECURE=true` and proxy on `:443`.
- [ ] Rotate the demo passwords before any public demonstration.
- [ ] Run the service as a dedicated unprivileged user and `chown` `/opt/pixel-vtt`.
- [ ] Schedule the database + uploads backup above.
