# Use the official Apify Actor Node.js base image
FROM apify/actor-node-playwright-chrome:18

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --include=optional

# Copy source code
COPY . ./

# Run the Actor
CMD npm start
