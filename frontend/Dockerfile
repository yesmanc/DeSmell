# Base stage with common dependencies
FROM node:24-alpine AS base

WORKDIR /app
COPY package.json pnpm-lock.yaml ./

# Development stage
FROM base AS development

RUN npm install -g pnpm && pnpm install

COPY . .

EXPOSE 5173

CMD ["pnpm", "run", "dev", "--host"]

# Build stage for production
FROM base AS builder

RUN npm install -g pnpm && pnpm install

COPY . .

# Use production env file for Vite build
RUN cp .env.production .env

RUN pnpm run build

# Production stage
FROM nginx:alpine AS production

# Copy built files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config (with SSL support)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
