# ILMORA Bot Studio — Bot Draft Validator

[ILMORA](https://ilmora.space) is an early-stage no-code Telegram bot creation and automation project. This repository contains a reusable JavaScript validation component extracted from the ILMORA platform staging Worker (0.9.1-account-staging), not the entire hosted application.

## Features

- Validate Telegram command names, required /start command and duplicate commands.
- Validate message lengths, button labels, command references and HTTPS links.
- Check image metadata, accepted MIME types and media limits.
- Run locally without API keys or dependencies.

The module validates declared metadata only; it does not upload images, verify file contents or run a Telegram bot. The full platform, authentication, billing, databases, secrets and bot runtime are not included.

## Quick start

Requires Node.js 18 or later.

```sh
npm test
````

```js
import { validateDraft, defaultDraftConfig } from './src/draft-validator.mjs';
const draft = { name: 'Example bot', commands: [{ command: 'start', description: 'Start', text: 'Hello!', buttons: [] }], media: [] };
console.log(validateDraft(draft, defaultDraftConfig));
```

The included configuration mirrors the extracted staging validator's preview limits and is not a statement of the current hosted product's plan limits.

## Project status

Early public component. No download, dependency or external contributor metrics have been verified. The code in this repository is available under the [MIT License](LICENSE).

## License

MIT. This license covers the software and associated documentation published in this repository, not separate private ILMORA platform code or the hosted service.

Website: https://ilmora.space
