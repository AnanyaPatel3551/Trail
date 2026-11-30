# Stage 1: Build web app
FROM node:20-alpine AS web-builder
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Stage 2: Run server with built web/dist
FROM node:20-alpine
WORKDIR /app
COPY server/package*.json ./server/
RUN npm --prefix server ci --omit=dev
COPY server/ ./server/
COPY --from=web-builder /app/web/dist ./web/dist
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "server/index.js"]
