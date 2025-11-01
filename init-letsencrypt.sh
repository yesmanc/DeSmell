#!/bin/bash

# Initialize Let's Encrypt SSL certificates
# Usage: ./init-letsencrypt.sh your-domain.com email@example.com

if [ -z "$1" ] || [ -z "$2" ]; then
  echo "Usage: ./init-letsencrypt.sh <domain> <email>"
  echo "Example: ./init-letsencrypt.sh example.com admin@example.com"
  exit 1
fi

DOMAIN=$1
EMAIL=$2
STAGING=0 # Set to 1 for testing

echo "### Initializing Let's Encrypt for $DOMAIN"

# Create directories
mkdir -p certbot/conf
mkdir -p certbot/www

# Download recommended TLS parameters
if [ ! -e "certbot/conf/options-ssl-nginx.conf" ]; then
  echo "### Downloading recommended TLS parameters..."
  curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf > certbot/conf/options-ssl-nginx.conf
fi

if [ ! -e "certbot/conf/ssl-dhparams.pem" ]; then
  echo "### Downloading Diffie-Hellman parameters..."
  curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem > certbot/conf/ssl-dhparams.pem
fi

# Create dummy certificate to start nginx
echo "### Creating dummy certificate for $DOMAIN..."
path="/etc/letsencrypt/live/$DOMAIN"
mkdir -p "certbot/conf/live/$DOMAIN"
docker compose -f docker-compose.prod.yaml run --rm --entrypoint "\
  openssl req -x509 -nodes -newkey rsa:2048 -days 1 \
    -keyout '$path/privkey.pem' \
    -out '$path/fullchain.pem' \
    -subj '/CN=localhost'" certbot

echo "### Starting nginx..."
docker compose -f docker-compose.prod.yaml up -d frontend

echo "### Deleting dummy certificate..."
docker compose -f docker-compose.prod.yaml run --rm --entrypoint "\
  rm -Rf /etc/letsencrypt/live/$DOMAIN && \
  rm -Rf /etc/letsencrypt/archive/$DOMAIN && \
  rm -Rf /etc/letsencrypt/renewal/$DOMAIN.conf" certbot

echo "### Requesting Let's Encrypt certificate for $DOMAIN..."
staging_arg=""
if [ $STAGING != "0" ]; then staging_arg="--staging"; fi

docker compose -f docker-compose.prod.yaml run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    $staging_arg \
    -d $DOMAIN \
    -d www.$DOMAIN \
    --email $EMAIL \
    --rsa-key-size 4096 \
    --agree-tos \
    --force-renewal" certbot

echo "### Reloading nginx..."
docker compose -f docker-compose.prod.yaml exec frontend nginx -s reload

echo "### SSL setup complete!"
echo "### Your site should now be available at https://$DOMAIN"
