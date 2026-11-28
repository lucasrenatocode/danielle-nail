# Danielle Oliveira — Nail Designer

Site público + agendamento online + painel administrativo.
React 19 · TypeScript · Vite · CSS Modules · Supabase (PostgreSQL, Auth, Edge Functions, Storage).

## Como rodar

```bash
npm install
cp .env.example .env     # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

Scripts: `npm run typecheck` · `npm test` (unitários) · `npm run test:db` (PostgreSQL real, inclui concorrência) · `npm run build`.

## Configuração no Supabase (uma vez)

1. Crie o projeto no Supabase.
2. Aplique as migrations, em ordem: `supabase/migrations/*.sql` (`supabase db push` ou SQL Editor).
3. Publique as Edge Functions: `supabase functions deploy availability book-appointment`.
4. Defina o segredo de rate limit: `supabase secrets set RATE_LIMIT_SALT=<texto-aleatório-longo>`
   (a `SUPABASE_SERVICE_ROLE_KEY` já existe dentro das functions e **nunca** vai para o frontend).
5. Authentication → Providers: deixe **só e-mail/senha** e **desative "Allow new users to sign up"**
   (não há cadastro público; a administradora é criada à mão).
6. Authentication → URL Configuration: adicione `https://SEU-DOMINIO/admin/redefinir-senha` em *Redirect URLs*.
7. Crie o usuário da Danielle em Authentication → Users e promova-a a administradora (ver `supabase/seed.sql`):
   ```sql
   insert into public.profiles (id, role, full_name)
   values ('<UUID do usuário>', 'admin', 'Danielle Oliveira');
   ```
8. Entre em `/admin`, abra **Agenda** (dias e horários) e **Serviços** (procedimentos, preços, duração).
   Enquanto isso não for preenchido, o site não oferece nenhum horário e não mostra preços inventados.

## Variáveis de ambiente

| Onde | Variável | Observação |
|---|---|---|
| Frontend (Vercel) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | públicas |
| Frontend (Vercel) | `VITE_SITE_URL` | URL final; usada no Open Graph |
| Edge Functions | `RATE_LIMIT_SALT` | segredo |
| Edge Functions | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | injetadas pelo Supabase |

## Estrutura

```
src/
  sections/     Header, Hero, Services, Gallery, About, Care, Contact, Footer
  booking/      modal e passos do agendamento (fluxo, calendário)
  pages/        Home, Privacidade, 404 e pages/admin (painel, carregado sob demanda)
  admin/        AuthContext (sessão + papel)
  components/   UI reutilizável (Button, Modal, TextField…) e Lightbox
  services/     acesso ao Supabase (público, admin, auth)
  lib/          datas, formatação, WhatsApp, imagens, erros
  styles/       tokens e base global
supabase/
  migrations/   schema, funções de reserva, segurança (RLS)
  functions/    availability, book-appointment
  tests/        testes com PostgreSQL embutido
```

## Segurança (resumo)

- RLS em todas as tabelas; visitantes só leem serviços ativos; dados de clientes só a administradora lê.
- A reserva é uma função SQL transacional (`book_appointment`) com trava por dia, restrição de exclusão de
  horários sobrepostos, limite de 5/dia e validação de entrada — tudo no servidor.
- Rate limiting nas Edge Functions públicas (IP com hash).
- Conteúdo a revisar pela Danielle: texto de **Cuidados** e **Política de privacidade**.
