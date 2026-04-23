# Dockerfile Setup Guide

## Why This Document Exists

This guide explains how the production Docker setup in this project works, with
a strong focus on learning. It is written for students who want to understand
not only *what* the files do, but also *why* they are structured this way.

The two most important files are:

- `docker/Dockerfile`
- `docker/docker-compose.prod.yml`

Together, they define how the application is built and how the different
containers are started in the production-like setup.

---

## Big Picture

This project uses a **multi-stage Docker build**.

That means the Dockerfile does not produce only one simple image in one linear
step. Instead, it defines multiple named stages, each with a different purpose.

In this project, the important stages are:

- `builder`
- `tools`
- `app-builder`
- `runner`

You can think of them like this:

- `builder`: prepare the workspace and install everything needed to build
- `tools`: reuse the prepared environment for Prisma-related jobs
- `app-builder`: create the production build of the Next.js app
- `runner`: create the final runtime image that actually serves the app

This is a very common real-world Docker pattern because it keeps the final image
cleaner, smaller, and easier to reason about.

---

## What A Dockerfile Does

A `Dockerfile` is a recipe for building a Docker image.

An image is a packaged filesystem plus metadata. When Docker starts an image, it
creates a **container** from it.

So the relationship is:

1. `Dockerfile` describes how to build an image
2. Docker builds the image
3. Docker runs a container from that image

Very roughly:

```text
Dockerfile -> image -> container
```

Important idea:

- An **image** is like a template
- A **container** is a running instance of that template

---

## What Docker Compose Does

`docker-compose.prod.yml` does not replace the Dockerfile. Instead, it uses the
Dockerfile.

Compose describes:

- which services exist
- which image each service uses
- whether the image should be built
- which environment variables the service gets
- which ports, volumes, and dependencies it has

In this project, Compose starts multiple services such as:

- `app`
- `db`
- `nginx`
- `migrate`
- `seed`
- `studio`
- monitoring services

So:

- the Dockerfile explains how to build the application image(s)
- Compose explains how to run the full stack together

---

## Why The Dockerfile Is Split Into Builder And Runner

The main reason is that **building** an app and **running** an app are not the
same job.

To build this project, Docker needs tools and files such as:

- dependency metadata
- `pnpm`
- Prisma schema/config
- development dependencies
- source files
- the Next.js build process

But after the app has already been built, the running container does not need
all of that setup anymore.

The final production container mostly needs:

- Node.js
- production dependencies
- the built `.next` output
- public assets
- the command that starts the app

That is why the Dockerfile is split.

### Why this is useful

- The final image is smaller.
- Fewer tools are shipped into production.
- The attack surface is reduced.
- The build process is easier to separate from runtime behavior.
- Secrets and build-only data can stay out of the final image more easily.

If everything happened in one single stage, the final image would often contain
extra files, caches, and tooling that are useful only while building.

---

## Multi-Stage Builds

The feature that makes this possible is called a **multi-stage build**.

A stage starts with a `FROM` instruction:

```dockerfile
FROM node:20-alpine AS builder
```

The `AS builder` part gives that stage a name. Later stages can then reuse it:

```dockerfile
FROM builder AS app-builder
COPY --from=app-builder ...
```

This is powerful because Docker lets you:

- create one stage for setup
- another for compiling or building
- another for the final runtime image
- and optionally another for tools or maintenance tasks

You do not need separate Dockerfiles for every purpose.

---

## Stage-By-Stage Explanation Of This Project

### 1. `builder`

The `builder` stage is the common preparation stage.

Its job is to:

- start from a fixed Node image
- create the working directory
- enable Corepack
- copy dependency files first
- install dependencies
- copy the application source
- generate the Prisma client

This stage is the foundation for later stages.

You can think of it as the project’s Docker workspace setup.

### 2. `tools`

The `tools` stage is based directly on `builder`.

It exists for jobs that need:

- installed dependencies
- Prisma files
- Prisma-generated artifacts

But do **not** need the final Next.js production build.

In this project, that is useful for services such as:

- database migrations
- seeding
- Prisma Studio

This is a smart design because it avoids maintaining a second Dockerfile just
for Prisma jobs.

### 3. `app-builder`

The `app-builder` stage also starts from `builder`, but now its focus is the
application build.

This stage:

- accepts `DATABASE_URL` as a build argument
- runs `pnpm run build`
- prunes development dependencies with `pnpm prune --prod`

At this point, the application has been built for production and the dependency
tree is reduced to production-only packages.

### 4. `runner`

The `runner` stage is the final production image.

It starts fresh again from a clean Node base image and copies in only the files
needed to run the application.

This is the important idea:

- `runner` does not redo the build
- it only receives the finished build artifacts from `app-builder`

That is why the final image stays smaller and cleaner.

---

## A Simple Mental Model

Imagine a bakery:

- `builder` is the kitchen setup
- `app-builder` is where the cake is baked
- `runner` is the display box holding the finished cake
- `tools` is the side workstation used for maintenance tasks

You do not send the entire kitchen to the customer. You only send the finished
product in a clean package.

That is exactly the idea behind multi-stage Docker builds.

---

## Why `tools` Exists In Addition To Builder And Runner

Students often ask: if there is already a `builder`, why create `tools` too?

The answer is separation of purpose.

`builder` is mainly a base stage used by other stages. It is an internal
checkpoint in the build process.

`tools` is a deliberate output stage for Prisma-related jobs. It gives Compose a
stable target to build and run for commands like:

- `prisma migrate deploy`
- `prisma db seed`
- `prisma studio`

So the `tools` stage is not there because Docker *needs* it. It is there
because the project design benefits from having a dedicated image for operational
tasks.

---

## Why `DATABASE_URL` Is Passed As A Build Argument

The Dockerfile uses:

```dockerfile
ARG DATABASE_URL
```

This is done because `next build` may evaluate code paths that expect a database
URL to exist during the build.

That does **not** necessarily mean the build truly connects to the real
database. It means the variable may need to be present so the build process does
not fail.

In `docker-compose.prod.yml`, the `app` service passes a dummy build-time value.
Then the real runtime `DATABASE_URL` is injected later via the `environment`
section.

This separation is useful because:

- the build has what it needs
- the final runtime gets the real database hostname and password
- secrets are less likely to leak into the final image layers

---

## Why Dockerfile Command Order Matters

The order of commands in a Dockerfile matters because Docker builds images in
**layers**.

Each instruction such as `COPY` or `RUN` creates a new layer. Docker tries to
reuse unchanged layers from cache during later builds.

That is why this project copies dependency files first:

- `package.json`
- `pnpm-lock.yaml`

Then it runs dependency installation before copying the rest of the source code.

Why is that smart?

Because application code changes more often than dependency files. If only a
source file changes, Docker can often reuse the expensive dependency-install
layer from cache instead of reinstalling everything.

So this ordering improves build speed.

### Good cache-friendly pattern

```dockerfile
COPY package.json pnpm-lock.yaml ./
RUN pnpm install
COPY src ./src
RUN pnpm run build
```

### Less efficient pattern

```dockerfile
COPY . .
RUN pnpm install
RUN pnpm run build
```

In the second version, almost any file change can invalidate the dependency
layer and force a full reinstall.

---

## Why Prisma Is Treated Carefully

This project uses Prisma, and Prisma has generated artifacts.

That is why the Dockerfile:

- copies Prisma files before install
- avoids an unwanted postinstall generate step during installation
- explicitly runs `pnpm exec prisma generate`

This matters because the runtime app needs the generated Prisma client. If it
were missing, database access would fail.

So Prisma is not just another library here. It is part of the build process.

---

## Why `pnpm prune --prod` Is Used

After building the app, the Dockerfile runs:

```dockerfile
pnpm prune --prod
```

This removes development dependencies from `node_modules`.

That is useful because many packages are only needed while building:

- linters
- TypeScript tooling
- test tools
- Prisma CLI in some setups

But the running production app usually does not need them.

So this command helps ensure the runtime image gets only production
dependencies.

---

## How `COPY --from=...` Works

This is one of the most important multi-stage features.

Example:

```dockerfile
COPY --from=app-builder /app/.next ./.next
```

This means:

- look inside the stage named `app-builder`
- take `/app/.next` from there
- copy it into the current stage

This allows one stage to build something and another stage to receive only the
final result.

Without this feature, multi-stage builds would not be nearly as useful.

---

## Understanding `build.context: ..`

In `docker-compose.prod.yml`, you will see entries like:

```yaml
build:
  context: ..
  dockerfile: docker/Dockerfile
```

Students often misread `context` as `content`, but the real key is
**`context`**.

### What build context means

The build context is the directory whose files Docker is allowed to see during
the build.

In this project:

- the compose file lives in `docker/`
- `context: ..` means “use the parent directory”
- the parent directory is the project root

So `context: ..` tells Docker:

> Build using the whole repository root as the available file context.

This is necessary because the Dockerfile copies files like:

- `transcendence_app/package.json`
- `transcendence_app/src`
- `transcendence_app/public`

Those files are not inside the `docker/` directory. They are in the project
root.

If the context were only `.`, Docker would see only the `docker/` folder and
those `COPY` instructions would fail.

### Mental model

- `context` = which files Docker may access
- `dockerfile` = which build recipe Docker should follow

They work together, but they are not the same thing.

---

## Understanding `target: tools`

In the production Compose file, some services use:

```yaml
build:
  context: ..
  dockerfile: docker/Dockerfile
  target: tools
```

This tells Docker:

> Build this Dockerfile only up to the stage named `tools`, and use that stage
> as the image for this service.

That is how services like:

- `migrate`
- `seed`
- `studio`

can use the `tools` stage instead of the final `runner` stage.

### Why this is useful

These jobs need Prisma tooling, but they do not need to run the full web app.

So using `target: tools` means:

- the service gets dependencies and Prisma setup
- the service skips the unnecessary final web runtime image
- one Dockerfile can support multiple service roles

This is a very elegant use of multi-stage builds.

---

## What Happens When No `target` Is Given

If you build a multi-stage Dockerfile without specifying a target, Docker builds
to the **last stage** by default.

In this project, the last stage is `runner`.

So when the `app` service builds the Dockerfile without a `target`, it ends up
using the final production app image.

That is exactly what the web application service should do.

---

## Can You See These Stages In `docker images`?

Not in the simple way many beginners expect.

The names `builder`, `tools`, `app-builder`, and `runner` are primarily
**stage names**, not automatically user-facing image names.

That means you should not expect `docker images` to always show a neat list
like:

- `builder`
- `tools`
- `app-builder`
- `runner`

Instead, `docker images` usually shows:

- explicitly tagged images
- final built images
- Compose-generated image names
- cached/intermediate layers in Docker’s internal build system

### Important distinction

- stage name = internal build checkpoint
- image tag = saved image name you can easily list and reuse

For example, the `app` service sets:

```yaml
image: transcendence-app:prod
```

So that final image is easy to find in `docker images`.

But the `tools` stage is typically selected through Compose `target: tools`, not
because it has a nice standalone tag by default.

If you wanted a manual tag for the `tools` stage, you could build it directly:

```bash
docker build -f docker/Dockerfile --target tools -t transcendence-tools .
```

Then `docker images` would show `transcendence-tools`.

---

## Build Stages Are Not The Same As Running Containers

Another important beginner concept:

- a **build stage** exists while Docker is constructing an image
- a **container** exists when Docker runs an image

So:

- `tools` in the Dockerfile is a stage
- `migrate`, `seed`, and `studio` in Compose are services that run containers
  built from that stage

Do not mix up:

- stage names
- image names
- service names
- container names

They are related, but not identical.

---

## How This Project Uses The Dockerfile In Practice

Here is the practical flow in production:

### For the web app

1. Compose builds the Dockerfile to the last stage
2. the last stage is `runner`
3. the resulting image is used by the `app` service
4. the container starts with `pnpm run start`

### For migration/seed/studio jobs

1. Compose builds the same Dockerfile
2. but it stops at `target: tools`
3. the resulting image is used for a Prisma-oriented service
4. the service runs a command such as `prisma migrate deploy`

This is a good example of using one Dockerfile to create multiple useful image
outputs.

---

## ASCII Diagram

```text
                    +------------------+
                    |  node:20-alpine  |
                    +---------+--------+
                              |
                              v
                    +------------------+
                    |     builder      |
                    | install deps     |
                    | copy source      |
                    | prisma generate  |
                    +----+--------+----+
                         |        |
                         |        |
                         v        v
                +-------------+  +------------------+
                |    tools    |  |   app-builder    |
                | prisma jobs |  | next build       |
                | migrate     |  | prune --prod     |
                | seed        |  +---------+--------+
                | studio      |            |
                +-------------+            v
                                   +------------------+
                                   |      runner      |
                                   | final app image  |
                                   | production start |
                                   +------------------+
```

---

## Why This Design Is Better Than A Single Huge Dockerfile Stage

A single-stage Dockerfile would work, but it would usually be worse for a
project like this.

Problems with one huge stage:

- more unnecessary files in the final image
- larger image size
- weaker separation between build tools and runtime
- more chances to ship development tooling into production
- harder reasoning about what the runtime truly needs

Benefits of the current design:

- reusable common setup
- dedicated tools image for Prisma tasks
- isolated app build stage
- slim runtime image
- easier long-term maintenance

This is why multi-stage Dockerfiles are considered a best practice in many
projects.

---

## Common Questions

### Why not run `pnpm install` again in `runner`?

Because that would make the final image build slower and would repeat work that
has already been done. The current setup builds once, prunes dependencies, and
copies the result into the runtime image.

### Why start `runner` from a fresh base image?

Because it gives a cleaner runtime image. The final container contains less
build history and fewer unnecessary artifacts.

### Is `tools` only for development?

Not exactly. In this project, it is mainly for operational jobs such as
migrations and seeding. Those can be needed in production workflows too.

### Does `ARG` behave like `ENV`?

No.

- `ARG` is mainly for build-time values
- `ENV` is for runtime environment variables inside the image/container

This is a very important distinction in Docker.

### Does `EXPOSE` publish a port?

No. `EXPOSE` is documentation inside the image. Actual host port publishing
happens when the container is run, usually in Compose with `ports:`.

---

## Glossary

### Docker image

A packaged filesystem and metadata used to start containers.

### Docker container

A running instance of an image.

### Dockerfile

A text file describing how to build an image.

### Layer

A cached build step created by Docker instructions such as `RUN`, `COPY`, and
`ADD`.

### Build context

The directory tree Docker can access during build time.

### Multi-stage build

A Docker build with multiple named `FROM` stages.

### Target

A selected stage that Docker should stop at when building.

### Runtime image

The final image used to run the application.

---

## Key Takeaways

- This project uses a **multi-stage Docker build**.
- `builder` prepares dependencies and source for later stages.
- `tools` is a dedicated stage for Prisma-related services.
- `app-builder` creates the production Next.js build.
- `runner` is the final clean runtime image.
- `context: ..` means Docker builds with the project root as the available file
  context.
- `target: tools` means Compose builds only up to the `tools` stage for that
  service.
- stage names are not the same thing as user-visible image tags in
  `docker images`.

If you understand those points, you already understand the most important ideas
behind this project’s Docker setup.
