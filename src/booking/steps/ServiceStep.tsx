import type { Service } from '@/types';
import { useServices } from '@/hooks/useServices';
import { formatBRL, formatDuration } from '@/lib/format';
import { resolveServiceImage } from '@/lib/images';
import { CONTACT } from '@/lib/config';
import { GENERAL_WHATSAPP_MESSAGE, whatsappLink } from '@/lib/whatsapp';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { StepHeading } from './StepHeading';
import styles from './steps.module.css';

interface Props {
  onSelect: (service: Service) => void;
}

export function ServiceStep({ onSelect }: Props) {
  const state = useServices();

  return (
    <section>
      <StepHeading title="Qual procedimento você quer?" hint="Escolha o serviço para ver as datas disponíveis." />
      <div className={styles.content}>
        {state.status === 'loading' && (
          <div className={styles.skeleton} role="status" aria-label="Carregando procedimentos">
            <div className={styles.skeletonItem} />
            <div className={styles.skeletonItem} />
            <div className={styles.skeletonItem} />
          </div>
        )}

        {state.status === 'unconfigured' && (
          <EmptyState
            title="Agendamento online indisponível"
            action={
              <Button href={whatsappLink(GENERAL_WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                Falar no WhatsApp
              </Button>
            }
          >
            O agendamento online ainda não foi conectado. Você pode combinar seu horário diretamente com a Danielle.
          </EmptyState>
        )}

        {state.status === 'error' && (
          <EmptyState
            tone="error"
            title="Não foi possível carregar os procedimentos"
            action={
              <Button variant="secondary" size="sm" onClick={state.reload}>
                Tentar novamente
              </Button>
            }
          >
            Verifique sua conexão e tente de novo.
          </EmptyState>
        )}

        {state.status === 'ready' && state.services.length === 0 && (
          <EmptyState
            title="Procedimentos em breve"
            action={
              <Button href={whatsappLink(GENERAL_WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                Falar no WhatsApp
              </Button>
            }
          >
            Os procedimentos ainda estão sendo cadastrados. Enquanto isso, fale com a Danielle em {CONTACT.whatsappDisplay}.
          </EmptyState>
        )}

        {state.status === 'ready' && state.services.length > 0 && (
          <ul className={styles.serviceList}>
            {state.services.map((s) => {
              const image = resolveServiceImage(s.image_path);
              const bookable = s.duration_minutes !== null;
              return (
                <li key={s.id}>
                  <button type="button" className={styles.serviceItem} disabled={!bookable} onClick={() => onSelect(s)}>
                    {image ? (
                      <img className={styles.serviceThumb} src={image.srcSm ?? image.src} alt="" width={64} height={64} loading="lazy" />
                    ) : (
                      <span className={styles.serviceThumbEmpty} aria-hidden="true">
                        {s.name.charAt(0)}
                      </span>
                    )}
                    <span>
                      <span className={styles.serviceName}>{s.name}</span>
                      <span className={styles.serviceMeta} style={{ display: 'block' }}>
                        {bookable ? formatDuration(s.duration_minutes as number) : 'Duração a definir — agende pelo WhatsApp'}
                      </span>
                    </span>
                    <span className={styles.servicePrice}>
                      {s.application_price !== null ? formatBRL(s.application_price) : 'Preço a cadastrar'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
