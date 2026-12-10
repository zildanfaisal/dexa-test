FROM node:26-bookworm-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ARG VITE_EMPLOYEE_API_URL=http://localhost:3001
ARG VITE_ATTENDANCE_API_URL=http://localhost:3002
ENV VITE_EMPLOYEE_API_URL=$VITE_EMPLOYEE_API_URL
ENV VITE_ATTENDANCE_API_URL=$VITE_ATTENDANCE_API_URL
RUN npm run build

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
