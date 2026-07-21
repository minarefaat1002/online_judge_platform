FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY worker/package.json ./package.json
RUN npm install --omit=dev

COPY prisma ./prisma
RUN npx prisma generate --schema prisma/schema.prisma

COPY worker/src ./src

CMD ["node", "src/index.js"]
