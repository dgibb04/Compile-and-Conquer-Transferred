# Peer Collaboration Prototype

A real-time file transfer and collaboration application prototype built with WebRTC, Socket.IO, and modern web technologies. This application allows multiple users to connect to the same room and collaborate on documents in real-time, similar to Google Docs. To test, you can open multiple tabs to simulate different peers.

## Features

- **Real-time Document Collaboration**: Multiple users can edit the same document simultaneously
- **Live Cursor Tracking**: See where other users are typing in real-time
- **File Transfer**: Send files to other users in the room
- **Chat System**: Communicate with other users in the room
- **Room-based Collaboration**: Join specific rooms to collaborate with specific groups

## To run:

1. **Clone or download the project files**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```
   
   Or for development with auto-restart:
   ```bash
   npm run dev
   ```

4. **Open your browser** and navigate to:
   ```
   http://localhost:3000
   ```

## Usage

### Getting Started

1. **Enter your username** and a **room ID** to join a collaboration session
2. **Share the room ID** with other users you want to collaborate with
3. **Start typing** in the document editor to collaborate in real-time

### Prototype Features

#### Document Collaboration
- Type in the main text area to edit the shared document
- See other users' cursors in real-time as they type
- Changes are synchronized instantly across all connected users

#### File Transfer
- Click "Choose File" to select files to send
- Click "Send File" to send files to all users in the room
- Accept or reject incoming file transfers

#### Chat
- Use the chat panel to communicate with other users
- Messages appear in real-time for all room participants

#### Room Management
- Each room is isolated - users in different rooms can't see each other
- Room state persists while at least one user is connected
- Users can leave and rejoin rooms at any time

## Architecture

### Server
- Built with Socket.IO for reliable real-time communication
- Handles room management, user connections, and WebRTC signaling
- Manages document state and cursor positions

