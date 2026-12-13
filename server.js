// Tiny static server using only Node built-ins: node server.js
const http = require("http"),
  fs = require("fs"),
  path = require("path");
// Browsers refuse ES modules without the right content type
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
};
http
  .createServer((req, res) => {
    // Allow only the files sitting next to this script
    const name = path.basename(req.url.split("?")[0]) || "index.html";
    fs.readFile(path.join(__dirname, name), (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end("Not found");
      }
      res.writeHead(200, {
        "Content-Type": types[path.extname(name)] || "text/plain",
      });
      res.end(data);
    });
  })
  .listen(3000, () => console.log("http://localhost:3000"));
