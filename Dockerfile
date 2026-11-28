FROM node:20-alpine
WORKDIR /app

# Build the React frontend
COPY frontend/package*.json ./frontend/
RUN npm --prefix frontend install
COPY frontend ./frontend
RUN npm --prefix frontend run build

# Install backend
COPY backend/package*.json ./backend/
RUN npm --prefix backend install --omit=dev
COPY backend ./backend
RUN mkdir -p /app/backend/upload

ENV NODE_ENV=production
ENV SERVE_FRONTEND=true
ENV PORT=5000
EXPOSE 5000

CMD ["node", "backend/server.js"]