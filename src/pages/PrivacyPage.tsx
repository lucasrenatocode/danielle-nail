import { useEffect } from 'react';
import { Container } from '@/components/ui/Container';
import { CONTACT } from '@/lib/config';
import styles from './PrivacyPage.module.css';

// TODO(Danielle): texto-base conforme a LGPD (Lei 13.709/2018), escrito a partir do que o
// sistema realmente faz. Revisar (idealmente com apoio jurídico) antes de publicar.
export function PrivacyPage() {
  useEffect(() => {
    document.title = 'Política de privacidade | Danielle Oliveira';
  }, []);

  return (
    <Container narrow>
      <article className={styles.article}>
        <h1 className={styles.title}>Política de privacidade</h1>
        <p className={styles.intro}>
          Esta página explica, de forma simples, quais dados pessoais este site coleta quando você agenda um horário, para que eles
          servem e quais são os seus direitos.
        </p>

        <h2>Quem é responsável</h2>
        <p>
          Danielle Oliveira, nail designer, é a responsável pelo tratamento dos dados coletados neste site. Para falar sobre o
          assunto, use o WhatsApp {CONTACT.whatsappDisplay} ou o Instagram @{CONTACT.instagramHandle}.
        </p>

        <h2>Quais dados coletamos</h2>
        <ul>
          <li>Nome completo e telefone, informados por você no agendamento.</li>
          <li>Procedimento, data e horário escolhidos.</li>
          <li>
            Por segurança, o endereço de rede (IP) é usado apenas para limitar tentativas excessivas de reserva, de forma
            irreversível (não é guardado em texto legível).
          </li>
        </ul>
        <p>Não coletamos outros dados pessoais, como CPF, endereço ou dados de pagamento.</p>

        <h2>Para que usamos</h2>
        <p>
          Somente para registrar o seu agendamento, organizar a agenda e permitir que a Danielle entre em contato com você sobre ele
          (por exemplo, para confirmar, alterar ou cancelar o horário). Os dados não são usados para publicidade nem vendidos.
        </p>

        <h2>Base legal</h2>
        <p>
          O tratamento se baseia no seu consentimento, dado ao marcar a caixa de concordância antes de confirmar o agendamento, e na
          necessidade de executar o serviço que você solicitou.
        </p>

        <h2>Com quem os dados são compartilhados</h2>
        <p>
          Os dados ficam armazenados em um serviço de banco de dados em nuvem (Supabase), que atua como operador de infraestrutura.
          O acesso à lista de agendamentos é restrito à Danielle, por login protegido. Outras pessoas que visitam o site não
          conseguem ver os dados de agendamentos.
        </p>

        <h2>Por quanto tempo guardamos</h2>
        <p>
          Pelo tempo necessário para o atendimento e para o histórico da agenda. Você pode pedir a exclusão a qualquer momento, salvo
          quando a lei exigir a guarda.
        </p>

        <h2>Seus direitos</h2>
        <p>
          Pela LGPD, você pode pedir confirmação de que tratamos seus dados, acesso, correção, anonimização ou exclusão, e revogar o
          consentimento. Basta entrar em contato pelos canais acima.
        </p>

        <p className={styles.updated}>Última atualização: novembro de 2026.</p>
      </article>
    </Container>
  );
}
