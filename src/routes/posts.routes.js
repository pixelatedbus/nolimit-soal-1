const express = require("express");
const router = express.Router();
const postsController = require("../controllers/posts.controller");
const { authenticateToken } = require("../middlewares/auth.middleware");

router.get("/", postsController.getAllPosts);
router.get("/:id", postsController.getPostById);
router.post("/", authenticateToken, postsController.createPost);
router.put("/:id", authenticateToken, postsController.updatePost);
router.delete("/:id", authenticateToken, postsController.deletePost);

module.exports = router;