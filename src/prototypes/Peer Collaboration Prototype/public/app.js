class WebRTCollaborationApp {
    constructor() {
        this.socket = null;
        this.peers = new Map();
        this.dataChannels = new Map();
        this.username = '';
        this.roomId = '';
        this.currentDocument = '';
        this.isConnected = false;
        this.receivingFiles = new Map(); // Track files being received
        
        this.initializeElements();
        this.setupEventListeners();
        this.connectToSignalingServer();
        this.startConnectionMonitoring();
    }

    initializeElements() {
        // Modal and form elements
        this.loginModal = document.getElementById('login-modal');
        this.loginForm = document.getElementById('login-form');
        this.usernameInput = document.getElementById('username');
        this.roomIdInput = document.getElementById('room-id');
        
        // App elements
        this.app = document.getElementById('app');
        this.connectionStatus = document.getElementById('connection-status');
        this.statusIndicator = document.getElementById('status-indicator');
        this.currentRoom = document.getElementById('current-room');
        this.currentUser = document.getElementById('current-user');
        this.usersList = document.getElementById('users-list');
        
        // Editor elements
        this.documentEditor = document.getElementById('document-editor');
        this.cursorsOverlay = document.getElementById('cursors-overlay');
        this.clearDocBtn = document.getElementById('clear-doc');
        this.downloadDocBtn = document.getElementById('download-doc');
        
        // File transfer elements
        this.fileInput = document.getElementById('file-input');
        this.sendFileBtn = document.getElementById('send-file-btn');
        this.fileTransferStatus = document.getElementById('file-transfer-status');
        this.fileTransferModal = document.getElementById('file-transfer-modal');
        this.fileTransferInfo = document.getElementById('file-transfer-info');
        this.acceptFileBtn = document.getElementById('accept-file');
        this.rejectFileBtn = document.getElementById('reject-file');
        
        // Chat elements
        this.chatMessages = document.getElementById('chat-messages');
        this.chatInput = document.getElementById('chat-input');
        this.sendChatBtn = document.getElementById('send-chat');
    }

    setupEventListeners() {
        // Login form
        this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        
        // Document editor
        this.documentEditor.addEventListener('input', (e) => this.handleDocumentChange(e));
        this.documentEditor.addEventListener('keyup', (e) => this.handleCursorUpdate(e));
        this.documentEditor.addEventListener('click', (e) => this.handleCursorUpdate(e));
        this.clearDocBtn.addEventListener('click', () => this.clearDocument());
        this.downloadDocBtn.addEventListener('click', () => this.downloadDocument());
        
        // File transfer
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        this.sendFileBtn.addEventListener('click', () => this.sendSelectedFiles());
        this.acceptFileBtn.addEventListener('click', () => this.acceptFileTransfer());
        this.rejectFileBtn.addEventListener('click', () => this.rejectFileTransfer());
        
        // Chat
        this.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendChatMessage();
        });
        this.sendChatBtn.addEventListener('click', () => this.sendChatMessage());
    }

    connectToSignalingServer() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            this.updateConnectionStatus(true);
            console.log('Connected to signaling server');
            this.showChatMessage('Server reconnected', 'system');
            
            // Rejoin room if we were in one
            if (this.roomId && this.username) {
                this.socket.emit('join-room', this.roomId, this.username);
            }
        });
        
        this.socket.on('disconnect', () => {
            this.updateConnectionStatus(false);
            console.log('Disconnected from signaling server - continuing with P2P connections');
            this.showChatMessage('Server disconnected - continuing with peer-to-peer connections', 'system');
        });
        
        this.socket.on('room-state', (data) => this.handleRoomState(data));
        this.socket.on('user-joined', (data) => this.handleUserJoined(data));
        this.socket.on('user-left', (userId) => this.handleUserLeft(userId));
        this.socket.on('document-change', (data) => this.handleRemoteDocumentChange(data));
        this.socket.on('cursor-update', (data) => this.handleRemoteCursorUpdate(data));
        this.socket.on('file-transfer-request', (data) => this.handleFileTransferRequest(data));
        this.socket.on('file-transfer-response', (data) => this.handleFileTransferResponse(data));
        
        // WebRTC signaling
        this.socket.on('offer', (data) => this.handleOffer(data));
        this.socket.on('answer', (data) => this.handleAnswer(data));
        this.socket.on('ice-candidate', (data) => this.handleIceCandidate(data));
    }

    async handleLogin(e) {
        e.preventDefault();
        
        this.username = this.usernameInput.value.trim();
        this.roomId = this.roomIdInput.value.trim();
        
        if (!this.username || !this.roomId) {
            alert('Please enter both username and room ID');
            return;
        }
        
        this.socket.emit('join-room', this.roomId, this.username);
        this.loginModal.style.display = 'none';
        this.app.style.display = 'flex';
        
        this.currentRoom.textContent = this.roomId;
        this.currentUser.textContent = this.username;
    }

    updateConnectionStatus(connected) {
        this.isConnected = connected;
        const p2pConnections = Array.from(this.dataChannels.values()).filter(
            channel => channel.readyState === 'open'
        ).length;
        
        if (connected) {
            this.connectionStatus.textContent = `Server Connected (${p2pConnections} P2P)`;
            this.statusIndicator.className = 'status-indicator connected';
        } else if (p2pConnections > 0) {
            this.connectionStatus.textContent = `P2P Only (${p2pConnections} peers)`;
            this.statusIndicator.className = 'status-indicator connected';
        } else {
            this.connectionStatus.textContent = 'Disconnected';
            this.statusIndicator.className = 'status-indicator';
        }
    }

    handleRoomState(data) {
        // Update users list
        this.updateUsersList(data.users);
        
        // Update document
        if (data.document !== this.currentDocument) {
            this.currentDocument = data.document;
            this.documentEditor.value = data.document;
        }
        
        // Update cursors
        data.cursors.forEach(([userId, cursorData]) => {
            this.updateRemoteCursor(userId, cursorData);
        });
        
        // Establish peer connections with existing users
        data.users.forEach(user => {
            if (user.userId && user.userId !== this.socket.id) {
                this.initiatePeerConnection(user.userId);
            }
        });
    }

    handleUserJoined(data) {
        this.addUserToList(data);
        this.showChatMessage(`${data.username} joined the room`, 'system');
        
        // Establish peer connection with the new user
        this.initiatePeerConnection(data.userId);
    }

    handleUserLeft(userId) {
        this.removeUserFromList(userId);
        this.removeRemoteCursor(userId);
        this.showChatMessage('A user left the room', 'system');
    }

    updateUsersList(users) {
        this.usersList.innerHTML = '';
        users.forEach(user => {
            this.addUserToList(user);
        });
    }

    addUserToList(user) {
        const li = document.createElement('li');
        li.textContent = user.username;
        li.id = `user-${user.userId}`;
        this.usersList.appendChild(li);
    }

    removeUserFromList(userId) {
        const userElement = document.getElementById(`user-${userId}`);
        if (userElement) {
            userElement.remove();
        }
    }

    handleDocumentChange(e) {
        const content = e.target.value;
        if (content !== this.currentDocument) {
            this.currentDocument = content;
            
            // Send via P2P data channels if available, otherwise fallback to server
            const activeConnections = Array.from(this.dataChannels.values()).filter(
                channel => channel.readyState === 'open'
            );
            
            if (activeConnections.length > 0) {
                this.broadcastToPeers({
                    type: 'document-change',
                    content: content,
                    sender: this.socket.id
                });
            } else if (this.socket && this.socket.connected) {
                this.socket.emit('document-change', { content });
            }
        }
    }

    handleRemoteDocumentChange(data) {
        if (data.sender !== this.socket.id && data.content !== this.currentDocument) {
            this.currentDocument = data.content;
            this.documentEditor.value = data.content;
        }
    }

    handleCursorUpdate(e) {
        const position = this.getCursorPosition();
        
        // Send via P2P data channels if available, otherwise fallback to server
        const activeConnections = Array.from(this.dataChannels.values()).filter(
            channel => channel.readyState === 'open'
        );
        
        if (activeConnections.length > 0) {
            this.broadcastToPeers({
                type: 'cursor-update',
                position: position,
                userId: this.socket.id,
                username: this.username
            });
        } else if (this.socket && this.socket.connected) {
            this.socket.emit('cursor-update', { position });
        }
    }

    getCursorPosition() {
        const textarea = this.documentEditor;
        const start = textarea.selectionStart;
        const text = textarea.value.substring(0, start);
        const lines = text.split('\n');
        const line = lines.length - 1;
        const column = lines[lines.length - 1].length;
        return { line, column };
    }

    handleRemoteCursorUpdate(data) {
        if (data.userId !== this.socket.id) {
            this.updateRemoteCursor(data.userId, data);
        }
    }

    updateRemoteCursor(userId, cursorData) {
        this.removeRemoteCursor(userId);
        
        const cursor = document.createElement('div');
        cursor.className = 'cursor';
        cursor.id = `cursor-${userId}`;
        cursor.setAttribute('data-username', cursorData.username);
        
        // Calculate cursor position (simplified)
        const lineHeight = 24; // Approximate line height
        const charWidth = 8; // Approximate character width
        const top = cursorData.position.line * lineHeight + 24; // 24px padding
        const left = cursorData.position.column * charWidth + 24; // 24px padding
        
        cursor.style.top = `${top}px`;
        cursor.style.left = `${left}px`;
        
        this.cursorsOverlay.appendChild(cursor);
    }

    removeRemoteCursor(userId) {
        const cursor = document.getElementById(`cursor-${userId}`);
        if (cursor) {
            cursor.remove();
        }
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            this.sendFileBtn.disabled = false;
            this.sendFileBtn.textContent = `Send ${files.length} file(s)`;
        } else {
            this.sendFileBtn.disabled = true;
            this.sendFileBtn.textContent = 'Send File';
        }
    }

    async sendSelectedFiles() {
        const files = Array.from(this.fileInput.files);
        if (files.length === 0) return;
        
        // Use P2P data channels for file transfer
        for (const file of files) {
            await this.sendFileViaP2P(file);
        }
        
        this.fileInput.value = '';
        this.sendFileBtn.disabled = true;
        this.sendFileBtn.textContent = 'Send File';
    }

    async sendFileViaP2P(file) {
        // Check if we have any active peer connections
        const activeConnections = Array.from(this.dataChannels.values()).filter(
            channel => channel.readyState === 'open'
        );
        
        if (activeConnections.length === 0) {
            console.log('No P2P connections available, falling back to signaling server');
            await this.sendFileViaSignaling(file);
            return;
        }
        
        const fileId = Date.now() + Math.random().toString(36).substr(2, 9);
        const chunkSize = 16 * 1024; // 16KB chunks
        const totalChunks = Math.ceil(file.size / chunkSize);
        
        // Send file metadata to all peers
        const fileMetadata = {
            type: 'file-metadata',
            fileId: fileId,
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type,
            totalChunks: totalChunks,
            sender: this.socket.id,
            senderName: this.username
        };
        
        this.broadcastToPeers(fileMetadata);
        this.showFileTransferStatus(`Sending ${file.name} via P2P...`, 'success');
        
        // Send file in chunks
        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
            const start = chunkIndex * chunkSize;
            const end = Math.min(start + chunkSize, file.size);
            const chunk = file.slice(start, end);
            
            const reader = new FileReader();
            await new Promise((resolve) => {
                reader.onload = (e) => {
                    const chunkData = {
                        type: 'file-chunk',
                        fileId: fileId,
                        chunkIndex: chunkIndex,
                        totalChunks: totalChunks,
                        data: e.target.result
                    };
                    
                    this.broadcastToPeers(chunkData);
                    resolve();
                };
                reader.readAsArrayBuffer(chunk);
            });
            
            // Update progress
            const progress = Math.round(((chunkIndex + 1) / totalChunks) * 100);
            this.showFileTransferStatus(`Sending ${file.name} via P2P... ${progress}%`, 'success');
            
            // Small delay to prevent overwhelming the connection
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        this.showFileTransferStatus(`Sent ${file.name} via P2P!`, 'success');
        setTimeout(() => {
            this.hideFileTransferStatus();
        }, 2000);
    }

    async sendFileViaSignaling(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const fileData = {
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    data: e.target.result
                };
                
                // Send file to all peers in the room via signaling server
                this.socket.emit('file-transfer-request', {
                    fileName: file.name,
                    fileSize: file.size,
                    fileType: file.type,
                    fileData: fileData
                });
                
                this.showFileTransferStatus(`Sending ${file.name}...`, 'success');
                setTimeout(() => {
                    this.hideFileTransferStatus();
                    resolve();
                }, 2000);
            };
            reader.readAsDataURL(file);
        });
    }

    handleFileTransferRequest(data) {
        // Automatically accept and download the file
        if (data.fileData) {
            this.downloadFile(data.fileData, data.fileName);
            this.showChatMessage(`Received file: ${data.fileName} from ${data.senderName}`, 'system');
        } else {
            // Fallback: show modal for manual acceptance
            this.fileTransferInfo.innerHTML = `
                <p><strong>From:</strong> ${data.senderName}</p>
                <p><strong>File:</strong> ${data.fileName}</p>
                <p><strong>Size:</strong> ${this.formatFileSize(data.fileSize)}</p>
                <p><strong>Type:</strong> ${data.fileType}</p>
            `;
            this.fileTransferModal.style.display = 'flex';
            
            // Store the request data for response
            this.pendingFileTransfer = data;
        }
    }

    acceptFileTransfer() {
        this.socket.emit('file-transfer-response', {
            target: this.pendingFileTransfer.sender,
            accepted: true
        });
        this.fileTransferModal.style.display = 'none';
        this.showChatMessage(`Accepted file: ${this.pendingFileTransfer.fileName}`, 'system');
    }

    rejectFileTransfer() {
        this.socket.emit('file-transfer-response', {
            target: this.pendingFileTransfer.sender,
            accepted: false
        });
        this.fileTransferModal.style.display = 'none';
        this.showChatMessage(`Rejected file: ${this.pendingFileTransfer.fileName}`, 'system');
    }

    handleFileTransferResponse(data) {
        if (data.accepted) {
            this.showChatMessage('File transfer accepted', 'system');
        } else {
            this.showChatMessage('File transfer rejected', 'system');
        }
    }

    showFileTransferStatus(message, type) {
        this.fileTransferStatus.textContent = message;
        this.fileTransferStatus.className = `file-transfer-status ${type}`;
        this.fileTransferStatus.style.display = 'block';
    }

    hideFileTransferStatus() {
        setTimeout(() => {
            this.fileTransferStatus.style.display = 'none';
        }, 3000);
    }

    sendChatMessage() {
        const message = this.chatInput.value.trim();
        if (!message) return;
        
        this.showChatMessage(message, 'own');
        this.chatInput.value = '';
        
        // Send via P2P data channels if available, otherwise fallback to server
        const activeConnections = Array.from(this.dataChannels.values()).filter(
            channel => channel.readyState === 'open'
        );
        
        if (activeConnections.length > 0) {
            this.broadcastToPeers({
                type: 'chat-message',
                message: message,
                sender: this.socket.id,
                senderName: this.username
            });
        } else if (this.socket && this.socket.connected) {
            // Fallback to server (if implemented)
            this.socket.emit('chat-message', { message, senderName: this.username });
        }
    }

    showChatMessage(message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${type}`;
        
        if (type === 'own' || type === 'other') {
            const usernameDiv = document.createElement('div');
            usernameDiv.className = 'username';
            usernameDiv.textContent = type === 'own' ? this.username : 'Other User';
            messageDiv.appendChild(usernameDiv);
        }
        
        const textDiv = document.createElement('div');
        textDiv.textContent = message;
        messageDiv.appendChild(textDiv);
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    showChatMessageFromPeer(message, senderName) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message other';
        
        const usernameDiv = document.createElement('div');
        usernameDiv.className = 'username';
        usernameDiv.textContent = senderName;
        messageDiv.appendChild(usernameDiv);
        
        const textDiv = document.createElement('div');
        textDiv.textContent = message;
        messageDiv.appendChild(textDiv);
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    clearDocument() {
        if (confirm('Are you sure you want to clear the document?')) {
            this.documentEditor.value = '';
            this.currentDocument = '';
            
            // Send via P2P data channels if available, otherwise fallback to server
            const activeConnections = Array.from(this.dataChannels.values()).filter(
                channel => channel.readyState === 'open'
            );
            
            if (activeConnections.length > 0) {
                this.broadcastToPeers({
                    type: 'document-change',
                    content: '',
                    sender: this.socket.id
                });
            } else if (this.socket && this.socket.connected) {
                this.socket.emit('document-change', { content: '' });
            }
        }
    }

    downloadDocument() {
        const content = this.documentEditor.value;
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `collaboration-document-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // WebRTC Peer Connection Methods
    async initiatePeerConnection(userId) {
        if (this.peers.has(userId)) {
            return; // Connection already exists
        }
        
        const peerConnection = await this.createPeerConnection(userId);
        
        // Create and send offer
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        
        this.socket.emit('offer', {
            target: userId,
            offer: offer
        });
    }

    async createPeerConnection(userId) {
        const configuration = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };

        const peerConnection = new RTCPeerConnection(configuration);
        
        // Create data channel for file transfer
        const dataChannel = peerConnection.createDataChannel('fileTransfer', {
            ordered: true
        });
        
        this.dataChannels.set(userId, dataChannel);
        
        dataChannel.onopen = () => {
            console.log('Data channel opened with', userId);
            this.updateConnectionStatus(this.isConnected);
        };
        
        dataChannel.onmessage = (event) => {
            this.handleDataChannelMessage(event, userId);
        };
        
        peerConnection.ondatachannel = (event) => {
            const dataChannel = event.channel;
            this.dataChannels.set(userId, dataChannel);
            
            dataChannel.onopen = () => {
                console.log('Data channel opened with', userId);
                this.updateConnectionStatus(this.isConnected);
            };
            
            dataChannel.onmessage = (event) => {
                this.handleDataChannelMessage(event, userId);
            };
        };
        
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                this.socket.emit('ice-candidate', {
                    target: userId,
                    candidate: event.candidate
                });
            }
        };
        
        this.peers.set(userId, peerConnection);
        return peerConnection;
    }

    async handleOffer(data) {
        const peerConnection = await this.createPeerConnection(data.sender);
        
        await peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        
        this.socket.emit('answer', {
            target: data.sender,
            answer: answer
        });
    }

    async handleAnswer(data) {
        const peerConnection = this.peers.get(data.sender);
        if (peerConnection) {
            await peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
        }
    }

    async handleIceCandidate(data) {
        const peerConnection = this.peers.get(data.sender);
        if (peerConnection) {
            await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
    }

    broadcastToPeers(data) {
        const message = JSON.stringify(data);
        this.dataChannels.forEach((dataChannel, userId) => {
            if (dataChannel.readyState === 'open') {
                dataChannel.send(message);
            }
        });
    }

    handleDataChannelMessage(event, userId) {
        try {
            const data = JSON.parse(event.data);
            console.log('Received data channel message:', data);
            
            if (data.type === 'file-metadata') {
                this.handleFileMetadata(data);
            } else if (data.type === 'file-chunk') {
                this.handleFileChunk(data);
            } else if (data.type === 'file') {
                this.handleReceivedFile(data);
            } else if (data.type === 'document-change') {
                this.handleRemoteDocumentChange(data);
            } else if (data.type === 'cursor-update') {
                this.handleRemoteCursorUpdate(data);
            } else if (data.type === 'chat-message') {
                this.showChatMessageFromPeer(data.message, data.senderName);
            }
        } catch (error) {
            console.error('Error parsing data channel message:', error);
        }
    }

    handleFileMetadata(data) {
        // Initialize file reception tracking
        this.receivingFiles.set(data.fileId, {
            fileName: data.fileName,
            fileSize: data.fileSize,
            fileType: data.fileType,
            totalChunks: data.totalChunks,
            receivedChunks: new Array(data.totalChunks),
            senderName: data.senderName
        });
        
        this.showChatMessage(`Receiving file: ${data.fileName} from ${data.senderName}`, 'system');
    }

    handleFileChunk(data) {
        const fileInfo = this.receivingFiles.get(data.fileId);
        if (!fileInfo) {
            console.error('Received chunk for unknown file:', data.fileId);
            return;
        }
        
        // Store the chunk
        fileInfo.receivedChunks[data.chunkIndex] = data.data;
        
        // Check if all chunks received
        const receivedCount = fileInfo.receivedChunks.filter(chunk => chunk !== undefined).length;
        if (receivedCount === fileInfo.totalChunks) {
            this.reconstructFile(fileInfo, data.fileId);
        }
    }

    reconstructFile(fileInfo, fileId) {
        // Convert ArrayBuffer chunks to Uint8Array and combine
        const chunks = fileInfo.receivedChunks.map(chunk => new Uint8Array(chunk));
        const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
        const combined = new Uint8Array(totalLength);
        
        let offset = 0;
        chunks.forEach(chunk => {
            combined.set(chunk, offset);
            offset += chunk.length;
        });
        
        // Create blob and download
        const blob = new Blob([combined], { type: fileInfo.fileType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileInfo.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.showChatMessage(`Downloaded: ${fileInfo.fileName}`, 'system');
        this.receivingFiles.delete(fileId);
    }

    startConnectionMonitoring() {
        // Monitor connection status every 5 seconds
        setInterval(() => {
            this.updateConnectionStatus(this.isConnected);
        }, 5000);
    }

    downloadFile(fileData, fileName) {
        // Create a download link for the file
        const link = document.createElement('a');
        link.href = fileData.data;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    handleReceivedFile(data) {
        // Handle received file data
        const link = document.createElement('a');
        link.href = data.content;
        link.download = data.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        this.showChatMessage(`Received file: ${data.name}`, 'system');
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new WebRTCollaborationApp();
});
