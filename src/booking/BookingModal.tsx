import { useReducer, useState } from 'react';
import type { Service } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { createBooking } from '@/services/bookingApi';
import { errorCode, friendlyBookingError } from '@/lib/errors';
import { flowReducer, initFlow, STEP_ORDER } from './bookingFlow';
import { prefetchCurrentMonth } from '@/services/bookingApi';
import { ServiceStep } from './steps/ServiceStep';
import { DateStep } from './steps/DateStep';
import { TimeStep } from './steps/TimeStep';
import { DetailsStep } from './steps/DetailsStep';
import { ReviewStep, type BookingError } from './steps/ReviewStep';
import { SuccessStep } from './steps/SuccessStep';
import styles from './BookingModal.module.css';

interface Props {
  initialService: Service | null;
  onClose: () => void;
}

export default function BookingModal({ initialService, onClose }: Props) {
  const [state, dispatch] = useReducer(flowReducer, initialService, initFlow);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<BookingError | null>(null);

  const stepIndex = STEP_ORDER.indexOf(state.step);
  const showBack = state.step !== 'service' && state.step !== 'done';

  async function confirm() {
    if (!state.service || !state.date || !state.time) return;
    setSubmitting(true);
    setError(null);
    try {
      const confirmation = await createBooking({
        serviceId: state.service.id,
        date: state.date,
        time: state.time,
        name: state.name.trim(),
        phone: state.phone,
        consent: state.consent,
      });
      dispatch({ type: 'done', confirmation });
    } catch (err) {
      setError({ code: errorCode(err), message: friendlyBookingError(err) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Agendar horário" onClose={onClose} dismissible={!submitting}>
      {state.step !== 'done' && (
        <div className={styles.progress}>
          <div className={styles.topRow}>
            {showBack ? (
              <button
                type="button"
                className={styles.back}
                onClick={() => {
                  setError(null);
                  dispatch({ type: 'back' });
                }}
                disabled={submitting}
              >
                <svg width="16" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
                  <path d="M16 5H1M5 1L1 5l4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Voltar
              </button>
            ) : (
              <span />
            )}
            <span className={styles.count}>
              Passo {stepIndex + 1} de {STEP_ORDER.length}
            </span>
          </div>
          <div className={styles.bar} aria-hidden="true">
            {STEP_ORDER.map((s, i) => (
              <span key={s} className={i <= stepIndex ? styles.barOn : ''} />
            ))}
          </div>
        </div>
      )}

      {state.step === 'service' && (
        <ServiceStep
          onSelect={(service) => {
            prefetchCurrentMonth(service.id);
            dispatch({ type: 'selectService', service });
          }}
        />
      )}

      {state.step === 'date' && state.service && (
        <DateStep
          key={state.service.id}
          service={state.service}
          selected={state.date}
          onSelect={(date) => dispatch({ type: 'selectDate', date })}
        />
      )}

      {state.step === 'time' && state.service && state.date && (
        <TimeStep
          service={state.service}
          date={state.date}
          selected={state.time}
          onSelect={(time) => dispatch({ type: 'selectTime', time })}
          onChooseAnotherDate={() => dispatch({ type: 'goto', step: 'date' })}
        />
      )}

      {state.step === 'details' && (
        <DetailsStep
          values={{ name: state.name, phone: state.phone, consent: state.consent }}
          onChange={(v) => dispatch({ type: 'setDetails', ...v })}
          onContinue={() => dispatch({ type: 'goto', step: 'review' })}
        />
      )}

      {state.step === 'review' && state.service && state.date && state.time && (
        <ReviewStep
          service={state.service}
          date={state.date}
          time={state.time}
          name={state.name}
          phone={state.phone}
          submitting={submitting}
          error={error}
          onConfirm={confirm}
          onChangeTime={() => {
            setError(null);
            dispatch({ type: 'goto', step: 'time' });
          }}
          onChangeDate={() => {
            setError(null);
            dispatch({ type: 'goto', step: 'date' });
          }}
        />
      )}

      {state.step === 'done' && state.confirmation && (
        <SuccessStep confirmation={state.confirmation} name={state.name} onClose={onClose} />
      )}
    </Modal>
  );
}
