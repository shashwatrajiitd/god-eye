FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests -B

FROM flink:1.19-java17
COPY --from=build /app/target/stream-processor-*.jar /opt/flink/usrlib/stream-processor.jar
