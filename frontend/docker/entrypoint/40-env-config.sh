#!/bin/sh
set -eu

envsubst '${FRONTEND_API_URL} ${FRONTEND_USE_LOCAL_DATA}' \
  < /usr/share/nginx/html/config.js.template \
  > /usr/share/nginx/html/config.js
