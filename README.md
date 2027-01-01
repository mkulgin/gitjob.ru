# GitJob.ru - открытый некоммерческий агрегатор прямых IT-вакансий

[![Python вакансии на gitjob.ru](https://gitjob.ru/api/badge/stack/python.svg)](https://gitjob.ru/jobs/python)
[![Go вакансии на gitjob.ru](https://gitjob.ru/api/badge/stack/go.svg)](https://gitjob.ru/jobs/go)
[![DevOps вакансии на gitjob.ru](https://gitjob.ru/api/badge/stack/devops.svg)](https://gitjob.ru/jobs/devops)
[![Frontend вакансии на gitjob.ru](https://gitjob.ru/api/badge/stack/frontend.svg)](https://gitjob.ru/jobs/frontend)

**Сайт:** [https://gitjob.ru](https://gitjob.ru) · **Открытые данные (CSV/JSON):** [gitjob.ru/open-data](https://gitjob.ru/open-data) · **Telegram-бот:** [@gitjobru_bot](https://t.me/gitjobru_bot) · **Автор:** Максим Кульгин ([@maximkulgin](https://t.me/maximkulgin) / канал [@bezsmuzi](https://t.me/bezsmuzi))

Личный некоммерческий проект для IT-сообщества РФ и СНГ: без рекламы, без платных размещений, без сбора резюме и без регистрации.

В этом публичном зеркале открыты **весь фронтенд (`web/`)**, **схема базы данных (`backend/app/models.py`, `schemas.py`)** и базовые утилиты - чтобы любой разработчик мог убедиться в отсутствии трекеров, Вебвизора и хранения персональных данных (152-ФЗ), а также предложить улучшения UI/UX и словаря IT-терминов.

> **Что намеренно остаётся в закрытом контуре:** промпты и конфигурация ИИ-пайплайна, список источников и коллекторы сбора вакансий, коннекторы к внешним реестрам юрлиц и инфраструктурные скрипты - для защиты качества базы и предотвращения клонирования.

## Полезные инструменты на [gitjob.ru](https://gitjob.ru)

- [Живая лента прямых IT-вакансий](https://gitjob.ru/) - фильтры по стеку, формату, зарплате, типу договора (ТК / ИП / ГПХ / СЗ)
- [Открытые данные IT-рынка РФ (CC BY 4.0)](https://gitjob.ru/open-data) - обновляемые каждые 10 минут CSV/JSON-срезы и конструктор живых SVG-бейджей
- [Калькулятор «Сколько я стою в IT»](https://gitjob.ru/salary) - реальные медианы зарплат по ролям и грейдам
- [Разбор резюме с обезличиванием ПДн](https://gitjob.ru/match) - оценка шансов и подбор подходящих вакансий без сохранения файла
- [Проверка IT-работодателя по ФНС](https://gitjob.ru/check) - выручка, штат, аккредитация, арбитраж
- [Карьерный чат-бот по базе вакансий](https://gitjob.ru/chat) - ответы в реальном времени по актуальным позициям
- [Пульс IT-рынка](https://gitjob.ru/pulse) · [Угадай зарплату по стеку](https://gitjob.ru/guess) · [Словарь 270+ IT-терминов](https://gitjob.ru/glossary)

## Открытый датасет рынка IT-зарплат (CC BY 4.0)

Вы можете бесплатно использовать агрегированную статистику `gitjob.ru` в статьях, исследованиях, ботах и пет-проектах (с указанием источника `https://gitjob.ru/open-data`):

```python
import pandas as pd

roles = pd.read_csv("https://gitjob.ru/api/open-data/roles.csv")
skills = pd.read_csv("https://gitjob.ru/api/open-data/skills.csv")
print(roles[["role", "vacancies_count", "median_rub", "remote_pct"]].head(10))
```

```bash
curl -s https://gitjob.ru/api/open-data/summary.json | jq '.totals'
```

## Главные принципы проекта

- **Только прямой найм и открытые сообщества:** мы принципиально не парсим коммерческие джоб-борды; соблюдаем `robots.txt` и не обходим WAF/CAPTCHA.
- **Прозрачность и 152-ФЗ:**
  - Исходный текст объявлений затирается на `[purged]` сразу после обработки - хранится только краткая карточка и ссылка на первоисточник.
  - Личные контакты физлиц не публикуются; избранное и трекер откликов живут локально в `localStorage` браузера.
  - Вебвизор отключён; все серверы и БД находятся в РФ.
  - При разборе резюме (`/match`) личные данные вырезаются до обработки и нигде не сохраняются.

## Структура публичного репозитория

```text
├── web/                  # Полный фронтенд на Next.js 15 (App Router, TypeScript, Tailwind CSS)
│   └── src/
│       ├── app/          # Страницы (/, /check, /salary, /guess, /match, /chat, /map, /glossary)
│       ├── components/   # UI-компоненты, граф связей, калькулятор НДФЛ, глоссарий
│       └── lib/          # Словарь 270+ IT-терминов, утилиты, JSON-LD схемы
├── backend/
│   ├── requirements.txt  # Базовые зависимости Python-бэкенда
│   └── app/
│       ├── models.py     # Схема БД (PostgreSQL) - подтверждение отсутствия хранения ПДн
│       ├── schemas.py    # Pydantic-схемы публичного API
│       ├── db.py         # Подключение к БД
│       ├── currency.py   # Конвертация валют
│       └── services/     # Детерминированные утилиты (geo_guard, contract_extractor)
├── .env.example          # Обобщённый шаблон переменных окружения (без секретов)
└── LICENSE               # Source-Available (запрет клонов и коммерческого использования)
```

## Участие (Pull Requests)

Буду рад PR с:
- новыми терминами и понятными расшифровками в `web/src/lib/itGlossary.ts`;
- улучшениями UX/UI, доступности и мобильной вёрстки;
- исправлениями багов на фронтенде.

## Лицензия

Проект распространяется по лицензии **Source-Available (All Rights Reserved)** - см. файл [`LICENSE`](./LICENSE).
Просмотр, аудит кода и отправка Pull Request приветствуются; **запуск клонов, зеркал и любое коммерческое использование без письменного согласия автора запрещены**.
