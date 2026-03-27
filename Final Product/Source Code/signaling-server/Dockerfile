FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy any additional files if needed
COPY . .

# Create a non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership of the app directory
RUN chown -R nodejs:nodejs /app

USER nodejs

# Default port for y-webrtc signaling server
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "const ws = require('ws'); const client = new ws.WebSocket('ws://localhost:8080'); client.on('open', () => {client.close(); process.exit(0)}); client.on('error', () => process.exit(1)); setTimeout(() => process.exit(1), 5000);"

CMD ["node", "node_modules/y-webrtc/bin/server.js"]
