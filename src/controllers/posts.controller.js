const prisma = require("../config/prisma");

async function getAllPosts(req, res) {
  const posts = await prisma.post.findMany({
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return res.status(200).json({ posts });
}

async function getPostById(req, res) {
  const { id } = req.params;

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  return res.status(200).json({ post });
}

async function createPost(req, res) {
  const { content } = req.body;
  const authorId = req.user.userId;

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  const post = await prisma.post.create({
    data: {
      content,
      authorId,
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return res.status(201).json({ message: "Post created successfully", post });
}

async function updatePost(req, res) {
  const { id } = req.params;
  const { content } = req.body;
  const userId = req.user.userId;

  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  const existingPost = await prisma.post.findUnique({ where: { id } });

  if (!existingPost) {
    return res.status(404).json({ error: "Post not found" });
  }

  if (existingPost.authorId !== userId) {
    return res.status(403).json({ error: "You are not authorized to update this post" });
  }

  const updatedPost = await prisma.post.update({
    where: { id },
    data: { content },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return res.status(200).json({ message: "Post updated successfully", post: updatedPost });
}

async function deletePost(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  const existingPost = await prisma.post.findUnique({ where: { id } });

  if (!existingPost) {
    return res.status(404).json({ error: "Post not found" });
  }

  if (existingPost.authorId !== userId) {
    return res.status(403).json({ error: "You are not authorized to delete this post" });
  }

  await prisma.post.delete({ where: { id } });

  return res.status(200).json({ message: "Post deleted successfully" });
}

module.exports = { getAllPosts, getPostById, createPost, updatePost, deletePost };