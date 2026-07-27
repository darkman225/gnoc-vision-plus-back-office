# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Static output served by nginx — no Node runtime needed in the final image.
FROM nginx:1.27-alpine AS runtime
COPY --from=builder /app/dist/gnoc-vision-plus-back-office/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
