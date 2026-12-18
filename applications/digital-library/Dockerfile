# Stage 1: Build @hust-sso/ui and Digital Library React frontend
FROM node:22-alpine AS frontend-build
WORKDIR /workspace

COPY shared/frontend-components/package.json shared/frontend-components/package-lock.json ./shared/frontend-components/
RUN npm --prefix shared/frontend-components ci

COPY shared/frontend-components/tsconfig.json shared/frontend-components/tsconfig.build.json shared/frontend-components/vite.config.ts ./shared/frontend-components/
COPY shared/frontend-components/src ./shared/frontend-components/src
RUN npm --prefix shared/frontend-components run build

COPY applications/digital-library/frontend/package.json applications/digital-library/frontend/package-lock.json ./applications/digital-library/frontend/
RUN npm --prefix applications/digital-library/frontend ci

COPY applications/digital-library/frontend/index.html applications/digital-library/frontend/tsconfig.json applications/digital-library/frontend/vite.config.ts ./applications/digital-library/frontend/
COPY applications/digital-library/frontend/src ./applications/digital-library/frontend/src
RUN npm --prefix applications/digital-library/frontend run build

# Stage 2: Build shared/backend-core and package Digital Library Spring Boot BFF
FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /workspace

COPY shared/backend-core/pom.xml ./shared/backend-core/
COPY shared/backend-core/src ./shared/backend-core/src
RUN mvn -B -f shared/backend-core/pom.xml install -DskipTests

COPY applications/digital-library/backend/pom.xml ./applications/digital-library/backend/
COPY applications/digital-library/backend/src ./applications/digital-library/backend/src
COPY --from=frontend-build /workspace/applications/digital-library/frontend/dist ./applications/digital-library/frontend/dist
RUN mvn -B -f applications/digital-library/backend/pom.xml package -DskipTests

# Stage 3: Non-root JRE runtime
FROM eclipse-temurin:21-jre-alpine AS runtime
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app

COPY --from=backend-build /workspace/applications/digital-library/backend/target/digital-library-bff-0.1.0-SNAPSHOT.jar app.jar
COPY applications/start-bff.sh /app/start-bff.sh
RUN sed -i 's/\r$//' /app/start-bff.sh
USER appuser

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=6 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/actuator/health || exit 1

ENTRYPOINT ["sh", "/app/start-bff.sh"]
