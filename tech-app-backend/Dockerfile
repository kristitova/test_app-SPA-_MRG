FROM node:18

WORKDIR /tech-app-backend

# Копируем только package файлы сначала
COPY package.json ./

# Устанавливаем зависимости
RUN npm install

# Копируем остальные файлы
COPY . .

EXPOSE 3600

CMD ["npm", "start"]