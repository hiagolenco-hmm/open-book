# OpenBook 2.8.0 Beta 2 — manuscritos

- Reconhecimento local com PP-OCRv6 Small HTR + ONNX Runtime Web 1.17.3, sem API ou CDN. Modelo, codec e WASM incluídos.
- Câmera / Escanear documento → Tipo de texto → Manuscrito (experimental). Escolha bloco de uma coluna ou uma linha. Use Original ou Cinza, recorte e gire conforme necessário. Revise o resultado e insira na página.
- Modelo é multilíngue; o seletor de idioma fica desativado no modo manuscrito. Tesseract permanece para impressos.
- Segmentação simples de linhas, não um detector de layout: sombras, linhas inclinadas, colunas, pautas e escrita muito irregular podem falhar.
- Sincronização e banco de notas da Beta 1 preservados. No iPad os arquivos do motor também estão na lista offline; aguarde Offline preparado antes de testar no modo avião.
- Windows: use opção 2 do montador com a Beta 1; não precisa baixar dependências. Copie User data somente com os dois programas fechados e após backup.
- Teste real em Node/Linux com o worker e WebAssembly fornecidos (ambiente de navegador simulado, arquivos locais). Três linhas geradas com fontes, inclusive cursiva; não são fotos de caligrafia. Confusões de acentos observadas. Interface, câmera e dispositivos físicos não testados.
- Avisos de terceiros do ONNX Runtime precisam ser obtidos e incluídos antes da redistribuição pública; veja o documento de licenças.
