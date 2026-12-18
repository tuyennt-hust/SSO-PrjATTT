#!/bin/sh
set -eu
umask 077
trust_dir=$(mktemp -d)
truststore="$trust_dir/lab-ca.p12"
# This store holds only the mounted public certificate. Its integrity password is public.
if ! keytool -importcert -noprompt -alias hust-sso-ca -file /run/certs/lab-ca.crt \
    -storetype PKCS12 -keystore "$truststore" -storepass changeit >/dev/null 2>&1; then
  echo "Unable to load the lab CA into the runtime truststore." >&2
  exit 1
fi
exec java "-Djavax.net.ssl.trustStore=$truststore" -Djavax.net.ssl.trustStoreType=PKCS12 \
  -Djavax.net.ssl.trustStorePassword=changeit -jar /app/app.jar
