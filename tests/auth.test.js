require("dotenv").config({ path: ".env.test" });

const request = require("supertest");
const app = require("../src/app");
const bcrypt = require("bcryptjs");

jest.mock("../src/config/prisma", function () {
  return {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    post: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
});

const prisma = require("../src/config/prisma");

describe("POST /auth/register", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should register a new user and return 201", async function () {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: "user-uuid-1",
      name: "John Doe",
      email: "john@example.com",
      password: "hashed_password",
    });

    const response = await request(app).post("/auth/register").send({
      name: "John Doe",
      email: "john@example.com",
      password: "password123",
    });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("User registered successfully");
    expect(response.body.user.email).toBe("john@example.com");
    expect(response.body.user.password).toBeUndefined();
  });

  it("should return 400 when required fields are missing", async function () {
    const response = await request(app).post("/auth/register").send({
      email: "john@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Name, email, and password are required");
  });

  it("should return 409 when email is already taken", async function () {
    prisma.user.findUnique.mockResolvedValue({
      id: "user-uuid-1",
      email: "john@example.com",
    });

    const response = await request(app).post("/auth/register").send({
      name: "John Doe",
      email: "john@example.com",
      password: "password123",
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Email is already in use");
  });
});

describe("POST /auth/login", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should login successfully and return a JWT", async function () {
    const hashedPassword = await bcrypt.hash("password123", 10);

    prisma.user.findUnique.mockResolvedValue({
      id: "user-uuid-1",
      name: "John Doe",
      email: "john@example.com",
      password: hashedPassword,
    });

    const response = await request(app).post("/auth/login").send({
      email: "john@example.com",
      password: "password123",
    });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Login successful");
    expect(response.body.token).toBeDefined();
    expect(typeof response.body.token).toBe("string");
    expect(response.body.user.email).toBe("john@example.com");
  });

  it("should return 400 when email or password is missing", async function () {
    const response = await request(app).post("/auth/login").send({
      email: "john@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Email and password are required");
  });

  it("should return 401 when user is not found", async function () {
    prisma.user.findUnique.mockResolvedValue(null);

    const response = await request(app).post("/auth/login").send({
      email: "nobody@example.com",
      password: "password123",
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Invalid email or password");
  });

  it("should return 401 when password is incorrect", async function () {
    const hashedPassword = await bcrypt.hash("correctpassword", 10);

    prisma.user.findUnique.mockResolvedValue({
      id: "user-uuid-1",
      email: "john@example.com",
      password: hashedPassword,
    });

    const response = await request(app).post("/auth/login").send({
      email: "john@example.com",
      password: "wrongpassword",
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Invalid email or password");
  });
});