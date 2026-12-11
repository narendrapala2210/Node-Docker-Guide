FROM node:22-alpine as Base


# Stage 1: Build Stuff
FROM Base as Builder

WORKDIR /build

COPY package*.json ./

RUN npm install

COPY src/ src/

RUN npm run build

# Stage 2: Runner

FROM Base as Runner

WORKDIR /app

COPY --from=Builder /build/package*.json ./
COPY --from=Builder /build/dist /dist

RUN npm install --omi=dev

CMD ["npm", "start"]