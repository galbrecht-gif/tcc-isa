# Sistema de Controle Digital de Entrada Atrasada e Saída Antecipada - SENAI

Aplicação full stack (Node.js/Express + SQLite/PostgreSQL/Knex + React/Vite) para registrar entradas atrasadas e autorizar saídas antecipadas.

## Executar

Pré-requisito: Node.js 20 ou 22 LTS.

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run setup               # migrations (preserva os dados existentes)
npm run seed                # opcional: dados de exemplo; apaga os dados do banco local
npm run dev                 # API em http://localhost:3001

cd ../frontend
npm install
npm run dev                 # http://localhost:5173 (proxy /api -> 3001)
```

Testes do backend (fluxos completos, banco temporário): `cd backend && npm test`.

## Login

- **Cadastro e login de aluno**: qualquer pessoa pode criar uma conta de aluno com um e-mail válido, informando nome, nascimento, turma e senha. O cadastro não confirma a propriedade do e-mail: isso permite que terceiros usem endereços de outras pessoas e representa um risco antes da implantação. E-mails pré-autorizados para perfis de equipe não podem ser usados nesse cadastro público. Menores também informam um responsável. A recuperação de senha exige um código enviado ao e-mail cadastrado.
- **Login por e-mail e senha**: encaminha cada conta ao perfil salvo no cadastro. Os atalhos de **Entrar com Google** permitem selecionar Aluno, Gestor, Professor ou Portaria, e o servidor verifica se a conta está autorizada para o perfil.
- **Acesso com mais de um perfil**: use o atalho Google da área desejada; a conta precisa estar cadastrada e autorizada para aquele perfil.
- **Primeiro acesso com mais de um perfil**: se o e-mail autorizado ainda não tiver cadastro, o login Google normalmente encaminha para completar os dados de aluno antes de abrir o perfil escolhido. A conta deve permanecer ativa.
- **Acesso direto autorizado**: `g.albrecht@aluno.senai.br` entra diretamente no perfil escolhido após a confirmação do e-mail pelo Google. Se a conta for criada no primeiro acesso, a gestão deve completar os dados escolares antes de ela solicitar saídas como aluno.
- **Criação de usuários**: em **Gerenciar Usuários**, o gestor pode cadastrar aluno, professor, gestor ou portaria com nome, e-mail e senha temporária individual. Alunos também precisam de data de nascimento, turma e, quando menores, responsável. A troca da senha é obrigatória no primeiro acesso; quem entrar pelo Google com e-mail verificado pode definir a nova senha sem informar a temporária. Ao alterar o e-mail ou perfil, o gestor deve definir nova senha temporária. A lista adicional de e-mails autorizados a alternar entre todos os perfis fica na variável privada `ACESSO_COMPLETO_EMAILS`, separada por vírgulas, no ambiente da hospedagem; não inclua os endereços no repositório.
- **Redefinição em massa**: `npm run redefinir-senhas-existentes --prefix backend` substitui as senhas de todos os alunos, professores, gestores e usuários da portaria existentes, inclusive inativos, encerra as sessões e exige troca no próximo acesso. Responsáveis não são alterados; cadastros futuros continuam com senha individual. É necessário definir `SENHA_TEMPORARIA_TODOS` e `CONFIRMAR_REDEFINICAO_TODOS=SIM` no ambiente do comando. Execute uma única vez, somente após verificar o banco e ter backup. Uma senha compartilhada permite que qualquer pessoa que a conheça assuma outras contas, inclusive de gestor; prefira senhas individuais.
- **Contas privilegiadas anteriores**: alunos com e-mail pré-autorizado e senha criada pelo cadastro público antigo devem entrar pelo Google com e-mail verificado ou recuperar a senha por código. A atualização encerra as sessões anteriores.
- **Modo demo** (`DEMO_MODE=true`): botões de atalho no login; o aluno pode ser escolhido na lista (maior/menor calculado na hora). Desativado automaticamente com `NODE_ENV=production`.
- **Responsável**: acessa `/responsavel/validar` com protocolo + código de 6 dígitos (15 minutos, uso único, 5 tentativas). Ao autorizar, pode registrar uma observação opcional sobre como o aluno sairá. Cada aluno pode ter até 3 responsáveis vinculados, que recebem o código por e-mail.

## Solicitações de saída

Assim que o aluno solicita uma saída, gestor, professor da turma e portaria podem consultar a solicitação e registrar ciência em qualquer ordem. Somente o gestor pode negar, informando uma justificativa. A saída é liberada quando as três ciências forem registradas; para menores, também é necessária a autorização do responsável. O horário de saída é registrado no momento da última confirmação necessária. Registros anteriores já liberados permanecem liberados.

## Dados do seed

Gestor, professor, portaria, turma DEV 2 e 5 alunos com responsáveis, conforme a especificação. Os e-mails dos alunos não foram informados; foram usados placeholders (`*.@aluno.senai.br`) em [backend/database/seed.js](backend/database/seed.js) - altere-os em "Gerenciar Usuários" para os e-mails Google reais. A idade nunca é armazenada: é calculada a partir de `data_nascimento` em `America/Sao_Paulo` (Thaina passa a ser maior de idade em 12/11/2026 sem intervenção).

## E-mail

Com `SMTP_HOST` configurado, envia via Nodemailer. A recuperação de senha exige entrega SMTP confirmada; se o serviço estiver ausente ou falhar, a API informa que o código não foi enviado e não deixa um código inutilizável ativo. O cadastro de aluno não depende de e-mail. Outros e-mails podem usar o fallback de demonstração em desenvolvimento (console e `emails_log`). Em produção, SMTP é obrigatório.

## Estrutura

Segue a estrutura solicitada (`backend/src/{config,controllers,middlewares,models,routes,services}`, `backend/database/{migrations,seed.js}`, `frontend/src/...`). Estilização com CSS global institucional (`frontend/src/index.css`) e ícones `lucide-react`.

## Banco

Acesso via Knex. SQLite e usado localmente; em producao configure PostgreSQL com `DB_CLIENT=pg` e `DATABASE_URL` (opcionalmente `DB_SSL=true`), ou MySQL com `DB_CLIENT=mysql2` e `DB_*`. Producao recusa SQLite para evitar perda de dados em disco efemero. `npm run setup` aplica somente migrations; `npm run seed` e destrutivo e bloqueado em producao, a menos que `ALLOW_DESTRUCTIVE_SEED=true` seja configurado explicitamente. Auditoria em `logs_sistema` (usuário, ação, dados anteriores/novos, IP, timestamp). Isolamento por perfil aplicado nas queries ([escopo.js](backend/src/models/escopo.js)): aluno vê só o próprio histórico, responsável só dependentes (e nunca entradas atrasadas), professor só suas turmas.

### Supabase e deploy da API

O Supabase fornece o PostgreSQL; a API continua sendo executada no serviço onde já está hospedada. Para conectar:

1. Crie um projeto no Supabase e aguarde o banco ficar disponível.
2. No painel do projeto, abra **Connect** e escolha **Session pooler**. Copie a URI PostgreSQL mostrada ali (não use a chave `anon` nem `service_role`).
3. Nas variáveis de ambiente da hospedagem da API, configure `DB_CLIENT=pg` e `DATABASE_URL` com essa URI. Mantenha a URI em segredo; se a senha tiver caracteres especiais, use a URI fornecida pelo Supabase ou codifique-os conforme URL encoding.
4. Configure também os segredos e endereços de produção listados em `backend/.env.example` (Google OAuth e SMTP). Defina `ACESSO_COMPLETO_EMAILS` como uma lista separada por vírgulas no ambiente privado da hospedagem. A URL de callback OAuth deve ser `https://SEU-DOMINIO-DA-API/api/auth/google/callback`; em `FRONTEND_URL`, informe a origem pública do site.
5. Publique a API usando `npm start --prefix backend` como comando de inicialização. O script executa as migrations pendentes antes de iniciar a API, criando/atualizando tabelas sem apagar registros. Confirme a conexão abrindo `https://SEU-DOMINIO-DA-API/api/health`, que deve responder `{"ok":true,"database":"connected"}`.
6. Cadastre o primeiro gestor com o comando `npm run criar-gestor-inicial --prefix backend`, definindo temporariamente `GESTOR_NOME`, `GESTOR_EMAIL` e `GESTOR_SENHA_TEMPORARIA` no ambiente da hospedagem. O e-mail precisa estar autorizado para Gestor em `backend/src/config/equipePermitida.js`; o comando só funciona se ainda não existir nenhum gestor.
7. Preferencialmente, cadastre cada integrante no painel do gestor com senha temporária individual. O comando `npm run definir-senha-equipe --prefix backend` continua disponível para provisionar as contas pré-autorizadas com `EQUIPE_SENHA_TEMPORARIA`, mas usa a mesma senha para todas e redefine as contas existentes. Se necessário, execute-o apenas no banco correto e não o inclua no deploy. Não execute `npm run seed` no banco real: ele apaga os registros antes de recriá-los.

Se estiver usando o Blueprint deste repositório, o `render.yaml` pede `DATABASE_URL` como variável secreta e inicia a API com `npm start --prefix backend`, que aplica as migrations sem seed. Se a API estiver em outra hospedagem, configure as mesmas variáveis e use o mesmo comando de inicialização. O plano gratuito do Supabase pode pausar projetos inativos e não inclui backups automáticos; confirme as condições atuais do plano antes de colocar dados reais de alunos.
