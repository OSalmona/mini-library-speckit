# Mini Library — Engineering

Engineering documentation: how the system is built and how the code is organised.

- **What** we build: [`../prds/`](../prds/README.md)
- **Which technical decisions** we made: [`../tdrs/`](../tdrs/README.md)
- **How it fits together:** this folder

| Document | Contents |
|----------|----------|
| [Architecture](architecture.md) | Three-tier layered architecture: App Router → Server Actions → Services → Repositories (Prisma), with Zod validation |
| [Database](database.md) | ERD, tables per domain, constraints and indexes, and the ACID transaction design for every business operation |
