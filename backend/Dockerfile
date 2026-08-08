FROM node:20-alpine

WORKDIR /app

# Install system dependencies needed for compiling native Node modules (if any)
RUN apk add --no-cache python3 make g++

# Copy package descriptors
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies including devDependencies to enable build steps
RUN npm ci

# Copy source code files
COPY . .

# Generate Prisma Client code bindings
RUN npx prisma generate

# Compile TypeScript to JavaScript (dist/index.js)
RUN npm run build

EXPOSE 5000

ENV PORT=5000
ENV NODE_ENV=production

# Run database push and seed, then start the server
CMD npx prisma db push && npx prisma db seed && npm run start
