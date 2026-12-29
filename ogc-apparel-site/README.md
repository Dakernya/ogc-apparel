# OGC apparel orders

Static site (`src/`) plus Azure Functions (`api/`) that emails each order as a PDF to 3dudques@gmail.com.

## 1. Gmail app password
Turn on 2-Step Verification for the sending Gmail account, then create an app password (Google Account > Security > App passwords).

## 2. Push to GitHub
Upload the contents of this folder to the root of a new repository.

## 3. Create the Azure Static Web App
Azure portal > Create > Static Web App > connect the GitHub repo.
- Build preset: Custom
- App location: `src`
- API location: `api`
- Output location: leave blank

## 4. Add settings
Static Web App > Environment variables:
- `GMAIL_USER`: 3dudques@gmail.com
- `GMAIL_APP_PASSWORD`: the app password (never commit it)

## 5. Test
Place a test order on your azurestaticapps.net link and check the inbox (and spam).

Prices and items are in `api/src/catalog.js`.
