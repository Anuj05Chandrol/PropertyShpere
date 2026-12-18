# System architecture

The public portal and authenticated workspace share the same Next.js application. Next.js calls the versioned Express API. Express is responsible for authoritative business mutations in PostgreSQL. FastAPI accepts scoped calculation inputs through the private network. Redis holds transient location caches and BullMQ delivery jobs. The notification worker reads the transactional PostgreSQL outbox, dispatches delivery through BullMQ and persists each notification with a unique event key.

See [the system diagram](../diagrams/system-architecture.mmd) and [the deployment topology](../diagrams/deployment-architecture.mmd).
