# Star Time: one small container, no dependencies to install.
# Build from the project folder:  docker build -f server/Dockerfile -t star-time .
FROM node:22-alpine
WORKDIR /app
COPY . .
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data
# Mount a persistent disk at /data. Everything the owner changes and every order is stored there.
VOLUME ["/data"]
EXPOSE 8080
CMD ["node", "server/server.js"]
