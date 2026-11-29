# A3 - Gestão e Qualidade de Software - Sistema-de-Cadastro-de-Academia

## Inicialização do banco de dados

Antes de rodar o sistema pela primeira vez, é preciso criar o banco SQLite com as tabelas. Há um script para cada sistema operacional, e **ambos devem ser executados a partir da pasta raiz do projeto**.

### Requisito

É necessário ter o cliente de linha de comando `sqlite3` instalado e disponível no `PATH`.

- **Linux (Debian/Ubuntu):** `sudo apt install sqlite3`
- **Windows:** `winget install SQLite.SQLite`

### Linux

```bash
./init_db_linux.sh
```

Se o script não tiver permissão de execução, rode antes `chmod +x init_db_linux.sh`.

### Windows

```bat
init_db_windows.bat
```

### Resultado

O script cria o arquivo `db.db` dentro da pasta `backend/`:

```
backend/db.db
```

Tabelas criadas: `Membros`, `Funcionarios`, `Treinos`, `Pagamentos`, `Historico_Atividades` e `Current_sessions`.

#

## Inicialização do código

#### Acesso
ADM: http://localhost:3000/

Aluno: http://localhost:3000/acesso-aluno

### Frontend
```bash
cd .\frontend\academia-unisul\
npm run dev
```

### Backend
```bash
cd .\backend\
dotnet run
```

## Autenticação e Gestão de Funcionários
 
Este documento descreve, de forma resumida, como funcionam a autenticação dos usuários e o gerenciamento de funcionários no sistema.
 
### Login
 
O login é feito exclusivamente pelo **webapp**, que é o ponto de entrada para a autenticação dos usuários.
 
#### Senha
 
Por questões de segurança, a senha nunca é armazenada em texto puro. Ela é protegida com **hash e salt**, o que dificulta ataques de força bruta e de tabelas pré-computadas.
 
#### Token de sessão
 
- Cada login bem-sucedido gera um **novo token de sessão**.
- O token é usado para identificar o usuário nas requisições seguintes, sem a necessidade de enviar as credenciais novamente.
- Se o token ficar **mais de 8 horas sem ser usado**, ele é invalidado automaticamente.
- Após a invalidação, é necessário **fazer login novamente** para obter um novo token.
### Gestão de funcionários
 
Os provedores do serviço de gerenciamento de academia são responsáveis por manter a base de funcionários, e realizam as seguintes operações **pela API**:
 
- Cadastro de funcionários
- Modificação de dados de funcionários
- Deleção de funcionários
 

