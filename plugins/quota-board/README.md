# Quota Board · Лимиты аккаунтов

Compare Claude Code and Codex accounts in one resizable panel. Open **Quota Board** at the bottom of the BB sidebar. Requires BB 0.52+ and a signed-in provider that reports usage. Account Pooler is optional. Quota Board works independently of Usage Forecast.

![Quota Board with sample accounts](screenshots/accounts.png)

## Reading the panel

- Bars show the **remaining** percentage. The time on the right counts down to the reset. A dash means the value is unavailable.
- Green means more than 50% remains, yellow means 21–50%, and red means 20% or less. In plugin settings you can switch to forecast colors or show an estimated run-out time. Both use past usage and can change.
- **Pool pick** marks active accounts for new chats when routing is enabled. An existing chat may use a different account. Quota Board does not switch accounts.
- **⚠ with a number** on the Pool tab counts accounts whose sign-in was revoked or expired. Such an account is marked in red. Sign in to it again in Account Pooler. An exhausted limit is not counted: the account returns after the reset.
- Click a provider to collapse its group. You can also sort by login or keep BB’s order. Drag the top right corner for more columns. Use **A−** and **A+** for text size or click the number to reset it.
- The panel uses Russian when the browser language is Russian and English otherwise.

## Как пользоваться

Откройте **Quota Board** внизу боковой панели BB. Выберите компьютер или вкладку «Пул», если включён Account Pooler. Рядом с логином видны остатки лимитов за пять часов и неделю, справа — время до сброса. Метка «Выбран пулом» относится к новым чатам. Значок ⚠ с числом на вкладке «Пул» показывает, сколько аккаунтов выпало: вход отозван или истёк. Такой аккаунт помечен красным, в него нужно войти заново в настройках пула. Исчерпанный лимит сюда не входит.

Нажмите на название провайдера, чтобы свернуть группу. Внизу можно изменить сортировку и размер шрифта. Потяните за правый верхний угол, чтобы расширить карточку. По умолчанию цвет полосы зависит от остатка. В настройках плагина можно включить окраску по прогнозу и предполагаемое время исчерпания лимита.

![Карточка с вымышленными аккаунтами](screenshots/accounts-ru.png)

## Data and diagnostics

Quota Board reads BB usage data and, when available, Account Pooler data. It stores usage history in BB plugin storage and display preferences in the browser. The normal polling interval is two minutes. Use refresh to request an update. **Logins can appear in the panel.** Hide them before sharing a screenshot.

Run `bb quota-board check` to inspect counts and the numbers of selected accounts without printing logins.

## Local development

From this directory, run the following commands.

```sh
npm ci
npm run typecheck
npm test
bb plugin build .
bb plugin publish --check
```

The tests generate `.test-build/preview.html` with fictional accounts. To install from the repository root, run `bb plugin install path:. --plugin quota-board --yes`.

## Credits

[MIT](LICENSE). The modules in `upstream/` come from [Usage Forecast by Alex Ponomar](https://github.com/ponomr/bb-plugin-usage-forecast/tree/a355b99e3aebda323ba93c1b66f3bc6d017d54e8) (v0.4.45). See the [upstream license](upstream/LICENSE) and [notice](upstream/NOTICE) for credits, including the forecast logic adapted from Anant Raghunath’s work.
