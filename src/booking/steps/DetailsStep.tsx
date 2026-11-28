import { useState, type FormEvent } from 'react';
import { isValidBrPhone, isValidFullName, maskPhone } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Checkbox, TextField } from '@/components/ui/TextField';
import { StepHeading } from './StepHeading';
import styles from './steps.module.css';

export interface DetailsValues {
  name: string;
  phone: string;
  consent: boolean;
}

interface Props {
  values: DetailsValues;
  onChange: (values: DetailsValues) => void;
  onContinue: () => void;
}

export function DetailsStep({ values, onChange, onContinue }: Props) {
  const [touched, setTouched] = useState({ name: false, phone: false, consent: false });

  const errors = {
    name: isValidFullName(values.name) ? '' : 'Informe seu nome completo (nome e sobrenome).',
    phone: isValidBrPhone(values.phone) ? '' : 'Informe um telefone válido com DDD, ex.: (81) 98888-7777.',
    consent: values.consent ? '' : 'Para agendar, é preciso concordar com o uso dos dados para esta finalidade.',
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ name: true, phone: true, consent: true });
    if (!errors.name && !errors.phone && !errors.consent) onContinue();
  }

  return (
    <section>
      <StepHeading title="Seus dados" hint="Usamos apenas o necessário para registrar e confirmar seu horário." />
      <form className={`${styles.form} ${styles.content}`} onSubmit={submit} noValidate>
        <TextField
          label="Nome completo"
          name="name"
          autoComplete="name"
          value={values.name}
          maxLength={120}
          onChange={(e) => onChange({ ...values, name: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, name: true }))}
          error={touched.name ? errors.name : ''}
        />
        <TextField
          label="Telefone (WhatsApp)"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="(81) 98888-7777"
          value={values.phone}
          onChange={(e) => onChange({ ...values, phone: maskPhone(e.target.value) })}
          onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
          error={touched.phone ? errors.phone : ''}
        />
        <Checkbox
          checked={values.consent}
          onChange={(e) => {
            onChange({ ...values, consent: e.target.checked });
            setTouched((t) => ({ ...t, consent: true }));
          }}
          error={touched.consent ? errors.consent : ''}
        >
          Concordo que meu nome e telefone sejam usados para registrar este agendamento e para a Danielle entrar em
          contato sobre ele. Saiba mais na{' '}
          <a href="/privacidade" target="_blank" rel="noopener noreferrer">
            Política de privacidade
          </a>
          .
        </Checkbox>
        <div className={`${styles.actions} ${styles.actionsEnd}`} style={{ marginTop: 6 }}>
          <Button type="submit" arrow>
            Revisar agendamento
          </Button>
        </div>
      </form>
    </section>
  );
}
