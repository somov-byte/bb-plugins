# Публикация плагинов

GitHub: `somov-byte/bb-plugins`. Репозиторий публичный, но создание репозитория
само по себе не публикует плагины в маркетплейсе BB.

## Первый плагин

`plugins/comfortable-type`, пакет `bb-plugin-comfortable-type`, версия `0.2.0`.
Первый тег: `comfortable-type/v0.2.0`. Перед релизом нужен скриншот актуального
интерфейса без рабочих чатов: PNG/JPEG/WebP, от 1200 px, до 2 МБ.

После добавления снимка в `bbMarketplace.screenshots` выполнить в папке плагина:

```sh
npm run typecheck
bb plugin build .
npm test
bb plugin publish --check
```

Зафиксировать окончательные материалы локальным коммитом и согласовать с
пользователем конкретный публичный релиз и точные удалённые команды.

После подтверждения, из корня коллекции:

```sh
gh repo edit somov-byte/bb-plugins --add-topic bb-plugin
git tag comfortable-type/v0.2.0
git push origin HEAD comfortable-type/v0.2.0
```

Источник в отчёте маркетплейса:
`github:somov-byte/bb-plugins/plugins/comfortable-type`.
Отчёт: https://getbb.app/marketplace/index/v1/report.json.
Статус `listed` с нужной версией подтверждает появление в маркетплейсе.

Для других плагинов использовать собственные папки, версии и теги.
