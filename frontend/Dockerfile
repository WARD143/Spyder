FROM node:20-alpine

WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# Install packages
RUN npm ci

# Copy source code files
COPY . .

# Set dynamic API URL target for compilation
ENV NEXT_PUBLIC_API_URL=http://localhost:5000/api
ENV PORT=3000

# Build Next.js project
RUN npm run build

EXPOSE 3000

# Start server
CMD ["npm", "run", "start"]
