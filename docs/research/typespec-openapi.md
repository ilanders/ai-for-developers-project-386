# TypeSpec и генерация OpenAPI

Исследование для тикета [Исследовать TypeSpec и генерацию OpenAPI](https://github.com/ilanders/ai-for-developers-project-386/issues/8) в рамках родительской карты [Календарь звонков: спецификация и API-контракт](https://github.com/ilanders/ai-for-developers-project-386/issues/3), вход данных для решения [Выбрать структуру TypeSpec-проекта](https://github.com/ilanders/ai-for-developers-project-386/issues/10).

Дата проверки npm registry и официальной документации: **2026-12-06**. Ниже отдельно приведены проверенные факты, локальные наблюдения, рекомендации и ещё не решённые продуктовые вопросы. Примеры кода демонстрируют синтаксис и **не являются проектом API календаря**.

## 1. Проверенные официальные факты

### 1.1. Актуальные пакеты и их роли

Версии получены из endpoint'ов `latest` официального npm registry; все пять пакетов декларируют `engines.node: ">=22.0.0"`. Закреплённый в репозитории Node 26.14.0 этому условию соответствует.

| Пакет                | `latest` на дату проверки | Роль и необходимость                                                                                                                                                                                                                                                                                                                                                                     | Первичные источники                                                                                                                                                                                                                 |
| -------------------- | ------------------------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@typespec/compiler` |                **1.18.0** | Компилятор, стандартная библиотека и исполняемые файлы `tsp`/`tsp-server`. Нужен для компиляции; в проекте предпочтительна локальная, а не глобальная установка.                                                                                                                                                                                                                         | [npm metadata](https://registry.npmjs.org/@typespec%2Fcompiler/latest), [установка и `tsp compile .`](https://typespec.io/docs/), [CLI](https://typespec.io/docs/handbook/cli/)                                                     |
| `@typespec/http`     |                **1.18.0** | HTTP protocol binding: `@route`, HTTP-методы, `@path`, `@query`, `@body`, `@statusCode`, стандартные response-модели. Нужен для описываемого HTTP API. Имеет peer `@typespec/compiler: ^1.18.0`.                                                                                                                                                                                         | [npm metadata](https://registry.npmjs.org/@typespec%2Fhttp/latest), [HTTP reference](https://typespec.io/docs/libraries/http/reference/), [операции](https://typespec.io/docs/libraries/http/operations/)                           |
| `@typespec/openapi3` |                **1.18.0** | Эмиттер OpenAPI 3, а также конвертер OpenAPI 3 в TypeSpec. Нужен для получения `openapi.yaml`. По умолчанию эмитит OpenAPI **3.0.0**, YAML и LF; доступные версии в текущем reference — 3.0.0, 3.1.0, 3.2.0.                                                                                                                                                                             | [npm metadata](https://registry.npmjs.org/@typespec%2Fopenapi3/latest), [overview](https://typespec.io/docs/emitters/openapi3/reference/), [emitter options](https://typespec.io/docs/emitters/openapi3/reference/emitter/)         |
| `@typespec/rest`     |                **0.88.0** | Необязательный, отмеченный в документации как preview слой resource-oriented REST: `@resource`, `@autoRoute`, готовые resource interfaces и модели. Для явно написанных `@route` + `@get`/`@post` он не нужен. Имеет peer dependencies `@typespec/compiler: ^1.18.0`, `@typespec/http: ^1.18.0`.                                                                                         | [npm metadata](https://registry.npmjs.org/@typespec%2Frest/latest), [REST reference](https://typespec.io/docs/libraries/rest/reference/), [resource routing](https://typespec.io/docs/libraries/rest/resource-routing/)             |
| `@typespec/openapi`  |                **1.18.0** | OpenAPI-специфичные понятия и декораторы: `@operationId`, `@info`, `@extension`, `@externalDocs`, `@defaultResponse`, `@tagMetadata`. Импорт в минимальном `main.tsp` не обязателен. **Но** `@typespec/openapi3@1.18.0` объявляет его обязательной peer dependency `^1.18.0` (в отличие от перечисленных отдельно optional peers), поэтому пакет всё равно участвует в dependency graph. | [npm metadata](https://registry.npmjs.org/@typespec%2Fopenapi/latest), [OpenAPI reference](https://typespec.io/docs/libraries/openapi/reference/), [peer metadata openapi3](https://registry.npmjs.org/@typespec%2Fopenapi3/latest) |

Важно не предполагать одинаковый номер версии у всего scope: у `@typespec/rest` текущий `latest` — 0.88.0, а не 1.18.0. Официальный TypeSpec поддерживает npm 7+ и использует Node package linking; npm сам разрешает peer dependencies ([TypeSpec package manager](https://typespec.io/docs/handbook/package-manager/)).

### 1.2. Минимальная структура и пути генерации

Официальный `Generic REST API` template создаёт `main.tsp`, `tspconfig.yaml`, `package.json` и после `tsp compile .` — `tsp-output/@typespec/openapi3/openapi.yaml` ([Installation](https://typespec.io/docs/), [REST setup](https://typespec.io/docs/getting-started/getting-started-rest/01-setup-basic-syntax/)). Для существующего workspace интерактивный `tsp init` не требуется: достаточно исходника, конфигурации и локальных пакетов.

Минимальная актуальная `tspconfig.yaml`:

```yaml
kind: project
entrypoint: main.tsp
emit:
  - '@typespec/openapi3'
```

`kind: project` обозначает корень TypeSpec-проекта; `entrypoint` используется CLI и IDE. При `kind: project` без `entrypoint` точкой входа по умолчанию всё равно является `main.tsp`, но явное поле делает команду и структуру очевиднее. `emit` перечисляет запускаемые эмиттеры ([Configuration](https://typespec.io/docs/handbook/configuration/configuration/)).

Для одного сервиса без versioning путь по умолчанию складывается так:

- общий `output-dir`: `{project-root}/tsp-output`;
- `emitter-output-dir`: `{output-dir}/@typespec/openapi3`;
- `output-file`: для single service/no versioning — `openapi.yaml`.

Итог: **`tsp-output/@typespec/openapi3/openapi.yaml`**. Это подтверждают и [правила output directory](https://typespec.io/docs/handbook/configuration/configuration/#configuring-output-directory), и [описание `output-file`](https://typespec.io/docs/emitters/openapi3/reference/emitter/#output-file). Нестандартный каталог можно задать через `output-dir`/`emitter-output-dir`, но для минимальной структуры это не нужно.

### 1.3. Синтаксис: модели, операции, маршруты, ошибки, дата и время

`model` задаёт структуру данных; обязательность поля является поведением по умолчанию, `?` делает свойство optional, `Type[]` задаёт массив, а `...Model` копирует свойства другой модели ([Models](https://typespec.io/docs/language-basics/models/)). Операция объявляется через `op`, параметры и union возвращаемых типов описывают варианты ответа ([Operations](https://typespec.io/docs/language-basics/operations/)).

Собранный иллюстративный фрагмент:

```typespec
import "@typespec/http";
using Http;

@service(#{ title: "Example API" })
namespace ExampleService;

model Example {
  id: string;
  @minLength(1)
  name: string;
  startsAt: utcDateTime;
  day: plainDate;
  note?: string;
}

@error
model ExampleError {
  code: string;
  message: string;
}

@route("/examples")
interface Examples {
  @get
  @route("/{id}")
  read(@path id: string):
    | { @statusCode statusCode: 200; @body value: Example; }
    | { @statusCode statusCode: 404; @body error: ExampleError; };

  @post
  create(@body value: Example):
    | { @statusCode statusCode: 201; @body value: Example; }
    | { @statusCode statusCode: 409; @body error: ExampleError; };
}
```

Проверенные правила, на которые опирается пример:

- `import "@typespec/http"; using Http;` подключает HTTP-библиотеку; импорт OpenAPI-эмиттера в `main.tsp` не нужен для базового описания API ([REST setup](https://typespec.io/docs/getting-started/getting-started-rest/01-setup-basic-syntax/)).
- `@route` можно ставить на операцию, interface или namespace; вложенные маршруты объединяются. `@path`, `@query`, `@header` явно определяют расположение параметров, `@body` — точное тело запроса/ответа ([HTTP operations](https://typespec.io/docs/libraries/http/operations/)).
- HTTP-метод лучше задавать явно через `@get`, `@post` и т. п.; иначе применяется вывод метода по сигнатуре. Операция преобразуется в OpenAPI operation, а `@route` — в path ([OpenAPI emitter](https://typespec.io/docs/emitters/openapi3/openapi/)).
- Несколько ответов записываются union'ом `|`. Числовой literal в свойстве с `@statusCode` фиксирует конкретный статус. `@error` обозначает error model; без явного статуса HTTP-слой относит её к обобщённым `4xx,5xx`, а не выбирает за проект 400, 404, 409 или 422 ([status codes](https://typespec.io/docs/libraries/http/operations/#status-codes), [handling errors](https://typespec.io/docs/getting-started/getting-started-rest/03-handling-errors/)).
- Готовые `OkResponse`, `CreatedResponse`, `NotFoundResponse`, `ConflictResponse` и другие модели есть в `@typespec/http`, но общий error body всё равно нужно определить в контракте, если он требуется продуктом ([HTTP data types](https://typespec.io/docs/libraries/http/reference/data-types/)).

Встроенные типы времени не задают сами по себе прикладную семантику календаря ([Built-in types](https://typespec.io/docs/language-basics/built-in-types/#date-and-time-types)):

| TypeSpec         | Смысл                               | HTTP/OpenAPI по умолчанию                                                                 |
| ---------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| `utcDateTime`    | момент в UTC                        | в JSON — RFC 3339; в OpenAPI — `type: string`, `format: date-time`                        |
| `offsetDateTime` | дата/время с offset                 | в JSON — RFC 3339; в OpenAPI — `string/date-time`                                         |
| `plainDate`      | календарная дата без часового пояса | в OpenAPI — `string/date`                                                                 |
| `plainTime`      | время на часах без часового пояса   | прикладной смысл и wire format нужно выбирать отдельно                                    |
| `duration`       | длительность                        | HTTP default — ISO 8601; `@encode` может задать, например, секунды и целевой числовой тип |

Источники по сериализации: [HTTP encoding](https://typespec.io/docs/libraries/http/encoding/) и [OpenAPI type mapping/encodings](https://typespec.io/docs/emitters/openapi3/openapi/#type-mapping). В HTTP-заголовках `utcDateTime`/`offsetDateTime` по умолчанию кодируются как RFC 7231, поэтому место использования типа тоже важно. Выбор между UTC, offset, локальной датой, ISO 8601 duration и числом минут — решение контракта, а не ограничение TypeSpec.

### 1.4. Воспроизводимость

Официальная страница [TypeSpec Reproducibility](https://typespec.io/docs/handbook/reproducibility/) предписывает коммитить `package-lock.json` и допускает `npm ci` в CI для проверки согласованности manifest и lockfile. Документация npm дополняет это:

- `npm ci` требует существующий lockfile, завершается ошибкой при рассинхронизации с `package.json`, удаляет имеющийся `node_modules` и **не записывает** `package.json` или lockfiles ([npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci));
- lockfile описывает точное dependency tree и предназначен для коммита ([package-lock.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json));
- `--save-exact` сохраняет точную версию без semver range, а `--save-dev` помещает пакет в `devDependencies` ([npm install](https://docs.npmjs.com/cli/v11/commands/npm-install#save-exact));
- workspaces управляются из одного верхнеуровневого root package, а `--workspace` нужен только при адресации конкретного вложенного workspace ([npm workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces)).

Следовательно, точные direct pins не заменяют lockfile: pins фиксируют намерения в manifest, а единый root lockfile фиксирует весь граф, включая peers и транзитивные зависимости. Глобальный `tsp` и незакреплённый `npx`-компилятор добавляли бы второй, неконтролируемый репозиторием источник версии.

## 2. Локальные наблюдения и результаты probe

В исходном worktree до создания этого отчёта:

- `git status --short` был пустым; TypeSpec dependencies/scripts в `package.json` отсутствовали, а поиск `@typespec/` в `package-lock.json` совпадений не дал.
- В `package.json` уже заданы `workspaces: ["apps/*"]`, `packageManager: "npm@11.21.3"` и `engines.node: ">=26.14.0 <27"`; в `mise.toml` закреплены Node `26.14.0` и install task `npm ci`.
- `main.tsp`, `tspconfig.yaml` и сгенерированная спецификация отсутствовали. `.gitignore` не игнорирует `tsp-output/`.
- `.github/workflows/ci.yml` уже выполняет checkout, `jdx/mise-action`, `npm ci`, затем `mise run check`. Отдельной генерации OpenAPI и freshness check пока нет.
- Решение [Выбрать структуру TypeSpec-проекта](https://github.com/ilanders/ai-for-developers-project-386/issues/10) ещё должно выбрать расположение файлов, размещение пакетов, команды генерации/freshness и правила хранения generated files; это не принятые заранее решения.

Дополнительно выполнен изолированный probe во временном каталоге вне репозитория на закреплённых Node.js `26.14.0` и npm `11.21.3`:

1. Установлены только три прямые dev-зависимости: `@typespec/compiler@1.18.0`, `@typespec/http@1.18.0` и `@typespec/openapi3@1.18.0`. `npm ls` подтвердил автоматическую установку обязательного peer `@typespec/openapi@1.18.0`.
2. `npx tsp compile . --warn-as-error` успешно создал OpenAPI `3.0.0` с моделями, routes, ответами `200`/`404`, преобразованиями `utcDateTime → string/date-time` и `plainDate → string/date`.
3. После `npm ci` повторная генерация дала byte-identical YAML: совпали `cmp` и SHA-256.
4. Минимальная конфигурация без path overrides создала именно `tsp-output/@typespec/openapi3/openapi.yaml`.
5. Предложенная ниже проверка `test -z "$(git status --porcelain=v1 -- tsp-output)"` прошла на чистом generated output и обнаружила изменение YAML после изменения модели и повторной генерации.

Probe подтверждает минимальность трёх прямых пакетов и повторяемость output на зафиксированном dependency graph. Он не гарантирует идентичный output между разными версиями зависимостей и не заменяет постоянную проверку в CI.

## 3. Рекомендации для последующего решения (ещё не принятые)

### 3.1. Структура и зависимости

1. Разместить **`main.tsp` и `tspconfig.yaml` в корне** npm workspace: контракт общий для `apps/api` и `apps/web`, а не принадлежит одному приложению. Сохранить стандартный generated path **`tsp-output/@typespec/openapi3/openapi.yaml`**.
2. Поместить инструменты в **root `devDependencies`**, рядом с остальными repository-wide tools, а не в `apps/api`/`apps/web`; использовать единственный root `package-lock.json`.
3. Минимально не импортировать `@typespec/rest` и `@typespec/openapi`. Установить из корня три проверенные direct dependencies (в обычной среде репозитория — через `mise exec --`):

   ```bash
   npm install --save-dev --save-exact \
     @typespec/compiler@1.18.0 \
     @typespec/http@1.18.0 \
     @typespec/openapi3@1.18.0
   ```

   npm 11 автоматически разрешает обязательный peer `@typespec/openapi@1.18.0` и фиксирует его в lockfile; это подтверждено probe. Если `main.tsp` будет напрямую использовать `@operationId`, `@info` или другие decorators из `@typespec/openapi`, добавить этот пакет явной direct dependency с точной версией. `@typespec/rest@0.88.0` добавлять только при сознательном переходе на его resource model.

4. Не запускать `tsp init` в существующем корне и не полагаться на глобальный compiler. Добавить root script:

   ```json
   {
     "scripts": {
       "generate:openapi": "tsp compile . --warn-as-error"
     }
   }
   ```

   `--warn-as-error` рекомендован официальной документацией для CI ([configuration](https://typespec.io/docs/handbook/configuration/configuration/#warn-as-error---treating-warnings-as-errors)).

5. Считать `main.tsp` единственным редактируемым источником контракта. `openapi.yaml` не редактировать вручную; коммитить его вместе с изменениями TypeSpec и lockfile, чтобы спецификацию можно было читать и потреблять без предварительной генерации. Не добавлять `tsp-output/` в `.gitignore`.
6. До появления требований потребителей оставить эмиттерные defaults: OpenAPI 3.0.0, YAML, LF и стандартный output path. Это уменьшает конфигурацию; выбор иной OpenAPI-версии должен быть отдельным обоснованным решением.

### 3.2. Команды и CI freshness check

После реализации решения [Выбрать структуру TypeSpec-проекта](https://github.com/ilanders/ai-for-developers-project-386/issues/10) последовательность для чистого checkout:

```bash
npm ci
npm run generate:openapi
git status --short -- tsp-output
test -z "$(git status --porcelain=v1 -- tsp-output)"
```

Первые две команды устанавливают ровно lockfile graph и заново генерируют спецификацию. Две последние сначала показывают расхождение, затем возвращают ошибку, если генерация изменила/удалила отслеживаемый файл или создала untracked файл в `tsp-output`. Path-scoped check не смешивает generated drift с другими локальными изменениями разработчика; CI стартует из чистого checkout. Формат `--porcelain=v1` предназначен для стабильного машинного разбора и показывает untracked files ([git status](https://git-scm.com/docs/git-status)).

В существующий `.github/workflows/ci.yml` рекомендуется добавить этот шаг **после `npm ci` и до `mise run check`**:

```yaml
- name: Check generated OpenAPI is fresh
  run: |
    npm run generate:openapi
    git status --short -- tsp-output
    test -z "$(git status --porcelain=v1 -- tsp-output)"
```

Альтернатива — вызывать те же команды из root `check`, который уже запускается в CI; не нужно дублировать проверку в обоих местах. В обоих вариантах stale generated file ломает CI, а исправление состоит в изменении `main.tsp`/конфигурации, повторной генерации и коммите результата. Probe выше подтвердил повторяемость на тестовом контракте; регулярная CI-проверка нужна для реального контракта и всех последующих изменений.

## 4. Нерешённые продуктовые решения — не ограничения TypeSpec

TypeSpec предоставляет синтаксис для этих решений, но не выбирает их за проект:

- окончательное размещение файлов, состав direct dependencies и место freshness check остаются для решения [Выбрать структуру TypeSpec-проекта](https://github.com/ilanders/ai-for-developers-project-386/issues/10);
- версия OpenAPI и стратегия versioning API требуют отдельного обоснования;
- конкретные endpoints, модели, ограничения, error bodies/statuses и представления длительности и времени должны следовать продуктовой спецификации;
- правила окна записи, рабочие часы, часовой пояс, сортировка и граничные случаи не определяются выбором TypeSpec-типов.

Эти вопросы не следует скрыто решать выбором пакета, именем модели в примере, `utcDateTime`, `duration`, конкретным `@statusCode` или стандартным response type.
