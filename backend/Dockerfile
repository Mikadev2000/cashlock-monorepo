# Build stage
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY gradle gradle
COPY gradlew .
COPY build.gradle .
COPY settings.gradle .
COPY gradle.lockfile buildscript-gradle.lockfile ./
COPY src src
RUN ./gradlew build -x test --no-daemon

# Run stage
FROM eclipse-temurin:25-jre
# Run as an unprivileged user. The jar stays root-owned so the app can read but not modify it.
RUN groupadd --system --gid 10001 cashlock \
 && useradd --system --uid 10001 --gid cashlock --no-create-home --shell /usr/sbin/nologin cashlock
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
