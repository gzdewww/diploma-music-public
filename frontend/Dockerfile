# syntax=docker/dockerfile:1

FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
ARG VITE_API_URL=/api
ARG VITE_USE_LOCAL_DATA=false
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_USE_LOCAL_DATA=$VITE_USE_LOCAL_DATA
RUN npm run build

FROM nginx:1.27-alpine AS runtime
ENV FRONTEND_API_URL=/api
ENV FRONTEND_USE_LOCAL_DATA=false
ENV BACKEND_UPSTREAM=http://backend:8080/

COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/config.js.template /usr/share/nginx/html/config.js.template
COPY docker/entrypoint/40-env-config.sh /docker-entrypoint.d/40-env-config.envsh
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
