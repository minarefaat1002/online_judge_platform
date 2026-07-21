FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY api/package.json ./package.json
RUN npm install --omit=dev

COPY prisma ./prisma
RUN npx prisma generate --schema prisma/schema.prisma

COPY api/src ./src

EXPOSE 4000

CMD ["sh", "-c", "npx prisma migrate deploy --schema prisma/schema.prisma && node src/server.js"]
