# OpenBook 2.8.0 Beta 3 — pareamento simplificado (prévia)

- O convite técnico não fica mais exposto: o painel mostra um assistente por etapas, com QR Code e botões para copiar/salvar.
- No outro aparelho, escolha Tenho um convite e abra o arquivo, cole o código ou leia o QR se houver leitor disponível. A resposta é criada automaticamente. No primeiro aparelho, abra/cole/leia a resposta; a conexão é iniciada automaticamente.
- O leitor usa BarcodeDetector quando disponível. O arquivo pair-reader.js é um placeholder: jsQR 1.4.0 ainda não foi obtido. Safari/iPad pode não disponibilizar BarcodeDetector; nesse caso use os arquivos ou a área de transferência. Mesmo com QR, a resposta precisa voltar ao primeiro aparelho (câmera, arquivo ou código).
- O pareamento continua WebRTC sem servidor externo, sem STUN/TURN. Não há código curto de 6 dígitos ou descoberta automática.
- As regras de revisão, conflitos, backup, limites e formatos de transferência da Beta 2 não foram alteradas.
- Gerador QR Code baseado no código MIT de Kazuhiko Arase (licença junto aos arquivos).
- Interface, câmeras e WebRTC entre dispositivos ainda não testados fisicamente.
