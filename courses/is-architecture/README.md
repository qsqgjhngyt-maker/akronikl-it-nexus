# Архитектура информационных систем

Модуль «От требований к архитектуре» посвящён учебному сервису заявок мастерской. Сначала вы определите границу системы, затем распределите ответственность и проверите, выполняются ли требования при сбое. Для работы достаточно текстового редактора. Схемы можно открыть в редакторе с поддержкой Mermaid или перечитать по таблицам связей в уроках.

| Тема | Редакции |
| --- | --- |
| Кто и зачем обращается к системе | [RU](lessons/system-context.ru.md) · [EN](lessons/system-context.en.md) |
| Кому поручить запись, хранение и уведомление | [RU](lessons/container-responsibilities.ru.md) · [EN](lessons/container-responsibilities.en.md) |
| Как обосновать решение и проверить сбой | [RU](lessons/adr-evidence.ru.md) · [EN](lessons/adr-evidence.en.md) |

Начните с [условия проекта](workshop-case.ru.md). Для лабораторной работы скопируйте [редактируемый шаблон](artifacts/portfolio-template.ru.md). После своей попытки раскройте эталон на странице третьей темы. Сохраните свой вариант вместе с журналом наблюдений.

## English

In *From requirements to architecture*, you will define the boundary of a workshop request service, assign responsibilities and test a design against failure scenarios. A plain text editor is enough. Mermaid diagrams have accompanying relationship tables.

Start with the [project brief](workshop-case.en.md). Copy the [editable template](artifacts/portfolio-template.en.md) for the lab. Find the worked example in the third lesson after your attempt.

## Библиотека · Reading

- Практическое применение контекстной схемы в российских методических рекомендациях «ГосТеха», § 6.2, 2022. Материал на русском, доступ свободный. [Целевая архитектурная схема ИТ-систем домена](https://platform.gov.ru/wp-content/uploads/2022/12/%D0%9C%D0%B5%D1%82%D0%BE%D0%B4%D0%B8%D0%BA%D0%B0_%D0%BF%D1%80%D0%BE%D0%B5%D0%BA%D1%82%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F_%D1%86%D0%B5%D0%BB%D0%B5%D0%B2%D0%BE%D0%B9_%D0%B0%D1%80%D1%85%D0%B8%D1%82%D0%B5%D0%BA%D1%82%D1%83%D1%80%D1%8B_%D0%B4%D0%BE%D0%BC%D0%B5%D0%BD%D0%B0-1.pdf#page=82)
- Саймон Браун объясняет, какие роли, системные границы и внешние связи показать на первом уровне. Simon Brown, free English documentation. [System context diagram](https://c4model.com/diagrams/system-context)
- Сверьте приложения и хранилища второго уровня и проверьте, что стрелки называют действия. Simon Brown, free English documentation. [Container diagram](https://c4model.com/diagrams/container) · [Review checklist](https://c4model.com/diagrams/checklist)
- Майкл Найгард показывает структуру короткой записи об архитектурном решении. Michael Nygard, free English article, 2011. [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
