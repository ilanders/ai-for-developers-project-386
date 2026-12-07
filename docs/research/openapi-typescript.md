# Генерация TypeScript-типов из OpenAPI

**Контекст:** дочернее решение [#20 — «Исследовать генерацию TypeScript-типов из OpenAPI»](https://github.com/ilanders/ai-for-developers-project-386/issues/20) для карты [#17 — «Календарь звонков: план реализации фронтенда и API»](https://github.com/ilanders/ai-for-developers-project-386/issues/17).

## Краткий вывод

Для текущего фронтенда рекомендую **Orval с генератором `fetch`**: он принимает OpenAPI 3 и YAML, выдаёт типы и типизированные функции поверх стандартного Fetch API без runtime-зависимостей; его минимальная версия Node — 22.18, а проект использует Node 26.14. Это позволяет сохранить отдельный API-слой как тонкую ручную обёртку над сгенерированным клиентом — например, для общей обработки ошибок и `/api` base URL. [Orval: обзор](https://orval.dev/docs), [установка и требования Node](https://orval.dev/docs/installation), [Fetch-клиент](https://orval.dev/docs/guides/fetch)

Если нужен **только типовой контракт**, а транспорт останется полностью ручным, Hey API позволяет включить только TypeScript-плагин. Но сам проект обозначен как находящийся в начальной разработке и рекомендует фиксировать точную версию. [Hey API: TypeScript-плагин](https://heyapi.dev/docs/openapi/typescript/plugins/typescript), [версионирование](https://heyapi.dev/docs/openapi/typescript/get-started#versioning)

Не стоит начинать новое внедрение с `openapi-typescript`: хотя он подходит функционально и генерирует только типы, его мейнтейнер объявил проект в режиме поддержки без дальнейших обновлений, в том числе security updates. [Объявление мейнтейнера](https://github.com/openapi-ts/openapi-typescript/issues/2874)

## Контекст репозитория

- [`main.tsp`](../../main.tsp) — редактируемый источник контракта; TypeSpec выводит OpenAPI 3.0.0 в [`tsp-output/@typespec/openapi3/openapi.yaml`](../../tsp-output/@typespec/openapi3/openapi.yaml). В `README.md` указано, что YAML — производный артефакт, вручную его не редактировать. [README: API-контракт](../../README.md#api-контракт), [вывод TypeSpec](../../tspconfig.yaml)
- Корневой [`package.json`](../../package.json) задаёт npm workspaces `apps/*`, единый lockfile и корневую команду `check`. Сейчас `check:openapi` компилирует TypeSpec и проверяет чистоту `tsp-output`; CI устанавливает зависимости через `npm ci` и запускает `mise run check`. [package.json](../../package.json), [CI workflow](../../.github/workflows/ci.yml)
- `apps/web` уже использует TypeScript и Vite; `build` сначала выполняет `tsc -b`, а отдельного HTTP-клиента или библиотеки запросов пока нет. [apps/web/package.json](../../apps/web/package.json)

## Сравнение

| Инструмент | Возможности и совместимость | Плюсы для этого репозитория | Ограничения |
|---|---|---|---|
| **Orval (`fetch`)** | Генерирует клиент и модели из OpenAPI v3; вход может быть YAML/JSON. Fetch-генератор создаёт типизированные функции на браузерном Fetch API без runtime-зависимостей; Node.js 22.18+ для Orval 8. [Обзор](https://orval.dev/docs), [входные данные](https://orval.dev/docs/reference/configuration/input), [Fetch](https://orval.dev/docs/guides/fetch), [установка](https://orval.dev/docs/installation) | Наиболее готовый вариант, если хочется получать не только типы, но и операции клиента. Node 26 подходит; `fetch` позволяет не добавлять Axios или React Query. Конфигурация поддерживает отдельный путь для моделей и выходных файлов. | Генерирует больше кода, чем типовой файл. Оставить прикладную обёртку для принятой в проекте обработки ошибок. Добавить Orval как корневую dev-зависимость и фиксировать версию генератора. |
| **Hey API (`@hey-api/openapi-ts`)** | Принимает OpenAPI-спецификации; Node.js 22+; плагины позволяют генерировать только TypeScript-типы либо дополнительно SDK. TypeScript-плагин генерирует `types.gen.ts`; по умолчанию типы не влияют на runtime/bundle, если не включать runtime enums. [Get Started](https://heyapi.dev/docs/openapi/typescript/get-started), [TypeScript-плагин](https://heyapi.dev/docs/openapi/typescript/plugins/typescript), [конфигурация входа](https://heyapi.dev/docs/openapi/typescript/configuration/input) | Самый точный вариант, если задача — только производные типы и хочется оставить весь API-слой ручным. Совместим с локальным YAML и Node 26. | Документация помечает пакет как *initial development* и рекомендует точный pin версии. Если выбирать его, это осознанный компромисс в стабильности инструмента. [Get Started: Versioning](https://heyapi.dev/docs/openapi/typescript/get-started#versioning) |
| **openapi-typescript** | Type-only генерация из OpenAPI 3.0/3.1; работает с YAML/JSON и Node.js. [Документация](https://openapi-ts.dev/introduction) | Простая и компактная модель: декларации без runtime-клиента. | **Не рекомендовать для нового внедрения:** объявлен режим поддержки без обновлений и исправлений безопасности с 19 сентября 2026 года. [Объявление](https://github.com/openapi-ts/openapi-typescript/issues/2874) |
| **OpenAPI Generator (`typescript-fetch`)** | Генератор TypeScript-клиента на Fetch API, обозначен как stable. [Документация генератора](https://openapi-generator.tech/docs/generators/typescript-fetch/) | Подходит, если нужен более универсальный генератор и важны его настройки/экосистема. | npm CLI является обёрткой над JAR; для запуска потребуется Java. Это добавляет среду выполнения и настройку CI, хотя текущий workflow проекта настраивает Node через mise. Сложнее, чем необходимо для небольшого фронтенда. [Установка CLI](https://openapi-generator.tech/docs/installation/) |

## Встраивание в текущие npm/CI-процессы

1. Генерировать только из проверенного локального `tsp-output/@typespec/openapi3/openapi.yaml`, не из удалённого сервера. Это сохраняет цепочку истины `main.tsp` → OpenAPI → TypeScript и не добавляет сетевой шаг в CI.
2. Если выбран Orval, добавить его как корневую dev-зависимость с точной версией и корневой npm-командой генерации. Конфигурацию направить на YAML и сохранить результат, например, в `apps/web/src/api/generated/`; не редактировать этот каталог вручную. npm workspaces управляются из корневого package, поэтому отдельный workspace или второй lockfile не нужны. [npm workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces)
3. Включить генерацию в `mise run check`, после уже существующей проверки свежести OpenAPI. После генерации проверять чистоту и `tsp-output`, и каталога с клиентом. Использовать `git status --porcelain`/`git status --short` по обоим путям, как уже сделано для OpenAPI: одна лишь проверка `git diff` не обнаружит новые неотслеживаемые generated-файлы.
4. Команда сборки веба уже запускает TypeScript compiler (`tsc -b`), поэтому включённые в `apps/web/src` декларации/клиент будут проверяться существующей typecheck/build-цепочкой. Не требуется Vite-плагин: генерация как отдельная локальная npm-команда легче воспроизводится в CI.
5. Не считать сгенерированные типы runtime-валидацией: они помогают TypeScript проверять вызовы на этапе разработки/сборки; проверка фактического JSON-ответа во время выполнения — отдельное решение.

## Рекомендация для карты

Зафиксировать Orval `fetch` как рекомендуемый генератор типизированного клиента, сохранив ручной API-слой приложения для адаптации ошибок и конфигурации base URL. Если решение карты потребует строго только декларации типов и никакого генерируемого транспорта, рассмотреть Hey API с одним TypeScript-плагином, явно принимая необходимость точного pin версии и статус начальной разработки. В обоих случаях единственный редактируемый источник остаётся `main.tsp`; YAML и TypeScript — проверяемые производные артефакты.
