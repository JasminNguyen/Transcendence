# Use a fixed Node version for reproducibility
FROM node:20.20-alpine

# Create and use /app inside the container
WORKDIR /app

# Enable Corepack so the pinned pnpm version from package.json can be used in Docker
RUN corepack enable

# Copy only dependency manifests first (enables Docker layer caching)
COPY package.json pnpm-lock.yaml ./

# Install dependencies deterministically from the lockfile
RUN pnpm install --frozen-lockfile

# TODO: Copy the rest of the project files into the image
COPY next.config.ts tsconfig.json next-env.d.ts postcss.config.mjs eslint.config.mjs prisma.config.ts ./
COPY src ./src
COPY public ./public
COPY prisma ./prisma

# Generate Prisma client inside the image (so runtime has the client)
RUN pnpm exec prisma generate

# Build Next.js for production (creates the .next output)
RUN pnpm run build

# Document the port the app listens on
EXPOSE 3000

# Start the production server (NOT "dev")
CMD ["pnpm", "run", "start"]