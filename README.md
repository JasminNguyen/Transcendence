# Transcendence

start project: 
docker compose up -> starts db container and node container

start prisma studio: 
docker compose exec app sh -lc 'cd /repo && BROWSER=none npx prisma studio --port 5555'

migrate tables:
docker compose exec app sh -lc 'cd /repo && npx prisma migrate dev'