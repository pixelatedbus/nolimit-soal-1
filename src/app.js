const express = require("express");
const app = express();

app.use(express.json());

const authRoutes = require("./routes/auth.routes");
const postsRoutes = require("./routes/posts.routes");

app.use("/auth", authRoutes);
app.use("/posts", postsRoutes);

app.use(function (req, res) {
  res.status(404).json({ error: "Route not found" });
});

app.use(function (err, req, res, next) {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

module.exports = app;