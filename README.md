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

## Autenticação e dados

O sistema foi preparado para autenticação Google com Firebase Authentication, dados no Cloud Firestore e regras de acesso aplicadas no próprio banco. O site continua estático no GitHub Pages. Até que o projeto Firebase, os perfis e as regras sejam configurados, o diário permanece bloqueado; não existe modo de contorno local.

Esta versão não ativa faturamento, Cloud Run, Cloud Functions ou qualquer serviço pago. Use o plano Firebase Spark e não associe uma conta de faturamento. O Firestore tem cotas gratuitas sujeitas aos limites atuais do Google; excedê-las pode impedir operações até que a cota seja renovada ou o responsável decida mudar o plano.

Os dados existentes no `localStorage` dos navegadores não são lidos nem enviados automaticamente. Preserve esses navegadores e backups; uma migração deve ser planejada e iniciada explicitamente pela escola. Depois da configuração, novos lançamentos serão armazenados na nuvem. A secretaria pode consultar os diários e a última atividade de cada conta. Esse registro é sobrescrito no próximo acesso/alteração; contém conta, turma, horário e tipo/caminho do campo, não os valores das notas. Não é um histórico ilimitado. A interface informa os professores sobre esse registro.

### Configuração inicial (sem ativar faturamento)

1. A escola cria um projeto Firebase no plano **Spark**. Não associe faturamento nem altere para **Blaze**.
2. Em **Authentication → Sign-in method**, habilite o provedor **Google**. Em **Settings → Authorized domains**, autorize `mfandrade78.github.io` e os domínios usados para teste.
3. Crie o banco **Cloud Firestore**. Escolha com cuidado a região do banco (não é simples alterá-la depois). Publique as regras de [`diario/firestore.rules`](./diario/firestore.rules) pela aba **Rules** antes de usar a aplicação.
4. Copie os valores da configuração do app Web Firebase para [`diario/js/firebase-config.js`](./diario/js/firebase-config.js). A configuração web é pública por natureza; nunca coloque chaves privadas de conta de serviço ou senhas nesse repositório.
5. A escola cria e administra as contas Google. Cada conta deve entrar uma vez no site para aparecer em **Authentication → Users**. Copie o UID de cada conta.
6. Na coleção `perfis` do Firestore, crie um documento por conta, usando o UID como ID. Campos:
   - secretaria: `email` (igual ao da conta, em minúsculas), `role: "admin"`, `active: true`, `classIds: []`;
   - professor: `email`, `role: "professor"`, `active: true`, `classIds: ["ID_DA_TURMA"]`.
7. IDs válidos: `infantil-i`, `infantil-ii`, `infantil-iii`, `infantil-iv` e as strings `"1"` até `"9"`. Cada perfil de professor deve ter exatamente uma turma. O perfil da secretaria tem acesso a todas.
8. Faça login e valide os acessos com contas de teste antes de publicar para a comunidade escolar: sem perfil não há acesso; professor só lê/grava sua turma e não consulta atividades de outros; secretaria consulta todas as turmas e atividades.

Mapeie `professor_nivel1` a `professor_nivel4` para `infantil-i` a `infantil-iv`, respectivamente. `professor_1ano` a `professor_9ano` correspondem às strings `"1"` a `"9"`. O e-mail gravado no perfil deve ser o endereço completo da conta.

Os perfis só podem ser alterados no Firebase Console por uma pessoa administradora do projeto; clientes não podem conceder a si mesmos acesso. Se o perfil ainda não estiver cadastrado, o site informa que a conta está pendente. A secretaria também deve definir os procedimentos de proteção, retenção e acesso aos dados escolares conforme as políticas da instituição.

O app usa o Firebase JavaScript SDK pelo CDN oficial do Google. O identificador de projeto e a configuração web não substituem regras de banco: a segurança depende das regras Firestore publicadas.

### Modo de apresentação

Enquanto `firebase-config.js` estiver sem configuração, a página oferece entrada demonstrativa como professor (selecionando uma turma) ou secretaria (todas as turmas). Os nomes e lançamentos são fictícios. Alterações ficam apenas neste navegador, em uma chave de armazenamento separada dos dados antigos; não são sincronizadas nem protegidas por autenticação. **Não use esse modo com dados reais de alunos.** O botão **Limpar dados de demonstração** apaga somente esse conjunto fictício. Assim que a configuração Firebase for preenchida, os botões de demonstração desaparecem e o login volta a ser obrigatório.

## Funcionalidades

O diário reúne **Lançamento**, **Conteúdo ministrado**, **Frequência** e **Canhoto** em uma única página. Clique no título de cada seção para expandir ou recolher seu conteúdo; é possível manter várias seções abertas. O menu **Exportar** permite imprimir as seções ou exportar uma planilha Excel editável com uma aba por seção, para a turma e o bimestre selecionados.

O lançamento reúne notas, datas do bimestre, aulas previstas e resumo de faltas e frequência anual. Em **Frequência**, cada aluno começa como presente; clique no marcador para alternar entre presença e falta. As seções redundantes de rendimento e aproveitamento foram removidas.

Na visão da secretaria, selecione um professor em **Atividades dos usuários** para carregar o diário da turma vinculada ao perfil. O diário abre em modo somente leitura e pode ser fechado para voltar à visão geral. A seleção de professores usa os perfis ativos cadastrados no Firebase; contas sem atividade também aparecem identificadas como ainda sem atividade.

As opções **PDF** e **XLSX** exportam somente **Lançamento**, **Conteúdo ministrado**, **Frequência** e **Canhoto**. A planilha contém uma aba por seção, replica a identidade visual e mantém fórmulas para médias, frequência e resumo anual; datas e quantidades de aulas são vinculadas entre as abas.
