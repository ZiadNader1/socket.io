const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

app.use(express.static("public"));

let users = {}; 
// شكل الداتا: socket.id → { username, room }

io.on("connection", (socket) => {
  
  // -------------------------
  // 1) استقبال اسم المستخدم
  // -------------------------
  socket.on("setUsername", ({ username, room }) => {
    users[socket.id] = { username, room };
    socket.join(room);

    // broadcast to room only
    socket.to(room).emit("notify", `${username} joined the room`);
  });

  // -------------------------
  // 2) استقبال رسالة شات
  // -------------------------
  socket.on("chatMessage", (msg) => {
    const user = users[socket.id];
    if (!user) return;

    io.to(user.room).emit("chatMessage", {
      username: user.username,
      text: msg,
      time: new Date().toLocaleTimeString()
    });
  });

  // -------------------------
  // 3) Private message
  // -------------------------
  socket.on("privateMessage", ({ toId, message }) => {
    const fromUser = users[socket.id];
    io.to(toId).emit("privateMessage", {
      from: fromUser.username,
      message,
      time: new Date().toLocaleTimeString()
    });
  });

  // -------------------------
  // 4) Typing indicator
  // -------------------------
  socket.on("typing", () => {
    const user = users[socket.id];
    socket.to(user.room).emit("typing", user.username);
  });

  // -------------------------
  // 5) Disconnect
  // -------------------------
  socket.on("disconnect", () => {
    const user = users[socket.id];
    if (!user) return;
    io.to(user.room).emit("notify", `${user.username} left the room`);
    delete users[socket.id];
  });

});

http.listen(3000, () => console.log("Server running on http://localhost:3000"));
