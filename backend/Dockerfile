# Multi-stage Dockerfile for FoodCare Backend API
FROM node:20-alpine AS deps

RUN apk add --no-cache vips-dev fftw-dev build-base python3

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:20-alpine

RUN apk add --no-cache vips

WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
