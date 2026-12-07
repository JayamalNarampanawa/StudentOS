#!/bin/sh
set -e

echo "Applying Prisma database migrations..."
npx prisma migrate deploy

echo "Seeding initial academic records..."
npx prisma db seed

echo "Starting StudentOS Next.js server..."
exec node server.js
