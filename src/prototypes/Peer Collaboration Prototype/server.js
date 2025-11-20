const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Store active rooms and users
const rooms = new Map();
const users = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join a room
  socket.on('join-room', (roomId, username) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.username = username;
    
    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        users: new Map(),
        document: '',
        cursors: new Map()
      });
    }
    
    const room = rooms.get(roomId);
    room.users.set(socket.id, { username, cursor: null });
    users.set(socket.id, { roomId, username });
    
    // Notify others in the room
    socket.to(roomId).emit('user-joined', { userId: socket.id, username });
    
    // Send current room state to the new user
    socket.emit('room-state', {
      users: Array.from(room.users.entries()).map(([userId, userData]) => ({
        userId: userId,
        username: userData.username
      })),
      document: room.document,
      cursors: Array.from(room.cursors.entries())
    });
    
    console.log(`${username} joined room ${roomId}`);
  });

  // Handle WebRTC signaling
  socket.on('offer', (data) => {
    socket.to(data.target).emit('offer', {
      offer: data.offer,
      sender: socket.id
    });
  });

  socket.on('answer', (data) => {
    socket.to(data.target).emit('answer', {
      answer: data.answer,
      sender: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.target).emit('ice-candidate', {
      candidate: data.candidate,
      sender: socket.id
    });
  });

  // Handle document changes
  socket.on('document-change', (data) => {
    if (socket.roomId && rooms.has(socket.roomId)) {
      const room = rooms.get(socket.roomId);
      room.document = data.content;
      socket.to(socket.roomId).emit('document-change', {
        content: data.content,
        sender: socket.id
      });
    }
  });

  // Handle cursor position updates
  socket.on('cursor-update', (data) => {
    if (socket.roomId && rooms.has(socket.roomId)) {
      const room = rooms.get(socket.roomId);
      room.cursors.set(socket.id, {
        position: data.position,
        username: socket.username
      });
      socket.to(socket.roomId).emit('cursor-update', {
        userId: socket.id,
        position: data.position,
        username: socket.username
      });
    }
  });

  // Handle file transfer requests
  socket.on('file-transfer-request', (data) => {
    // Broadcast file to all other users in the room
    socket.to(socket.roomId).emit('file-transfer-request', {
      fileName: data.fileName,
      fileSize: data.fileSize,
      fileType: data.fileType,
      fileData: data.fileData,
      sender: socket.id,
      senderName: socket.username
    });
  });

  socket.on('file-transfer-response', (data) => {
    socket.to(data.target).emit('file-transfer-response', {
      accepted: data.accepted,
      sender: socket.id
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.roomId && rooms.has(socket.roomId)) {
      const room = rooms.get(socket.roomId);
      room.users.delete(socket.id);
      room.cursors.delete(socket.id);
      
      // Notify others in the room
      socket.to(socket.roomId).emit('user-left', socket.id);
      
      // Clean up empty rooms
      if (room.users.size === 0) {
        rooms.delete(socket.roomId);
      }
    }
    
    users.delete(socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
