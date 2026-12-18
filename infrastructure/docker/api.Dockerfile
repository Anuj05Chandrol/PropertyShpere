FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
COPY frontend/package.json frontend/
RUN npm ci --workspaces=false --omit=dev --no-audit --no-fund
COPY backend backend
COPY database database
COPY scripts scripts
COPY workers workers
COPY docs/api docs/api
ENV HOST=0.0.0.0 NODE_ENV=production
USER node
EXPOSE 4000
CMD ["npm","run","api"]

