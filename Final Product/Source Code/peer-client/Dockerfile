FROM node:18-bookworm AS builder

WORKDIR /app

# Define ARGs so they can be passed from docker-compose
ARG VITE_API_URL
ARG VITE_SIGNALING_URL
ARG VITE_TURN_URL
ARG VITE_TURN_UN
ARG VITE_TURN_PW

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SIGNALING_URL=$VITE_SIGNALING_URL
ENV VITE_TURN_URL=$VITE_TURN_URL
ENV VITE_TURN_UN=$VITE_TURN_UN
ENV VITE_TURN_PW=$VITE_TURN_PW

COPY package.json package-lock.json ./
RUN npm ci

# Force electron-builder to download the necessary binaries for the current arch
#RUN npx electron-builder install-app-deps

COPY . .

RUN npm run build:web

# Production stage - serve with nginx
FROM nginx:alpine

# Copy built files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
