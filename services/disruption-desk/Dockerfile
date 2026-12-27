# agentcore runtime runs arm64 by default; the agent is bundled to a single file at synth
FROM --platform=linux/arm64 public.ecr.aws/docker/library/node:24-slim

WORKDIR /app
ENV NODE_ENV=production
ENV NODE_OPTIONS=--enable-source-maps

COPY index.mjs index.mjs.map ./

USER node
EXPOSE 8080

CMD ["node", "index.mjs"]
