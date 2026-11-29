FROM node:22-bookworm-slim

WORKDIR /app

# Copy dependency files first
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy the application source
COPY . .

# Build the frontend
RUN npm run build

# Start the application in production mode
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "run", "dev"]