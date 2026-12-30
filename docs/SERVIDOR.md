# Servidor, contas e visitas

A conta é opcional. Sem ela, o jogo salva só no navegador e nunca fala com o servidor.

## Rodar

Em desenvolvimento, `npm run dev` já inclui a API em `/api`, com um PostgreSQL embutido (PGlite) em `.data/dev`. Ele só abre no primeiro uso.

Em produção, um processo só entrega a API e o jogo montado:

```bash
npm ci
npm run build
npm start          # http://localhost:3000
```

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Endereço do PostgreSQL. Sem ela, usa o banco embutido em `.data/vila`, bom para testar e ruim para muita gente. |
| `PORT` | Porta, 3000 por padrão. |
| `TRUST_PROXY=1` | Só atrás de um proxy que informe `X-Forwarded-For`: o limite de tentativas passa a valer por visitante. |
| `INSECURE_COOKIES=1` | Só para testar sem HTTPS fora de `localhost`. |

As tabelas são criadas e atualizadas sozinhas na partida (`MIGRATIONS` em `server/db.ts`; nunca mude uma migração publicada, acrescente outra). `GET /api/health` responde se o banco está de pé.

Para ir ao ar falta escolher onde hospedar: qualquer lugar que rode Node 22 ou mais novo com HTTPS e tenha um PostgreSQL. Faça cópias do banco: é onde as vilas moram.

## Como a vila sincroniza

1. Toda mudança do jogo é uma regra com nome em `gameplay/perform.ts`. O navegador aplica na hora, sem esperar a rede.
2. `services/Cloud.ts` anota a ação e o instante, e envia em lotes.
3. O servidor repete as mesmas regras sobre a versão dele (`replay`). Ação inválida não muda nada. É a versão do servidor que vale.
4. O navegador manda junto um resumo do que espera. Se bate, o save nem volta pela rede; se não, ele adota o do servidor e reaplica o que ainda não foi enviado.

Detalhes que sustentam isso:

- **Tempo:** o instante da ação só vale entre a última ação aceita e o relógio do servidor. Adiantar o relógio do aparelho não apressa nada, e quem jogou sem internet recebe o tempo que passou de verdade.
- **Repetição:** cada lote tem número. Se a resposta se perder, o mesmo lote é reenviado e não vale duas vezes.
- **Sorteio:** pedidos, peixes e expedições saem de sementes guardadas no save, iguais nos dois lados.
- **Dia:** vira à meia-noite de Brasília para todos (`gameplay/day.ts`), porque navegador e servidor precisam concordar.
- **Dois aparelhos:** as ações dos dois entram em fila na mesma vila. Duas abas no mesmo navegador, não: a última aberta fica com a vila.

## Segurança

- Senha e código de recuperação guardados com scrypt; sessão guardada como resumo, em cookie `HttpOnly` e `SameSite=Lax`.
- Não pedimos e-mail nem nome. Sem e-mail, quem perde a senha usa o código de recuperação, mostrado uma vez.
- Limite de tentativas por nome e por endereço, na memória do processo. Com mais de um processo, cada um conta o seu.
- Pedidos que mudam algo precisam vir da própria página e em JSON. Nomes de outros jogadores são escapados antes de ir para a tela.
- Um amigo vê prédios, enfeites, horta e nível. Moedas, estoque e pedidos nunca saem do servidor.

## O que o servidor não confere

- O progresso trazido de um aparelho sem conta: ele podia ter sido editado antes. Como não há ranking nem troca de moedas entre jogadores, o prejuízo é só de quem edita.
- A habilidade na pesca: o servidor escolhe o peixe e exige o tempo mínimo de uma captura, mas a qualidade vem do navegador.
