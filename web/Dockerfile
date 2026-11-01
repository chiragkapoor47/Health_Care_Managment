FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_SUPABASE_URL=https://citszvquxyaegescgtdi.supabase.co
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_PKQvdWEQVeUEae5O7OVnSA_9v17K8bM

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start"]
