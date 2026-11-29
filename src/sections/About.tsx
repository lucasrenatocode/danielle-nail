/*import { Container } from '@/components/ui/Container';
import { getPhoto } from '@/lib/images';
import { BUSINESS } from '@/lib/config';
import styles from './About.module.css';

const photo = getPhoto('pearl-chrome');

// Somente fatos informados pela Danielle. Anos de experiência, cursos e certificados
// NÃO foram fornecidos e não devem ser acrescentados sem a confirmação dela.
const PILLARS = [
  { term: 'Especialidade', text: 'Unhas em gel.' },
  { term: 'Cuidado', text: 'Atenção aos detalhes em cada etapa do atendimento.' },
  { term: 'Atendimento', text: 'No máximo cinco clientes por dia, com hora marcada.' },
] as const;

export function About() {
  return (
    <section id="sobre" className={styles.section} aria-labelledby="sobre-title">
      <Container>
        <div className={styles.grid}>
          <div className={styles.media}>
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
              className={styles.img}
            />
          </div>

          <div className={styles.copy}>
            <h2 id="sobre-title" className={styles.title}>
              {BUSINESS.name}
            </h2>
            <p className={styles.role}>
              {BUSINESS.role} · {BUSINESS.specialty}
            </p>
            <p className={styles.text}>
              Cada atendimento é pensado para quem está na cadeira: formato, cor e acabamento combinando com o seu estilo e com a sua rotina.
              O objetivo é simples e vem do cuidado com os detalhes: que você olhe para as mãos e se sinta bem.
            </p>
            <p className={styles.slogan}>“Elevo sua autoestima.”</p>

            <dl className={styles.pillars}>
              {PILLARS.map((p) => (
                <div key={p.term} className={styles.pillar}>
                  <dt>{p.term}</dt>
                  <dd>{p.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Container>
    </section>
  );
}
*/