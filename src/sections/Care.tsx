/*import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import styles from './Care.module.css';

// TODO(Danielle): estas orientações são educativas e gerais — a Danielle deve revisá-las
// antes da publicação definitiva.
const BEFORE = [
  'Compareça com as unhas limpas.',
  'Evite retirar ou danificar o produto anterior por conta própria.',
  'Informe possíveis sensibilidades ou problemas nas unhas.',
  'Siga as orientações recebidas da profissional.',
];

const AFTER = [
  'Evite usar as unhas como ferramentas.',
  'Não puxe nem remova o produto por conta própria.',
  'Use óleo de cutículas quando for recomendado.',
  'Mantenha os cuidados de higiene.',
  'Respeite o período indicado para a manutenção.',
];

function Steps({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={styles.col}>
      <h3 className={styles.colTitle}>{title}</h3>
      <ol className={styles.list}>
        {items.map((text, i) => (
          <li key={text} className={styles.item}>
            <span className={styles.num} aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Care() {
  return (
    <section id="cuidados" className={styles.section} aria-labelledby="cuidados-title">
      <Container>
        <SectionHeading
          id="cuidados-title"
          tone="light"
          title={
            <>
              Cuidados com <em>as unhas</em>
            </>
          }
          lead="Orientações gerais para manter o resultado bonito e as unhas saudáveis."
        />
        <div className={styles.cols}>
          <Steps title="Antes do procedimento" items={BEFORE} />
          <Steps title="Depois do procedimento" items={AFTER} />
        </div>
        <p className={styles.note}>Em caso de dúvida, pergunte à Danielle: cada pessoa pode precisar de uma orientação diferente.</p>
      </Container>
    </section>
  );
}
*/