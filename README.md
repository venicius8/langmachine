# LangMachine

LangMachine is an offline-first language learning API. It stores learners,
practice sessions, and chat messages in PostgreSQL, then uses a local Ollama
model to act as a language tutor.

## Requirements

- Node.js (the project uses TypeScript and native `fetch`)
- PostgreSQL
- [Ollama](https://ollama.com/) with the `llama3.2:3b` model

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a PostgreSQL database and configure the connection in `.env`:

   ```dotenv
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/langmachine?schema=public"
   ```

3. Start Ollama and download the default model:

   ```bash
   ollama serve
   ollama pull llama3.2:3b
   ```

4. Apply the Prisma migrations:

   ```bash
   npm run migrate
   ```

## Running

Start the API on `http://127.0.0.1:3000`:

```bash
npm start
```

The server can be stopped with `SIGINT` or `SIGTERM`; it closes Fastify and
disconnects Prisma gracefully.

## API

All successful resource responses are wrapped in a `data` property.

| Method   | Endpoint                        | Description                                |
| -------- | ------------------------------- | ------------------------------------------ |
| `GET`    | `/`                             | Service information                        |
| `GET`    | `/health`                       | Health check                               |
| `GET`    | `/users`                        | List users                                 |
| `GET`    | `/users/:id`                    | Get a user and their sessions              |
| `POST`   | `/users`                        | Create a user                              |
| `GET`    | `/sessions?userId=:id`          | List sessions, optionally filtered by user |
| `GET`    | `/sessions/:id`                 | Get a session and its messages             |
| `POST`   | `/users/:userId/sessions`       | Start a language-learning session          |
| `DELETE` | `/sessions/:id`                 | Delete a session                           |
| `GET`    | `/sessions/:sessionId/messages` | List chat messages                         |
| `POST`   | `/sessions/:sessionId/messages` | Send a message to the local tutor          |

Example:

```bash
user_id=$(curl -s -X POST http://127.0.0.1:3000/users \
  -H 'content-type: application/json' \
  -d '{"name":"Ana","nativeLang":"pt"}' | jq -r '.data.id')

session_id=$(curl -s -X POST "http://127.0.0.1:3000/users/$user_id/sessions" \
  -H 'content-type: application/json' \
  -d '{"targetLang":"en"}' | jq -r '.data.id')

curl -s -X POST "http://127.0.0.1:3000/sessions/$session_id/messages" \
  -H 'content-type: application/json' \
  -d '{"text":"Hello!"}'
```

`localModel` may be supplied when creating a session, but the current Ollama
adapter uses `llama3.2:3b` for generation.

## Development

Run the integration tests:

```bash
npm test
```

Tests use the configured PostgreSQL database and replace the local AI call with
a deterministic mock. The test database is cleared before each test, so use a
dedicated database when running them.
