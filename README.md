# ccr-system

Sistema de diário escolar do Colégio Cristo Redentor.

## Acessar

O diário está disponível em:

https://mfandrade78.github.io/ccr-system/

## Publicação no GitHub Pages

Com a fonte **Deploy from a branch** configurada para `main` e a pasta `/ (root)`, o `index.html` da raiz redireciona para o sistema em `diario/`.

Como alternativa, o workflow `.github/workflows/deploy-pages.yml` publica diretamente o conteúdo da pasta `diario` quando a fonte estiver configurada como **GitHub Actions**. Para usar essa alternativa:

1. Abra **Settings → Pages** no repositório.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Envie as alterações para a branch `main` e acompanhe **Actions → Deploy GitHub Pages** até o deploy terminar.

Também é possível iniciar o workflow manualmente pela aba **Actions**.

## Dados

O diário funciona como aplicação estática, sem servidor ou conta de usuário. Os dados são guardados no armazenamento local do navegador e não são sincronizados entre computadores ou navegadores. Para transferi-los, use os recursos de backup e restauração disponíveis no aplicativo.

O diário reúne **Lançamento**, **Conteúdo ministrado**, **Frequência** e **Canhoto** em uma única página. Clique no título de cada seção para expandir ou recolher seu conteúdo; é possível manter várias seções abertas. O menu **Exportar** permite imprimir as seções ou exportar uma planilha Excel editável com uma aba por seção, para a turma e o bimestre selecionados.

O lançamento reúne notas, datas do bimestre, aulas previstas e resumo de faltas e frequência anual. Em **Frequência**, cada aluno começa como presente; clique no marcador para alternar entre presença e falta. As seções redundantes de rendimento e aproveitamento foram removidas.
