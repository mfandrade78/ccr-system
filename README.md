# ccr-system

Sistema de diário escolar do Colégio Cristo Redentor.

## Acessar

Depois que o GitHub Pages concluir a publicação, o diário estará disponível em:

https://mfandrade78.github.io/ccr-system/

## Publicação no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` publica automaticamente o conteúdo da pasta `diario` quando há um push para `main`. Para a primeira publicação:

1. Abra **Settings → Pages** no repositório.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Envie as alterações para a branch `main` e acompanhe **Actions → Deploy diário to GitHub Pages** até o deploy terminar.

Também é possível iniciar o workflow manualmente pela aba **Actions**.

## Dados

O diário funciona como aplicação estática, sem servidor ou conta de usuário. Os dados são guardados no armazenamento local do navegador e não são sincronizados entre computadores ou navegadores. Para transferi-los, use os recursos de backup e restauração disponíveis no aplicativo.
