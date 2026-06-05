# JAWABAN SOAL 1

A scalable REST API for a blog system built with Node.js (Express), Prisma ORM, and MySQL.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express
- **ORM**: Prisma
- **Database**: MySQL
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Testing**: Jest + Supertest

---

## Project Structure

```
blog-api/
├── prisma/
│   └── schema.prisma         # Database schema
├── src/
│   ├── config/
│   │   └── prisma.js         # Prisma client singleton
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── posts.controller.js
│   ├── middlewares/
│   │   └── auth.middleware.js  # JWT authentication
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── posts.routes.js
│   ├── app.js                # Express app setup
│   └── server.js             # Server entry point
├── tests/
│   ├── setup.js
│   ├── auth.test.js
│   └── posts.test.js
├── .env.example
├── .env.test
├── .gitignore
└── package.json
```

---

## Step 1 — Initialize the Project

```bash
# Clone or create the project directory
mkdir blog-api && cd blog-api

# Install all dependencies
npm install
```

Or from scratch:

```bash
npm init -y
npm install express @prisma/client bcryptjs dotenv jsonwebtoken
npm install --save-dev prisma jest supertest nodemon
```

---

## Step 2 — Set up Database and Environment Variables

When running locally to test the system, run the below command to spin up a MySQL container:
```
docker run --name blog-mysql -e MYSQL_ROOT_PASSWORD=root -p 3306:3306 -d mysql:8
```

Then, run the below to create blog_dev and blog_test:
```
docker exec -i blog-mysql mysql -uroot -proot -e "CREATE DATABASE blog_dev; CREATE DATABASE blog_test;"
```

Use the following commands to start/stop the container:
```
docker stop blog-mysql
docker start blog-mysql
```

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Open `.env` and set each variable:

```env
DATABASE_URL="mysql://YOUR_USER:YOUR_PASSWORD@localhost:3306/blog_dev"
JWT_SECRET="replace_this_with_a_long_random_secret_string"
JWT_EXPIRES_IN="7d"
PORT=3000
```

| Variable        | Description                                                 |
|-----------------|-------------------------------------------------------------|
| `DATABASE_URL`  | Full MySQL connection string for Prisma                     |
| `JWT_SECRET`    | Secret key used to sign and verify JWTs. Keep this private. |
| `JWT_EXPIRES_IN`| JWT expiry duration (e.g., `7d`, `24h`, `1h`)              |
| `PORT`          | Port the server listens on                                  |

> **Note**: Also update `.env.test` with a separate test database URL to avoid touching production data during tests.

---

## Step 3 — Run Database Migrations

Generate the Prisma client and apply the schema to your MySQL database:

```bash
# Generate the Prisma client from your schema
npx prisma generate

# Create and apply the migration (creates tables in your database)
npx prisma migrate dev --name init
```

To inspect your database visually:

```bash
npx prisma studio
```

---

## Step 4 — Start the Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3000` (or whatever `PORT` you set).

For production:

```bash
npm start
```

---

## Step 5 — Run the Tests

Tests use mocked Prisma calls, so **no database connection is needed** to run them.

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:coverage
```

---

## API Endpoints Reference

### Auth

| Method | Endpoint         | Auth Required | Description            |
|--------|------------------|---------------|------------------------|
| POST   | /auth/register   | No            | Register a new user    |
| POST   | /auth/login      | No            | Login and receive JWT  |

#### POST /auth/register

**Body:**
```json
{
  "name": "hakim",
  "email": "hakim@example.com",
  "password": "password123"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully",
  "user": { "id": "...", "name": "hakim", "email": "hakim@example.com" }
}
```

#### POST /auth/login

**Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "token": "<JWT>",
  "user": { "id": "...", "name": "hakim", "email": "hakim@example.com" }
}
```

---

### Posts

| Method | Endpoint      | Auth Required | Description                         |
|--------|---------------|---------------|-------------------------------------|
| GET    | /posts        | No            | Get all posts                       |
| GET    | /posts/:id    | No            | Get a single post                   |
| POST   | /posts        | Yes           | Create a post (JWT sets authorId)   |
| PUT    | /posts/:id    | Yes (owner)   | Update a post                       |
| DELETE | /posts/:id    | Yes (owner)   | Delete a post                       |

For protected routes, include the JWT in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

#### POST /posts — Create a Post

**Body:**
```json
{
  "content": "This is my first blog post."
}
```

**Response (201):**
```json
{
  "message": "Post created successfully",
  "post": { "id": "...", "content": "...", "createdAt": "...", "author": { ... } }
}
```

#### PUT /posts/:id — Update a Post

**Body:**
```json
{
  "content": "Updated post content."
}
```

#### DELETE /posts/:id — Delete a Post

No body required. Returns `{ "message": "Post deleted successfully" }`.

---

## Error Responses

All errors follow this shape:

```json
{
  "error": "Human-readable error message"
}
```

| Status | Meaning                                  |
|--------|------------------------------------------|
| 400    | Validation error / missing fields        |
| 401    | Missing or no token provided             |
| 403    | Invalid token or not the resource owner  |
| 404    | Resource not found                       |
| 409    | Conflict (e.g., email already in use)    |
| 500    | Internal server error                    |