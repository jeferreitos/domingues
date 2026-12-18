# Vídeos de apresentação e ajuda

Gravados com Playwright (vídeo + legendas na tela) contra o site em produção, usando pessoas fictícias
(`@demo.dominguesapp.test`). Depois convertidos em mp4 (ffmpeg).

```
DEMO_PASS='<senha dos usuários demo>' OUT=/pasta/saida node scripts/videos/membro.cjs [cena]
DEMO_PASS='<senha dos usuários demo>' OUT=/pasta/saida node scripts/videos/admin.cjs [cena]
```

- Variáveis: `BASE` (padrão: site de produção), `DEMO_PASS`, `OUT`.
- Os usuários demo precisam existir (mariana.souza, roberto.alves, juliana.costa, carlos.lima, ana.ribeiro, equipe).
- Gravar cria dados (encontros, avisos, respostas): limpe depois. A cena m02 responde um exercício da Mariana.
- Os mp4 ficam no bucket privado `videos` do Supabase; a lista está em `src/content/videos.ts`
  e aparece em `/admin/videos`.
