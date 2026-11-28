FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Multer needs a writable upload folder
RUN mkdir -p /app/upload && chmod -R 777 /app/upload

EXPOSE 7860
CMD ["node", "server.js"]