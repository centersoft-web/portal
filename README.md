# Portal do Inquilino

Portal estático para GitHub Pages, com três demonstrativos separados: aluguel, condomínio e IPTU.

## Arquivos

- `index.html`: página pública de consulta.
- `admin.html`: editor local que abre, valida e baixa arquivos JSON. Ele não grava no GitHub.
- `assets/style.css`: aparência do portal.
- `assets/app.js`: carregamento, cálculos e tabelas.
- `dados/`: um arquivo JSON para cada inquilino.

## Teste local

Por segurança do navegador, não abra `index.html` apenas com duplo clique. Na pasta do projeto, execute:

```bash
python -m http.server 8000
```

Depois abra no navegador:

`http://localhost:8000/?id=exemplo-a7f3k9`

## Adicionar ou remover inquilinos

Não existe quantidade fixa.

1. Copie `dados/modelo.json` ou abra `admin.html`.
2. Preencha os dados.
3. Salve com um identificador difícil de adivinhar, por exemplo `maria-x8p2q7.json`.
4. O link será `SEU_ENDERECO/?id=maria-x8p2q7`.
5. Para remover um inquilino, exclua o JSON correspondente.

Os totais e o número de pendências são calculados automaticamente. Um lançamento conta como pago somente quando `status` é exatamente `Pago` (maiúsculas/minúsculas não importam).

## Editar pagamentos

Abra o JSON em um editor de texto ou use `admin.html`. Cada lançamento aceita:

```json
{
  "referencia": "Abril",
  "valor": 1500,
  "vencimento": "10/04/2026",
  "dataPagamento": "09/04/2026",
  "status": "Pago"
}
```

Status sugeridos: `Pago`, `Pendente`, `A vencer` e `Atrasado`.

## Publicar no GitHub Pages

1. Crie um repositório e envie o conteúdo desta pasta para a raiz.
2. Nas configurações do repositório, habilite o GitHub Pages para publicar a branch desejada.
3. Compartilhe somente o link individual com `?id=...`.

## Aviso de privacidade

GitHub Pages é hospedagem estática. Se o repositório ou o site for público, os arquivos JSON podem ser acessados por quem descobrir o endereço. O identificador difícil de adivinhar reduz descoberta casual, mas não equivale a login, senha ou controle de acesso. Não publique CPF, telefone, documentos, dados bancários, comprovantes ou outras informações sensíveis. Para autenticação real, use um serviço com back-end e regras de acesso.
