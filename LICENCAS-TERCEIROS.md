# Inventário de componentes e licenças / Third-party inventory

Este inventário não concede licença ao código autoral do OpenBook. Nenhuma licença autoral foi escolhida sem autorização do titular. A distribuição pública como open source depende dessa escolha e da revisão de procedência e obrigações abaixo.

## Pacotes identificados e incluídos

| Componente | Versão | Licença declarada no pacote | Arquivos originais |
|---|---|---|---|
| hunspell-wasm | 0.3.0 | LGPL-2.0 OR GPL-2.0 OR MPL-1.1 | `resources/app/hunspell-pack/hunspell-wasm/COPYING*` |
| dictionary-pt | 4.0.0 | LGPL-3.0 OR MPL-2.0 | `resources/app/hunspell-pack/dictionary-pt/license` |
| dictionary-en | 4.0.0 | MIT AND BSD | `resources/app/hunspell-pack/dictionary-en/license` |

No ZIP fonte, os mesmos caminhos começam em `app/`. Os pacotes preservam metadados, documentação e arquivos originais. Os hashes dos arquivos TGZ fornecidos estão em `app/hunspell-pack/PACOTES-SHA256.txt`. A presença dos textos de licença não garante, sozinha, cumprimento de todas as obrigações de redistribuição (inclusive código-fonte correspondente, quando exigido).

## Itens legados a verificar antes da publicação

| Componente/base identificada no código | Localização | Pendência |
|---|---|---|
| Electron 22.3.27 (runtime separado) | pasta montada | Preservar LICENSE e LICENSES.chromium.html do runtime original. |
| WordNet / OpenWordNet-PT | renderer/lex_wn.js | Confirmar versões, atribuições e termos exatos da base transformada. |
| FreeDict (atribuído no código/documentação) | renderer/lex_tr.js | Confirmar origem, edição, licença e disponibilização da base correspondente. |
| Dicionário Aberto | renderer/lex_da.js | Confirmar edição, atribuição e licença da base transformada. |
| Bases ortográficas anteriores | renderer/dict_pt.js, dict_en.js, spell-words.js | Confirmar origem e licenças das listas e índices gerados. |
| Tesseract WebAssembly e dados de OCR | renderer/ocr/ | Confirmar versões, origem, avisos e licenças do código compilado e dados. |
| rcedit-x86.exe | ferramentas/ | Confirmar versão e licença do binário distribuído. |
| Dados de emojis | renderer/emoji-data.js | Confirmar procedência e licença. |

Os arquivos legados foram herdados do projeto e o ZIP original não traz informações suficientes para confirmar todos esses itens. Não atribuí licenças presumidas a eles. Antes da publicação, recuperar as fontes utilizadas para gerar essas bases, guardar os avisos e textos integrais exigidos e selecionar uma licença para o código autoral. O runtime antigo também representa um risco de segurança independente da licença.

## HTR (2.8.0 Beta 2)
Modelo PP-OCRv6 Small HTR ONNX — Apache-2.0; ONNX Runtime Web 1.17.3 — MIT. Licenças, origem e hashes em `ocr/htr-pack/`. Antes de publicar, conferir e incluir os avisos de terceiros do runtime, ausentes no pacote npm recebido, além das pendências anteriores.

* QRCode for JavaScript (Kazuhiko Arase, MIT), código vendorizado de qrcode-terminal: `pair-qr-LICENSE.txt`, junto a `pair-qr.js`.

* jsQR 1.4.0 (Cosmo Wolfe e colaboradores, Apache-2.0), https://github.com/cozmo/jsQR. Biblioteca original em `pair-reader.js` e licença `pair-reader-LICENSE.txt`, no diretório do leitor. SHA-256 do pacote npm fornecido: b5299b37917a1fe7a8cab9dd5cc6b8accf82663add80abe5bf7761a921cc6602.
