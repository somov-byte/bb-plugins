# BB Plugins

Независимые плагины для BB. Каждый плагин находится в своей папке, имеет
собственную версию и выпускается отдельно от остальных.

## Плагины

- [Quota Board · Лимиты аккаунтов](plugins/quota-board/README.md) (`quota-board`) —
  остатки лимитов Claude Code и Codex по аккаунтам, время до сброса и выбор Account Pooler.
- [Text Size · Размер текста](plugins/comfortable-type/README.md) (`comfortable-type`) —
  отдельные размеры списка чатов, сообщений и кода, ширина переписки и три пресета.
  [Страница в маркетплейсе BB](https://getbb.app/marketplace/comfortable-type).

Индекс коллекции: [.bb/plugins.json](.bb/plugins.json).

## Установка

Установить выбранный плагин из ветки `main` можно командой:

```sh
bb plugin install git:https://github.com/somov-byte/bb-plugins.git@main --plugin comfortable-type
```

При локальной разработке из корня этой коллекции:

```sh
bb plugin install path:. --plugin comfortable-type --yes
```

Установка включает только выбранный плагин. Остальные плагины коллекции
автоматически не устанавливаются.

## Добавить новый плагин

Создать папку `plugins/<имя>` с собственным `package.json`, добавить её в
`.bb/plugins.json` и описать в этом README. Проверки и сборка выполняются в
папке конкретного плагина. Релизные теги независимы:
`comfortable-type/v0.2.0`, `<другой-плагин>/v1.0.0`.

Порядок выпуска — [PUBLISHING.md](PUBLISHING.md).
