import { useBooking } from '@/booking/BookingContext';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Spinner } from '@/components/ui/Spinner';
import { useServices } from '@/hooks/useServices';
import { formatBRL, formatDuration } from '@/lib/format';
import { resolveServiceImage } from '@/lib/images';
import { GENERAL_WHATSAPP_MESSAGE, whatsappLink } from '@/lib/whatsapp';
import type { Service } from '@/types';
import styles from './Services.module.css';

/** Valor da remoção, informado pela Danielle. */
const REMOVAL_PRICE = 50;

function Price({ label, value }: { label: string; value: number | null }) {
  return (
    <div className={styles.price}>
      <dt>{label}</dt>
      <dd className={value === null ? styles.priceMissing : undefined}>
        {value !== null ? formatBRL(value) : 'Valor a confirmar'}
      </dd>
    </div>
  );
}

/** "Manutenção", "manutencao", "Manutenção em gel"… (ignora acentos e maiúsculas). */
function isMaintenanceService(name: string): boolean {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .includes('manutencao');
}

function ServiceRow({ service }: { service: Service }) {
  const { openBooking } = useBooking();
  const image = resolveServiceImage(service.image_path);
  const bookable = service.duration_minutes !== null;
  const maintenance = isMaintenanceService(service.name);

  return (
    <li className={styles.row}>
      <div className={styles.media}>
        {image ? (
          <img src={image.srcSm ?? image.src} alt={image.alt} loading="lazy" decoding="async" className={styles.img} />
        ) : (
          <span className={styles.monogram} aria-hidden="true">
            {service.name.charAt(0)}
          </span>
        )}
      </div>

      <div className={styles.body}>
        <h3 className={styles.name}>{service.name}</h3>
        {service.description ? <p className={styles.desc}>{service.description}</p> : null}
        {bookable ? (
          <p className={styles.duration}>Duração estimada: {formatDuration(service.duration_minutes as number)}</p>
        ) : null}
      </div>

      <div className={styles.side}>
        <dl className={styles.prices}>
          {maintenance ? (
            <Price label="Manutenção" value={service.maintenance_price} />
          ) : (
            <Price label="Aplicação" value={service.application_price} />
          )}
        </dl>
        {bookable ? (
          <Button size="sm" variant="secondary" onClick={() => openBooking(service)}>
            Agendar {service.name}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            href={whatsappLink(`Olá, Danielle! Gostaria de agendar: ${service.name}.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Agendar pelo WhatsApp
          </Button>
        )}
      </div>
    </li>
  );
}

export function Services() {
  const state = useServices();

  return (
    <section id="servicos" className={styles.section} aria-labelledby="servicos-title">
      <Container>
        <SectionHeading
          id="servicos-title"
          title={
            <>
              Procedimentos <em>em gel</em>
            </>
          }
          lead="Escolha o procedimento, veja as datas livres e reserve seu horário online."
        />

        {state.status === 'loading' && (
          <div className={styles.state}>
            <Spinner label="Carregando procedimentos" />
          </div>
        )}

        {state.status === 'unconfigured' && (
          <EmptyState
            title="Procedimentos em breve"
            action={
              <Button href={whatsappLink(GENERAL_WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                Falar no WhatsApp
              </Button>
            }
          >
            A lista de procedimentos e valores será exibida aqui. Enquanto isso, fale diretamente com a Danielle.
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
            Os procedimentos e valores ainda estão sendo cadastrados.
          </EmptyState>
        )}

        {state.status === 'ready' && state.services.length > 0 && (
          <>
            <ul className={styles.list}>
              {state.services.map((s) => (
                <ServiceRow key={s.id} service={s} />
              ))}
            </ul>
            <p className={styles.notice}>
              <strong>Aviso:</strong> a remoção tem o valor de {formatBRL(REMOVAL_PRICE)} reais.
            </p>
          </>
        )}
      </Container>
    </section>
  );
}
