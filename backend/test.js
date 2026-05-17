const express = require("express");
const app = express();

app.get("/", (req, res) => res.send("WORKING"));

app.get("/clear-fees", (req, res) => {
  res.send("CLEAR WORKING");
});

app.listen(5000, () => console.log("RUNNING"));