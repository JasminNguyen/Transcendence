# Transcendence

start project:
docker compose up -> starts db container and node container

note about `node_modules`:
`docker-compose.yml` mounts `/app/node_modules` as a named Docker volume (`node_modules:/app/node_modules`).
That means your host folder `transcendence_app/node_modules` can stay empty even though dependencies are installed
inside the running container.

start prisma studio:
docker compose exec app sh -lc 'BROWSER=none npx prisma studio --port 5555'

migrate tables:
docker compose exec app sh -lc 'npx prisma migrate dev'

seed tables:
docker compose exec app sh -lc 'npx prisma db seed'

add User via app API:
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"bob@example.com","name":"Bob","name2":"Bob2"}'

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
