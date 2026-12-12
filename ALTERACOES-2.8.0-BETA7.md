# OpenBook 2.8.0 Beta 7

- Removida a sincronização local, incluindo WebRTC, QR e servidor HTTPS. Não são necessários convites, certificados ou permissões de rede para transferir backups.
- Exportação/importação JSON e pasta de dados configurável no Windows preservadas. O formato das notas e o armazenamento do iPad não mudaram.
- Backups JSON não incluem os arquivos de vídeo importados. A importação não é sincronização incremental: Juntar importa cópias; Substituir tudo substitui a biblioteca após confirmação e checkpoint.
- OCR impresso/manuscrito, Hunspell, layout e correção da barra superior do iPad preservados.
- Windows: instale em nova pasta, mantendo a biblioteca existente, ou use o montador portátil. Feche as instalações anteriores e faça backup. Electron 22.3.27 ia32 permanece; Windows 7 SP1 é alvo, não validado fisicamente.
- iPad: atualizar no mesmo GitHub Pages, sem desinstalar. O cache offline foi versionado novamente. Se instalou o certificado OpenBook Local, remova somente esse perfil nos Ajustes; a nova versão não o utiliza.
- Não apaga automaticamente dados, certificados ou chaves antigas no disco. Nenhum servidor local é iniciado pela Beta 7.
