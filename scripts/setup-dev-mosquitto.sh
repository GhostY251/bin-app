#!/usr/bin/env sh
set -e
mkdir -p docker/mosquitto
docker run --rm -v "$PWD/docker/mosquitto:/mosquitto/config" eclipse-mosquitto:2 sh -c \
  "mosquitto_passwd -b -c /mosquitto/config/passwd backend backend-dev-pass && \
   mosquitto_passwd -b /mosquitto/config/passwd sim sim-dev-pass"
chmod 0700 docker/mosquitto/passwd