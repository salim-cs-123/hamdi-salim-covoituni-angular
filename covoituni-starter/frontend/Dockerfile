# Stage 1: build the Angular app
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build -- --configuration production

# Stage 2: serve with Nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Assumes the Angular project is named "frontend" (ng new frontend)
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
