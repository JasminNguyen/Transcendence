# Use a specific version for consistency
FROM node:20-alpine

# Install openssl for Prisma (required on Alpine)
RUN apk add --no-cache openssl

WORKDIR /app

# 1. Install dependencies first to leverage Docker cache
COPY package*.json ./
RUN npm install

# 2. Copy Prisma schema first
# This allows us to generate the client without re-copying all source code
COPY prisma ./prisma/
RUN npx prisma generate

# 3. Copy the rest of the application code
COPY . .

# 4. Document the port the app listens on
EXPOSE 3000

# We omit the CMD here because we will manage the startup logic 
# in the docker-compose file to handle the DB migration sequence.
