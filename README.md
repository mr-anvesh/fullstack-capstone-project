## System architecture

This vacation rental platform lets guests search for and book stays and lets hosts manage listings. A Next.js frontend calls an Express API through Nginx. The backend splits account, listing, and reservation operations across services and delivers email asynchronously through RabbitMQ.

```mermaid
flowchart TB
    User["Guest or host"] --> Web["Next.js web app"]
    Web -->|API requests| Nginx["Nginx reverse proxy"]

    subgraph Compose["Docker Compose backend"]
        Gateway["Express API gateway"]
        Auth["Auth service"]
        Booking["Booking service"]
        Catalog["Catalog service"]
        Redis["Redis"]
        Rabbit["RabbitMQ"]
        Notify["Notification worker"]

        Gateway -->|/auth| Auth
        Gateway -->|/bookings| Booking
        Gateway -->|/listings| Catalog

        Booking -->|Booking lock| Redis
        Catalog -->|Listing cache| Redis

        Auth -. Signup .-> Rabbit
        Booking -. Booking created or cancelled .-> Rabbit
        Rabbit -. Queued events .-> Notify
        Notify -->|Look up booking recipients| Auth
    end

    Nginx -->|127.0.0.1:4000| Gateway
    Auth -->|Users| Postgres[("PostgreSQL via Prisma")]
    Booking -->|Bookings| Postgres
    Catalog -->|Listings and images| Postgres
    Notify -->|Nodemailer| SMTP["SMTP provider"]
```

### Components

| Component | Responsibility |
| --- | --- |
| Next.js frontend | Provides the guest and host interfaces. The browser sends API requests and supplies the JWT for signed-in requests. |
| Nginx and Express API gateway | Nginx handles CORS and forwards traffic to the gateway. The gateway rate-limits requests, verifies supplied JWTs, and forwards the verified user ID to downstream services. |
| Auth service | Registers users, verifies passwords, issues login JWTs, and provides an internal endpoint for recipient email lookups. |
| Catalog service | Manages listings and their image URLs. It caches listing queries by location, host, or listing ID in Redis. |
| Booking service | Creates, retrieves, and cancels reservations. During creation, a short-lived Redis lock protects the PostgreSQL availability check and insert. |
| Notification worker | Consumes RabbitMQ events and sends welcome, booking confirmation, and cancellation emails through Nodemailer and an SMTP provider. |

### Request and event flows

1. **Browse listings.** The frontend calls `/listings` through Nginx and the gateway. The Catalog service returns a cached result when available and queries PostgreSQL on a cache miss.
2. **Book a stay.** The gateway verifies the guest's JWT and forwards the request to the Booking service. The service acquires the Redis lock, checks for an overlapping active reservation, and stores the booking if the dates are available.
3. **Send email.** Auth submits signup events to RabbitMQ, and Booking submits creation and cancellation events. The worker looks up guest and host email addresses through the internal Auth API for booking events. It acknowledges the message after processing succeeds and sends failed messages to a dead-letter queue.

### Data and deployment

- PostgreSQL stores users, listings, listing image URLs, and bookings. Each service configures its database connection through Prisma. The frontend keeps features such as wishlists, reviews, and chat in browser local storage.
- Docker Compose runs the gateway, application services, Redis, and RabbitMQ. Host-level Nginx reaches the gateway at `127.0.0.1:4000`. The frontend, PostgreSQL, and SMTP provider are configured separately from the backend stack. [Compose configuration](docker-compose.yml) · [Production Nginx configuration](backend/nginx/nginx-prod.conf)
- GitHub Actions builds the frontend and backend on pull requests to `main`. Pushes to `main` publish backend images to Docker Hub. The production Compose override references those images for deployment. [CI workflow](.github/workflows/ci.yml) · [Image publishing workflow](.github/workflows/cd.yml) · [Production Compose override](docker-compose.prod.yml)

## Project checklist

- [x] add nginx (LB, Reverse Proxy)
- [x] add (API Gateway)
- [x] add postgresql with prisma orm
- [x] add auth
- [x] Database Schema Design
- [x] add redis for search caching based on location, user
- [x] add rabbitmq
- [x] add nodemailer
- [x] add DOCKER
- [x] add CI
- [x] add CD
