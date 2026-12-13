# Публикация плагинов

GitHub: `somov-byte/bb-plugins`. Репозиторий публичный, но создание репозитория
само по себе не публикует плагины в маркетплейсе BB.

## Первый плагин

`plugins/comfortable-type`, пакет `bb-plugin-comfortable-type`, версия `0.2.0`.
Первый тег: `comfortable-type/v0.2.0`. Два снимка актуального интерфейса уже
подготовлены в `plugins/comfortable-type/screenshots/`: `overview.png` и
`advanced.png`. Они получены из встроенного браузера BB с масштабом 2×,
без рабочих чатов и данных аккаунта. Пути указаны в `bbMarketplace.screenshots`.

Перед выпуском выполнить в папке плагина:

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
