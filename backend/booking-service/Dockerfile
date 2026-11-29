FROM node:24-bookworm-slim

WORKDIR /app

RUN npm install --global typescript@7.0.2

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN tsc --types node

CMD ["node", "dist/server.js"]