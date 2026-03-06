# Use a fixed Node version for reproducibility
FROM node:20.20-alpine

# Create and use /app inside the container
WORKDIR /app

# Enable Corepack so the pinned pnpm version from package.json can be used in Docker
RUN corepack enable

# Copy only dependency manifests first (enables Docker layer caching)
COPY transcendence_app/package.json transcendence_app/pnpm-lock.yaml ./

# Install dependencies deterministically from the lockfile
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true pnpm install --frozen-lockfile 

# TODO: Copy the rest of the project files into the image
COPY transcendence_app/next.config.ts transcendence_app/tsconfig.json transcendence_app/next-env.d.ts transcendence_app/postcss.config.mjs transcendence_app/eslint.config.mjs transcendence_app/prisma.config.ts ./
COPY transcendence_app/src ./src
COPY transcendence_app/public ./public
COPY transcendence_app/prisma ./prisma

# Generate Prisma client inside the image (so runtime has the client)
RUN pnpm exec prisma generate

# Next.js evaluates route modules during `next build`, so DATABASE_URL must
# exist at image build time as well (runtime env vars are not visible here).
ARG DATABASE_URL=postgresql://postgres:postgres_pw@db:5432/postgres_db?schema=public
ENV DATABASE_URL=${DATABASE_URL}

# Build Next.js for production (creates the .next output)
RUN pnpm run build

# Document the port the app listens on
EXPOSE 3000

# Start the production server (NOT "dev")
CMD ["pnpm", "run", "start"]