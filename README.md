# Transcendence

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

**How to access the project's webpage using a VM with Oracles Virtual Box with the hosts browser:**
* Got to VM Settings → Network → Adapter 1 → NAT → Advanced → Port Forwarding
* Add a new rule to forward the clients port (of the VM) to the host:
  Field	Value
  Name	HTTPS
  Protocol	TCP
  Host IP	(leave empty)
  Host Port	3000
  Guest IP	(leave empty)
  Guest Port	3000
* Do the same for 5432 (postgres-db)
* If you have ufw enabled (check: sudo ufw status), allow both the forwarded ports (sudo ufw allow 3000)
* Now you can access your web-project running on a VM from the browsers host by entering: http://localhost:3000
* You can also try to test it with curl -k https://localhost (-k = ignore TLS certificate warnings, useful for self-signed certs in dev setups)
