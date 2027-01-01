FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev
COPY server.mjs build-bridge-package.mjs ./
COPY public ./public
COPY chrome-bridge ./chrome-bridge
RUN node build-bridge-package.mjs
ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000
CMD ["node", "server.mjs"]
