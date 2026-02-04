# Transcendence

start project: 
docker compose up -> starts db container and node container

start prisma studio: 
docker compose exec app sh -lc 'cd /repo && BROWSER=none npx prisma studio --port 5555'

migrate tables:
docker compose exec app sh -lc 'cd /repo && npx prisma migrate dev'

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