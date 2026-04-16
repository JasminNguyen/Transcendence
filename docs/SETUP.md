# Setup Guide

## Design Principles

### Development Environment

### Production Environment

## Prerequisites

## Environment Variables

## Development Setup

### First-Time Setup

### Daily Workflow

### Available Commands

```bash
make dev                            # Setup + start app (localhost:3000) + Prisma Studio (localhost:5555)
make dev SKIP_SEED=1                # Same, but skip the seed step (useful when data already exists)
make reset                          # Wipe dev DB data + reseed (no volume/container changes)
make test                           # Wipe/reseed DB + run full test suite; stops DB after unless it was already running
make migrate MIGRATION_NAME=<name>  # Create a named migration
make lint                           # Auto-fix formatting + TypeScript strict check
make clean                          # Stop dev containers, keep volumes (data safe)
make clean-volumes                  # Stop all containers + remove volumes
make fclean                         # Nuclear: containers + volumes + images + node_modules
```

### Prisma Studio

## Production Setup

### Running the Full Stack

### Available Commands

```bash
make prod          # Generate TLS certs + build + start full prod stack (https://localhost:8443)
make prod-seed     # Seed the production database (explicit step, re-runnable)
make prod-studio   # Start Prisma Studio as Docker container (localhost:5555)
make prod-down     # Stop all production containers
```

> For a global Docker cleanup (unused images, volumes, and build cache across all projects), run
> `docker system prune -a --volumes -f` manually — this is intentionally not a Make target.

## Port Configuration

## VirtualBox / VM Access

## Troubleshooting
