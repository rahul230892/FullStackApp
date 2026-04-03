# Stage 1: Builder
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

# Stage 2: Production image
FROM node:20-alpine AS production

# Create non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY src/ ./src/
COPY package*.json ./

# Switch to non-root user
USER appuser

EXPOSE 5000

# Use exec form (not shell form) — proper signal handling for graceful shutdown
CMD ["node", "src/index.js"]