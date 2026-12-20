# Архитектура информационных систем

Nexus Service Desk начинается с учебного сервиса заявок мастерской. Сначала вы определите границу системы, затем распределите ответственность и проверите, выполняются ли требования при сбое. Для работы достаточно текстового редактора. Схемы можно открыть в редакторе с поддержкой Mermaid или перечитать по таблицам связей в уроках. [Требования, артефакты и проверки](artifacts/workshop-traceability.json)

## Модуль 1 · От требований к архитектуре

| Тема | Редакции |
| --- | --- |
| Кто и зачем обращается к системе | [RU](lessons/system-context.ru.md) · [EN](lessons/system-context.en.md) |
| Кому поручить запись, хранение и уведомление | [RU](lessons/container-responsibilities.ru.md) · [EN](lessons/container-responsibilities.en.md) |
| Как обосновать решение и проверить сбой | [RU](lessons/adr-evidence.ru.md) · [EN](lessons/adr-evidence.en.md) |

Начните с [условия проекта](workshop-case.ru.md). Для лабораторной работы скопируйте [редактируемый шаблон](artifacts/portfolio-template.ru.md). После своей попытки раскройте эталон на странице третьей темы. Сохраните свой вариант вместе с журналом наблюдений.

## English

In *From requirements to architecture*, you will define the boundary of a workshop request service, assign responsibilities and test a design against failure scenarios. A plain text editor is enough. Mermaid diagrams have accompanying relationship tables.

Start with the [project brief](workshop-case.en.md). Copy the [editable template](artifacts/portfolio-template.en.md) for the lab. Find the worked example in the third lesson after your attempt.

## Модуль 2 · Архитектурные стили, декомпозиция и выбор структуры системы

На [примере мастерской](workshop-structure-case.ru.md) сравните три структуры. Составьте карту компонентов и защитите решение на четырёх сценариях. Для работы используйте [шаблон лабораторной](artifacts/structure-lab-template.ru.md).

Compare three structures using the [workshop brief](workshop-structure-case.en.md) and the [lab template](artifacts/structure-lab-template.en.md).

| Тема | Редакции |
| --- | --- |
| Как сравнить структуры одной системы | [RU](lessons/architectural-styles.ru.md) · [EN](lessons/architectural-styles.en.md) |
| Карта компонентов и направления зависимостей | [RU](lessons/component-boundaries.ru.md) · [EN](lessons/component-boundaries.en.md) |
| Как обосновать структуру и проверить границы | [RU](lessons/structure-verification.ru.md) · [EN](lessons/structure-verification.en.md) |

## Модуль 3 · Компоненты, интерфейсы и интеграции

В [проекте мастерской](workshop-interface-case.ru.md) спроектируйте контракт для двух клиентов, проверьте повтор заявки и разберите потерю подтверждения от поставщика. Для работы подготовлены [описание API](artifacts/workshop-interface.openapi.json) и [шаблон лабораторной](artifacts/interface-lab-template.ru.md).

Design a two-client contract using the [workshop brief](workshop-interface-case.en.md), the [API description](artifacts/workshop-interface.openapi.json) and the [lab template](artifacts/interface-lab-template.en.md).

| Тема | Редакции |
| --- | --- |
| Контракты компонентов и границы API | [RU](lessons/interface-contracts.ru.md) · [EN](lessons/interface-contracts.en.md) |
| Что происходит при повторе запроса | [RU](lessons/integration-retries.ru.md) · [EN](lessons/integration-retries.en.md) |
| Как пережить сбой интеграции | [RU](lessons/async-notifications.ru.md) · [EN](lessons/async-notifications.en.md) |

## Модуль 4 · Архитектура данных и согласованность

В [проекте мастерской](workshop-state-case.ru.md) свяжите заявки с оборудованием и участниками, отделите состояние ремонта от отправки и сравните записи после сбоя. Для работы предусмотрен [журнал семи проверок](artifacts/data-lab-template.ru.md). Локальный эталон в конце третьей темы запускается на Node.js 24 с SQLite в памяти и включает образец ADR-003.

Continue with the [data and states brief](workshop-state-case.en.md) and [editable seven-case log](artifacts/data-lab-template.en.md). The worked example in the third lesson includes ADR-003 and runs with Node.js 24 and in-memory SQLite.

| Тема | Редакции |
| --- | --- |
| Как связать заявку, сотрудника и оборудование | [RU](lessons/data-relationships.ru.md) · [EN](lessons/data-relationships.en.md) |
| Как меняется состояние заявки | [RU](lessons/request-lifecycle.ru.md) · [EN](lessons/request-lifecycle.en.md) |
| Как проверить атомарность и устаревшую запись | [RU](lessons/atomic-updates.ru.md) · [EN](lessons/atomic-updates.en.md) |

## Модуль 5 · Качество архитектуры, безопасность, надёжность и наблюдаемость

В [учебном проекте](workshop-quality-case.ru.md) задайте показатель качества, отметьте границы доверия и определите действия при сбое отправки. Скопируйте [заготовку лабораторной](artifacts/quality-lab-template.ru.md) и пройдите шесть сценариев по таблице или на модели Node.js.

Use the [workshop brief](workshop-quality-case.en.md) and the [lab template](artifacts/quality-lab-template.en.md) to check a quality objective, trust boundaries and dispatch failure handling.

| Тема | Редакции |
| --- | --- |
| Как проверить качество архитектуры | [RU](lessons/quality-attributes.ru.md) · [EN](lessons/quality-attributes.en.md) |
| Где проходят границы доверия | [RU](lessons/trust-boundaries.ru.md) · [EN](lessons/trust-boundaries.en.md) |
| Сбой отправки и сигналы для дежурного | [RU](lessons/reliability-observability.ru.md) · [EN](lessons/reliability-observability.en.md) |

## Модуль 6 · Полное архитектурное решение, документация и защита проекта

Выберите [вариант итогового проекта](workshop-defense-case.ru.md), соберите доказательства и подготовьте ответ на изменение условия. Используйте [шаблон защиты](artifacts/defense-lab-template.ru.md). Разобранный пример мастерской открывайте после своей попытки.

Choose [a capstone option](workshop-defense-case.en.md), collect evidence and prepare your response to a change. Use the [defense template](artifacts/defense-lab-template.en.md). Review the worked example after your attempt.

| Тема | Редакции |
| --- | --- |
| Как собрать архитектурный комплект | [RU](lessons/architecture-package.ru.md) · [EN](lessons/architecture-package.en.md) |
| Как проверить архитектуру перед защитой | [RU](lessons/traceability-review.ru.md) · [EN](lessons/traceability-review.en.md) |
| Как защитить решение и ответить на изменение | [RU](lessons/architecture-defense.ru.md) · [EN](lessons/architecture-defense.en.md) |

## Библиотека · Reading

- Практическое применение контекстной схемы в российских методических рекомендациях «ГосТеха», § 6.2, 2022. Материал на русском, доступ свободный. [Целевая архитектурная схема ИТ-систем домена](https://platform.gov.ru/wp-content/uploads/2022/12/%D0%9C%D0%B5%D1%82%D0%BE%D0%B4%D0%B8%D0%BA%D0%B0_%D0%BF%D1%80%D0%BE%D0%B5%D0%BA%D1%82%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F_%D1%86%D0%B5%D0%BB%D0%B5%D0%B2%D0%BE%D0%B9_%D0%B0%D1%80%D1%85%D0%B8%D1%82%D0%B5%D0%BA%D1%82%D1%83%D1%80%D1%8B_%D0%B4%D0%BE%D0%BC%D0%B5%D0%BD%D0%B0-1.pdf#page=82)
- Саймон Браун объясняет, какие роли, системные границы и внешние связи показать на первом уровне. Simon Brown, free English documentation. [System context diagram](https://c4model.com/diagrams/system-context)
- Сверьте приложения и хранилища второго уровня и проверьте, что стрелки называют действия. Simon Brown, free English documentation. [Container diagram](https://c4model.com/diagrams/container) · [Review checklist](https://c4model.com/diagrams/checklist)
- Майкл Найгард показывает структуру короткой записи об архитектурном решении. Michael Nygard, free English article, 2011. [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
