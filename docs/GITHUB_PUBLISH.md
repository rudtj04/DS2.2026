# GitHub repository update (Windows PowerShell)

This project is published at:

- https://github.com/rudtj04/DS2.2026
- Default branch: main

## Clone the repository

~~~powershell
git clone https://github.com/rudtj04/DS2.2026.git
cd DS2.2026
~~~

If the repository is already cloned, move to that folder and pull the latest changes:

~~~powershell
git pull origin main
~~~

## Copy updated source

Extract the final source archive and copy the contents inside the paperagent-web folder into the repository root, preserving the folder structure.

The repository root should contain app, components, lib, db, docs, package.json, and README.md. Do not place the paperagent-web folder one level deeper inside the repository.

## Review and push changes

~~~powershell
git status
git add .
git status
git commit -m "Update PaperAgent source and documentation"
git push origin main
~~~

Before committing, confirm that .env.local, database passwords, API keys, and n8n credentials are not included.

## Security

- Store real connection details only in .env.local.
- .env.local is excluded by .gitignore; .env.example contains placeholders only.
- Do not commit node_modules, .next, or *.tsbuildinfo.
- This version has no login or authorization layer. Do not deploy it publicly on the internet.
