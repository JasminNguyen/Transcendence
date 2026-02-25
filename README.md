# Transcendence

## Route Groups and Layout Structure

The application uses **Next.js Route Groups** to organize pages with different layout requirements. Route groups (folder names in parentheses like `(auth)`, `(app)`, `(public)`) don't affect the URL structure but allow each group to have its own `layout.tsx` file.

**Why this approach?**

Without route groups, we would need to:
- Duplicate header and footer code across every page
- Manually wrap each page component with layout logic
- Risk inconsistencies when styling needs to change

Route groups solve this by applying a **single layout.tsx to all pages in that group**. When you add a new page to `(auth)`, it automatically gets the minimal, centered layout. When you add to `(app)`, it automatically gets the full header and footer.

Each route group's `layout.tsx` is minimal, it simply wraps page content with the appropriate layout component. Advantages of this approach
- Update headers once, all pages update automatically  
- Add new pages with zero layout boilerplate  
- Different sections (auth, app, public) can have different visual designs easily

## Getting Started

start project:
make

note about `node_modules`:
`docker-compose.yml` mounts `/app/node_modules` as a named Docker volume (`node_modules:/app/node_modules`).
That means your host folder `transcendence_app/node_modules` can stay empty even though dependencies are installed
inside the running container.

check if everything is set up to reach the website:
docker compose logs -f app
Why? -> docker containers might be running, but next.js is still doing startup work(installing packages, generating prisma client, applying migrations), webserver isn't listening until next dev actually starts

start prisma studio:
docker compose exec app sh -lc 'BROWSER=none npx prisma studio --port 5555' (now done automatically with make)

after modifying the tables, we have to migrate them in order to add them to the prisma/migrations folder:
docker compose exec app sh -lc 'npx prisma migrate dev' (done manually)

if the modification is already inside prisma/migrations we just have to run make since the Makefile calls 'npx prisma migrate deploy' which will apply the migration automatically

seed tables:
docker compose exec app sh -lc 'npx prisma db seed'

add User via app API:
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"bob@example.com","name":"Bob","username":"Bobbie","password":"123"}'

verify User is there even after startup (docker compose down
docker compose up -d):
curl http://localhost:3000/api/users

go inside db:
docker exec -it postgres-db /bin/bash
root@cbcc0df800fd:/# psql -U postgres -d postgres_db

check Tables:
postgres_db=# \dt

check Users:
postgres_db=# SELECT * FROM "User";

exit db: \q

exit container:
exit

**Development mode**

**How to access the page | Which port should be used**
* the default mode of next.js is 3000 (if 3000 is already in use, it tries 3001->3002->3003->...)
* if you want to overwrite the default port: npm run dev -- -p 4000
* in the development mode, the port setup was NOT hardcoded into package.json (so it is flexible)
  ("scripts": {
  "dev": "next dev -p 4000"
  })
* you are free not setup the port in the environmental varibale for your own development setup:
  env PORT=4000 npm run dev (or create a enc.local file and define it there)


**How to access the project's webpage using a VM with Oracles Virtual Box with the hosts browser:**
* Got to VM Settings → Network → Adapter 1 → NAT → Advanced → Port Forwarding
* Add a new rule to forward the clients port (of the VM) to the host, e. g.:
  Field	Value
  Name	HTTPS
  Protocol	TCP
  Host IP	(leave empty)
  Host Port	3000
  Guest IP	(leave empty)
  Guest Port	3000 (next.js-default port)
* Do the same for postgres-db (by default: 5432)
* If you have ufw enabled (check: sudo ufw status), allow both the forwarded ports (sudo ufw allow 3000)
* Now you can access your web-project running on a VM from the browsers host by entering: http://localhost:3000
* You can also try to test it with curl -k https://localhost (-k = ignore TLS certificate warnings, useful for self-signed certs in dev setups)
