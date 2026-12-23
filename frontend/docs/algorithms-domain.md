# Algorithms & Data Structures — модель данных

## Назначение

Это самостоятельный справочник LAB, не часть блога. Категории создаются пользователем, а не задаются
перечислением. Алгоритмы и структуры данных используют общий Topic, задачи и решения независимы. Код
Python хранится как текст; автоматическое исполнение и проверка не предусмотрены.

## Связи

```mermaid
erDiagram
    CATEGORY }o--o{ TOPIC : categorizes
    CATEGORY }o--o{ PROBLEM : categorizes
    TOPIC }o--o{ PROBLEM : relates
    PROBLEM ||--o{ SOLUTION : contains
```

Идентификаторы являются стабильными строками. Переименование не меняет идентификатор и не ломает
URL. В моках создаются UUID, демонстрационные записи используют читаемые стабильные ID. В PostgreSQL
связи многие-ко-многим будут отдельными таблицами; текущий JSON-контракт использует массивы ID.

## Category / CategoryWrite

| Поле        | Тип               | Назначение                                   |
| ----------- | ----------------- | -------------------------------------------- |
| id          | string            | Стабильный идентификатор                     |
| name        | string            | Название, обязательное, до 80 символов       |
| description | string            | Описание, до 500 символов, может быть пустым |
| createdAt   | string (ISO 8601) | Дата создания                                |
| updatedAt   | string (ISO 8601) | Дата обновления                              |

CategoryWrite содержит name и description. Имя уникально без учёта регистра после удаления краевых
пробелов. Удаление блокируется при наличии любых связанных Topic или Problem, включая архивные
записи. CategorySummary добавляет topicCount и problemCount (number), без архивных.

## Topic / TopicWrite

| Поле            | Тип               | Назначение                          |
| --------------- | ----------------- | ----------------------------------- |
| id              | string            | Идентификатор                       |
| type            | TopicType         | algorithm или data-structure        |
| title           | string            | Название                            |
| summary         | string            | Краткое описание для каталога       |
| categoryIds     | readonly string[] | Связь с категориями                 |
| theory          | string            | Теория в Markdown                   |
| implementation  | string            | Исходный код Python, без исполнения |
| timeComplexity  | string            | Временная сложность                 |
| spaceComplexity | string            | Пространственная сложность          |
| status          | MaterialStatus    | draft, published, archived          |
| createdAt       | string (ISO 8601) | Дата создания                       |
| updatedAt       | string (ISO 8601) | Дата обновления                     |

TopicWrite — все поля, кроме id и дат. TopicSummary — id, title, summary, type, categoryIds, status.

## Problem / ProblemWrite

| Поле        | Тип               | Назначение                                            |
| ----------- | ----------------- | ----------------------------------------------------- |
| id          | string            | Идентификатор                                         |
| title       | string            | Название задачи                                       |
| description | string            | Условие в Markdown                                    |
| difficulty  | Difficulty        | easy, medium, hard                                    |
| sourceUrl   | string            | Ссылка на первоисточник, может быть пустой            |
| categoryIds | readonly string[] | Категории задачи                                      |
| topicIds    | readonly string[] | Связанные алгоритмы/структуры                         |
| status      | ProblemStatus     | draft, solved, archived (solved выставляется автором) |
| createdAt   | string (ISO 8601) | Дата создания                                         |
| updatedAt   | string (ISO 8601) | Дата обновления                                       |

ProblemWrite — все поля, кроме id и дат. ProblemSummary — id, title, difficulty, categoryIds,
topicIds, status.

## Solution / SolutionWrite

| Поле            | Тип               | Назначение                    |
| --------------- | ----------------- | ----------------------------- |
| id              | string            | Идентификатор решения         |
| problemId       | string            | Ссылка на одну задачу         |
| title           | string            | Название подхода              |
| explanation     | string            | Рассуждения в Markdown        |
| code            | string            | Код Python                    |
| timeComplexity  | string            | Временная сложность           |
| spaceComplexity | string            | Пространственная сложность    |
| notes           | string            | Ошибки, альтернативы и выводы |
| status          | MaterialStatus    | draft, published, archived    |
| createdAt       | string (ISO 8601) | Дата создания                 |
| updatedAt       | string (ISO 8601) | Дата обновления               |

SolutionWrite — все поля, кроме id и дат. У одной задачи может быть несколько решений.

## Остальные типы

- MaterialStatus, ProblemStatus, Difficulty, TopicType — строковые объединения со значениями выше.
- CatalogFilter — categories, algorithm, data-structure, problems, archived.
- AlgorithmCatalog — categories: CategorySummary[], topics: TopicSummary[], problems:
  ProblemSummary[], archivedTopics?: TopicSummary[], solvedCount: number. Полные Markdown-тексты и
  код не возвращаются каталогом.
- categoryLimits — name: 80, description: 500.
- CatalogSnapshot — категории, полные Topic, Problem и Solution; внутренний тип только для мокового
  слоя.

Полные типы TypeScript находятся в [catalog.ts](../src/entities/algorithm-catalog/model/catalog.ts).

## API

| Метод  | Путь                           | Вход          | Успех                |
| ------ | ------------------------------ | ------------- | -------------------- |
| GET    | /api/algorithms/catalog        | —             | 200 AlgorithmCatalog |
| POST   | /api/algorithms/categories     | CategoryWrite | 201 Category         |
| PATCH  | /api/algorithms/categories/:id | CategoryWrite | 200 Category         |
| DELETE | /api/algorithms/categories/:id | —             | 204                  |

| GET | /api/algorithms/topics/:id | — | 200 Topic | | POST | /api/algorithms/topics | TopicWrite |
201 Topic | | PATCH | /api/algorithms/topics/:id | TopicWrite | 200 Topic | | PATCH |
/api/algorithms/topics/:id/status | {status: archived или draft} | 200 Topic | | DELETE |
/api/algorithms/topics/:id | — | 204 |

Черновику нужны название и хотя бы одна существующая категория; опубликованной теме также нужны
описание и теория. Архивирование отдельно от редактирования, восстановление в черновик. Удаление
блокируется при наличии связанных задач, включая архивные.

Ошибки: 404 — неизвестный ID, 409 — дубликат имени или непустая категория, 422 — невалидные данные,
503 — недоступно моковое хранилище. При ошибке изменения не показываются как сохранённые.

Маршруты: /algorithms, /algorithms/categories/:id. Каталог фильтруется по типу и тексту, в категории
выводятся связанные материалы.

## Следующие этапы

Карточки Topic и их CRUD доступны по /algorithms/topics/new, /algorithms/topics/:id и
/algorithms/topics/:id/edit. Problem и Solution пока доступны в каталоге только на чтение; их CRUD —
следующий этап. Необходимы проверки существования всех связанных ID, ограничения размеров текстов,
безопасный рендер Markdown, проверка HTTP(S) URL источника и запрет удаления связанной записи без
явного переноса. Авторизация и доступ проверяются на будущем сервере.

## Хранение

MSW использует отдельную IndexedDB lab.mock.algorithms, object store catalog, ключ snapshot. Данные
не смешиваются с lab.mock.blog. Повторно используется транзакционный адаптер мокового слоя.
Сид-данные — несколько примеров, UI получает категории через HTTP. После первой записи снимок
сохраняется и переживает перезагрузку. Это локальный прототип без шифрования, авторизации,
синхронизации и резервного копирования; очистка данных сайта удалит записи.
