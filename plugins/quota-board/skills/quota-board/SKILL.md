---
name: quota-board
description: Check whether Quota Board can read BB host and Account Pooler limits and login labels, or explain the panel and its pool selection.
---

Run `bb quota-board check` to report aggregate counts without printing logins. The command reads usage data and does not change routing.

- Compare `poolWithLimits` and `poolLabels` with `pool`. A missing label does not imply missing usage. `poolLastKnown` counts accounts with older readings after a failed update.
- `hosts` counts machines. `hostWithLimits` and `hostLabels` count provider entries across machines.
- `selected` contains provider and account number pairs for new chats. A null value means selection was unavailable. An empty list means there are no marked accounts. Existing chats may use different accounts.

The panel opens from the sidebar footer. Bars show the remaining percentage by default. The time alongside each bar is time until reset. The optional run-out estimate is a separate forecast.
