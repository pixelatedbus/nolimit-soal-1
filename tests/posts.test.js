require("dotenv").config({ path: ".env.test" });

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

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

const MOCK_USER_ID = "user-uuid-1";
const MOCK_POST_ID = "post-uuid-1";
const ANOTHER_USER_ID = "user-uuid-2";

function generateToken(userId) {
  return jwt.sign(
    { userId: userId, email: "john@example.com" },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

const VALID_TOKEN = generateToken(MOCK_USER_ID);

const mockPost = {
  id: MOCK_POST_ID,
  content: "This is a test post",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  authorId: MOCK_USER_ID,
  author: {
    id: MOCK_USER_ID,
    name: "John Doe",
    email: "john@example.com",
  },
};

describe("GET /posts", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should return all posts with status 200", async function () {
    prisma.post.findMany.mockResolvedValue([mockPost]);

    const response = await request(app).get("/posts");

    expect(response.status).toBe(200);
    expect(response.body.posts).toBeDefined();
    expect(Array.isArray(response.body.posts)).toBe(true);
    expect(response.body.posts.length).toBe(1);
    expect(response.body.posts[0].id).toBe(MOCK_POST_ID);
  });

  it("should return an empty array when no posts exist", async function () {
    prisma.post.findMany.mockResolvedValue([]);

    const response = await request(app).get("/posts");

    expect(response.status).toBe(200);
    expect(response.body.posts).toEqual([]);
  });
});

describe("GET /posts/:id", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should return a single post with status 200", async function () {
    prisma.post.findUnique.mockResolvedValue(mockPost);

    const response = await request(app).get("/posts/" + MOCK_POST_ID);

    expect(response.status).toBe(200);
    expect(response.body.post).toBeDefined();
    expect(response.body.post.id).toBe(MOCK_POST_ID);
    expect(response.body.post.content).toBe("This is a test post");
  });

  it("should return 404 when post does not exist", async function () {
    prisma.post.findUnique.mockResolvedValue(null);

    const response = await request(app).get("/posts/non-existent-id");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Post not found");
  });
});

describe("POST /posts", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should create a post and return 201 for authenticated user", async function () {
    prisma.post.create.mockResolvedValue(mockPost);

    const response = await request(app)
      .post("/posts")
      .set("Authorization", "Bearer " + VALID_TOKEN)
      .send({ content: "This is a test post" });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Post created successfully");
    expect(response.body.post.content).toBe("This is a test post");
  });

  it("should return 401 when no token is provided", async function () {
    const response = await request(app)
      .post("/posts")
      .send({ content: "This is a test post" });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Access token is required");
  });

  it("should return 403 when an invalid token is provided", async function () {
    const response = await request(app)
      .post("/posts")
      .set("Authorization", "Bearer invalid.token.here")
      .send({ content: "This is a test post" });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("Invalid or expired token");
  });

  it("should return 400 when content is missing", async function () {
    const response = await request(app)
      .post("/posts")
      .set("Authorization", "Bearer " + VALID_TOKEN)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Content is required");
  });
});

describe("PUT /posts/:id", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should update a post and return 200 for the post owner", async function () {
    const updatedPost = { ...mockPost, content: "Updated content" };
    prisma.post.findUnique.mockResolvedValue(mockPost);
    prisma.post.update.mockResolvedValue(updatedPost);

    const response = await request(app)
      .put("/posts/" + MOCK_POST_ID)
      .set("Authorization", "Bearer " + VALID_TOKEN)
      .send({ content: "Updated content" });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Post updated successfully");
    expect(response.body.post.content).toBe("Updated content");
  });

  it("should return 403 when a non-owner tries to update", async function () {
    const otherUserToken = generateToken(ANOTHER_USER_ID);
    prisma.post.findUnique.mockResolvedValue(mockPost);

    const response = await request(app)
      .put("/posts/" + MOCK_POST_ID)
      .set("Authorization", "Bearer " + otherUserToken)
      .send({ content: "Updated content" });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("You are not authorized to update this post");
  });

  it("should return 404 when the post does not exist", async function () {
    prisma.post.findUnique.mockResolvedValue(null);

    const response = await request(app)
      .put("/posts/non-existent-id")
      .set("Authorization", "Bearer " + VALID_TOKEN)
      .send({ content: "Updated content" });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Post not found");
  });

  it("should return 401 when no token is provided", async function () {
    const response = await request(app)
      .put("/posts/" + MOCK_POST_ID)
      .send({ content: "Updated content" });

    expect(response.status).toBe(401);
  });
});

describe("DELETE /posts/:id", function () {
  beforeEach(function () {
    jest.clearAllMocks();
  });

  it("should delete a post and return 200 for the post owner", async function () {
    prisma.post.findUnique.mockResolvedValue(mockPost);
    prisma.post.delete.mockResolvedValue(mockPost);

    const response = await request(app)
      .delete("/posts/" + MOCK_POST_ID)
      .set("Authorization", "Bearer " + VALID_TOKEN);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Post deleted successfully");
  });

  it("should return 403 when a non-owner tries to delete", async function () {
    const otherUserToken = generateToken(ANOTHER_USER_ID);
    prisma.post.findUnique.mockResolvedValue(mockPost);

    const response = await request(app)
      .delete("/posts/" + MOCK_POST_ID)
      .set("Authorization", "Bearer " + otherUserToken);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("You are not authorized to delete this post");
  });

  it("should return 404 when the post does not exist", async function () {
    prisma.post.findUnique.mockResolvedValue(null);

    const response = await request(app)
      .delete("/posts/non-existent-id")
      .set("Authorization", "Bearer " + VALID_TOKEN);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Post not found");
  });

  it("should return 401 when no token is provided", async function () {
    const response = await request(app).delete("/posts/" + MOCK_POST_ID);

    expect(response.status).toBe(401);
  });
});