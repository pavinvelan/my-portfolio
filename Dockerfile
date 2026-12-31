# Stage 1: Build
FROM node:20-alpine AS build

WORKDIR /app

# Build-time Vite environment variables
ARG VITE_WEB3FORMS_KEY
ARG VITE_GTM_ID
ARG VITE_API_URL
ENV VITE_WEB3FORMS_KEY=$VITE_WEB3FORMS_KEY
ENV VITE_GTM_ID=$VITE_GTM_ID
ENV VITE_API_URL=$VITE_API_URL

# Install dependencies first (better caching)
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .
RUN npm run build

# Stage 2: Serve with Nginx for smallest size
FROM nginx:alpine

# Copy build files from previous stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
