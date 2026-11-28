# Imagen base: Node 22 sobre Alpine Linux (liviana)
FROM node:22-alpine

# Valores por defecto (se pueden pisar al ejecutar el contenedor con -e o --env-file).
# Acá NO va ningún dato sensible: la URI de la base (MONGODB_URI) se pasa al ejecutar.
ENV NODE_ENV=production \
    PORT=8080

WORKDIR /app

# 1) Se copian primero solo los archivos de dependencias: si no cambian, Docker reutiliza
#    esta capa y los builds siguientes son mucho más rápidos.
COPY package*.json ./

# 2) Instala solo las dependencias de producción (sin mocha, chai, etc.)
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
    && npm cache clean --force

# 3) Copia el proyecto (lo que ignora .dockerignore no entra a la imagen)
COPY --chown=node:node . .

# 4) Carpetas donde la app escribe (logs y archivos subidos) con permisos para el usuario "node"
RUN mkdir -p logs uploads && chown node:node logs uploads

# La app no corre como administrador (root) sino como el usuario "node"
USER node

# Puerto en el que escucha la API (el mismo valor que PORT)
EXPOSE 8080

# Docker consulta el health check cada 30 segundos y marca el contenedor como "healthy" o "unhealthy"
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Arranca la API con el script "start" del package.json (node src/server.js)
CMD ["npm", "start"]
