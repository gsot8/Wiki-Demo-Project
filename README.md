# 📑 Wiki Demo Project

Интеллектуальный редактор страниц в стиле Notion с интеграцией MWS Tables и MWS GPT.

## ✨ Реализованный функционал

### Обязательный функционал
- Интеграция с MWS Tables через API
- Создание и редактирование wiki-страниц
- Вставка таблиц MWS Tables в тело страницы
- Автосохранение и восстановление черновиков
- Slash-menu для добавления блоков
- Горячие клавиши редактора
- Backlinks (обратные ссылки)
- Совместная работа (optimistic locking)
- Open-source редактор

### Дополнительный функционал
- Живая таблица с синхронизацией
- AI summary через MWS GPT
- Система черновиков
- Расширяемость редактора

---

## 🏗 Архитектура

### Backend
- Java 21
- Spring Boot
- Spring Data JPA
- PostgreSQL (JSONB)
- WebClient

### Frontend
- React
- Vite
- Tiptap
- Axios

---

## 🚀 Запуск проекта

### Backend
```
mvn clean install
mvn spring-boot:run
```

Backend: http://localhost:8080

### Frontend
```
npm install
npm run dev
```

Frontend: http://localhost:5173

---

## 🔌 API

### Pages
- GET /api/pages
- GET /api/pages/{id}
- POST /api/pages

### Drafts
- POST /api/pages/{id}/draft
- GET /api/pages/{id}/draft

### AI
- GET /api/pages/ai/generate
- GET /api/pages/{id}/summary

### Tables
- GET /api/pages/external-tables/{tableId}/{viewId}
- PATCH /api/pages/external-tables/{tableId}/records/{recordId}

### Backlinks
- GET /api/pages/{id}/backlinks

---

## 🛠 Тестовые данные

Table ID: dstgHCFoBNT5iVFp10  
View ID: viwLAJgFiVwJY

---

## 📌 Стек

- React + Tiptap
- Spring Boot + PostgreSQL
- MWS Tables API
- MWS GPT API
