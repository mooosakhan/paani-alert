# Web computer par banti hai (deploy/aws.sh), yahan sirf chalti hai: 1 GB RAM par next build mushkil hai.
FROM node:22-slim
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --chown=node:node . ./
USER node
EXPOSE 3000
CMD ["node", "web/server.js"]
