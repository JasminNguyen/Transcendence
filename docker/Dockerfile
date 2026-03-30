# The Dockerfiles was split into two stages to optimize the final image size and build time. 
# The builder stage installs all dependencies and builds the Next.js app, 
# while the runner stage only contains the built app and its runtime dependencies.
# Use a fixed Node version for reproducibility
FROM node:20.20-alpine AS builder

# Create and use /app inside the container
WORKDIR /app

# Enable Corepack so the pinned pnpm version from package.json can be used in Docker
RUN corepack enable

# Copy only dependency manifests first (enables Docker layer caching)
COPY transcendence_app/package.json transcendence_app/pnpm-lock.yaml ./

# Prisma generate runs in postinstall, so schema/config must exist before install.
COPY transcendence_app/prisma.config.ts ./
COPY transcendence_app/prisma ./prisma

# Install dependencies deterministically from the lockfile
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true pnpm install --frozen-lockfile 

# Copy the rest of the project files into the image
COPY transcendence_app/next.config.mjs transcendence_app/tsconfig.json transcendence_app/next-env.d.ts transcendence_app/postcss.config.mjs transcendence_app/eslint.config.mjs ./
COPY transcendence_app/src ./src
COPY transcendence_app/public ./public

# Generate Prisma client inside the image (so runtime has the client)
RUN pnpm exec prisma generate

# Tools image target used by migration/seed/studio services.
# It includes dependencies + Prisma artifacts but skips Next.js build.
FROM builder AS tools

# App builder stage keeps Next.js build separate from tooling jobs.
FROM builder AS app-builder

# Next.js may evaluate route modules during `next build`, so DATABASE_URL must
# exist at build time. Keep it builder-only to avoid persisting secrets in the
# final runtime image.
ARG DATABASE_URL

# Build Next.js for production (creates the .next output)
RUN pnpm run build

# Remove devDependencies before handing artifacts to the runtime image.
# Ignore lifecycle scripts here because `postinstall` calls `prisma generate`,
# and the prisma CLI is a devDependency that gets removed during prune.
RUN npm_config_ignore_scripts=true pnpm prune --prod

# Runtime image: contains only what is needed to serve the built app.
FROM node:20.20-alpine AS runner

WORKDIR /app

RUN corepack enable

COPY --from=app-builder /app/package.json ./
COPY --from=app-builder /app/pnpm-lock.yaml ./
COPY --from=app-builder /app/next.config.mjs ./
COPY --from=app-builder /app/public ./public
COPY --from=app-builder /app/.next ./.next
COPY --from=app-builder /app/node_modules ./node_modules
COPY --from=app-builder /app/src/llm ./src/llm

# Document the port the app listens on
EXPOSE 3000

# Start the production server (NOT "dev")
CMD ["pnpm", "run", "start"]