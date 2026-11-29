import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import a from '@/admin/admin.module.css';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { friendlyAdminError } from '@/lib/errors';
import { formatBRL, formatDuration, parsePriceInput, priceToInput } from '@/lib/format';
import { PHOTOS, resolveServiceImage } from '@/lib/images';
import { createService, listAllServices, reorderServices, updateService, uploadServiceImage } from '@/services/adminApi';
import type { Service, ServiceInput } from '@/types';
import styles from './Services.module.css';

export function ServicesPage() {
  const list = useAsync(listAllServices, []);
  const [editing, setEditing] = useState<Service | 'new' | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleActive(s: Service) {
    setBusyId(s.id);
    setError('');
    try {
      await updateService(s.id, { active: !s.active });
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusyId(null);
    }
  }

  /** Troca o serviço de posição com o vizinho (-1 = sobe, +1 = desce) e grava a nova ordem. */
  async function move(index: number, delta: -1 | 1) {
    if (list.status !== 'ok') return;
    const target = index + delta;
    if (target < 0 || target >= list.data.length) return;
    const items = [...list.data];
    const [moved] = items.splice(index, 1);
    if (!moved) return;
    items.splice(target, 0, moved);
    const ids = items.map((s) => s.id);
    setBusyId(moved.id);
    setError('');
    try {
      await reorderServices(ids);
      list.reload();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.title}>Serviços</h1>
          <p className={a.sub}>Procedimentos, valores e fotos exibidos no site. Use as setas para mudar a ordem.</p>
        </div>
        <Button onClick={() => setEditing('new')}>Novo procedimento</Button>
      </div>

      {error && (
        <div className={`${a.banner} ${a.bannerError}`} role="alert">
          {error}
        </div>
      )}
      {list.status === 'loading' && (
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <Spinner label="Carregando serviços" />
        </div>
      )}
      {list.status === 'error' && (
        <div className={`${a.banner} ${a.bannerError}`} role="alert">
          {friendlyAdminError(list.error)}
        </div>
      )}
      {list.status === 'ok' && list.data.length === 0 && (
        <div className={a.banner}>
          Nenhum procedimento cadastrado ainda. Clique em <strong>Novo procedimento</strong> para criar o primeiro — ele aparece no site assim que estiver ativo.
        </div>
      )}

      {list.status === 'ok' && list.data.length > 0 && (
        <ul className={a.rows}>
          {list.data.map((s, index) => {
            const img = resolveServiceImage(s.image_path);
            return (
              <li key={s.id} className={`${a.rowItem} ${styles.item}`}>
                <div className={styles.thumb}>{img ? <img src={img.srcSm ?? img.src} alt="" loading="lazy" /> : <span aria-hidden="true">{s.name.charAt(0)}</span>}</div>
                <div className={styles.info}>
                  <p className={a.strong}>
                    {s.name} {!s.active && <span className={`${a.badge} ${a.badge_cancelled}`}>Inativo</span>}
                  </p>
                  <p className={`${a.muted} ${a.small}`}>
                    Aplicação: {s.application_price !== null ? formatBRL(s.application_price) : <em>preço a cadastrar</em>} · Manutenção:{' '}
                    {s.maintenance_price !== null ? formatBRL(s.maintenance_price) : <em>preço a cadastrar</em>}
                  </p>
                  <p className={`${a.muted} ${a.small}`}>
                    {s.duration_minutes !== null ? `Duração: ${formatDuration(s.duration_minutes)}` : 'Duração a cadastrar — sem ela, o agendamento online fica indisponível'}
                  </p>
                </div>
                <div className={styles.actions}>
                  <Button
                    size="sm"
                    variant="text"
                    aria-label={`Subir ${s.name}`}
                    title="Subir"
                    disabled={index === 0 || busyId !== null}
                    onClick={() => void move(index, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="text"
                    aria-label={`Descer ${s.name}`}
                    title="Descer"
                    disabled={index === list.data.length - 1 || busyId !== null}
                    onClick={() => void move(index, 1)}
                  >
                    ↓
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setEditing(s)}>
                    Editar
                  </Button>
                  <Button size="sm" variant="text" loading={busyId === s.id} onClick={() => void toggleActive(s)}>
                    {s.active ? 'Desativar' : 'Ativar'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <ServiceForm
          service={editing === 'new' ? null : editing}
          nextOrder={list.status === 'ok' ? list.data.length : 0}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            list.reload();
          }}
        />
      )}
    </div>
  );
}

function ServiceForm({
  service,
  nextOrder,
  onClose,
  onSaved,
}: {
  service: Service | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(service?.name ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [application, setApplication] = useState(priceToInput(service?.application_price ?? null));
  const [maintenance, setMaintenance] = useState(priceToInput(service?.maintenance_price ?? null));
  const [duration, setDuration] = useState(service?.duration_minutes !== null && service ? String(service.duration_minutes) : '');
  const [imagePath, setImagePath] = useState<string | null>(service?.image_path ?? null);
  const [active, setActive] = useState(service?.active ?? true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const current = resolveServiceImage(imagePath);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      setImagePath(await uploadServiceImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar a imagem.');
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const app = parsePriceInput(application);
    const mnt = parsePriceInput(maintenance);
    if (name.trim().length < 2) return setError('Informe o nome do procedimento.');
    if (app === undefined || mnt === undefined) return setError('Preço inválido. Use números, por exemplo 120 ou 120,50.');
    let dur: number | null = null;
    if (duration.trim() !== '') {
      if (!/^\d+$/.test(duration.trim()) || Number(duration) < 15 || Number(duration) > 600) {
        return setError('A duração deve ser de 15 a 600 minutos.');
      }
      dur = Number(duration);
    }
    const payload: ServiceInput = {
      name: name.trim(),
      description: description.trim() || null,
      application_price: app,
      maintenance_price: mnt,
      duration_minutes: dur,
      image_path: imagePath,
      active,
      sort_order: service?.sort_order ?? nextOrder,
    };
    setBusy(true);
    setError('');
    try {
      if (service) await updateService(service.id, payload);
      else await createService(payload);
      onSaved();
    } catch (err) {
      setError(friendlyAdminError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={service ? 'Editar procedimento' : 'Novo procedimento'} onClose={onClose} dismissible={!busy && !uploading} size="lg">
      <form className={a.formGrid} onSubmit={submit} noValidate>
        <label className={a.field}>
          <span className={a.label}>Nome</span>
          <input className={a.control} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={a.field}>
          <span className={a.label}>Descrição</span>
          <textarea className={a.control} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>

        <div className={a.row2}>
          <label className={a.field}>
            <span className={a.label}>Valor da aplicação (R$)</span>
            <input className={a.control} inputMode="decimal" placeholder="ex.: 120,00" value={application} onChange={(e) => setApplication(e.target.value)} />
          </label>
          <label className={a.field}>
            <span className={a.label}>Valor da manutenção (R$)</span>
            <input className={a.control} inputMode="decimal" placeholder="ex.: 90,00" value={maintenance} onChange={(e) => setMaintenance(e.target.value)} />
          </label>
        </div>
        <label className={a.field}>
          <span className={a.label}>Duração (minutos)</span>
          <input className={a.control} inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} />
          <span className={a.help}>Define o tempo reservado na agenda. Sem duração, o procedimento não pode ser agendado pelo site.</span>
        </label>

        <fieldset className={styles.photos}>
          <legend className={a.label}>Foto</legend>
          <div className={styles.photoGrid} role="radiogroup" aria-label="Foto do procedimento">
            <button type="button" role="radio" aria-checked={imagePath === null} className={`${styles.photo} ${styles.none}`} onClick={() => setImagePath(null)}>
              Sem foto
            </button>
            {PHOTOS.map((p) => (
              <button key={p.key} type="button" role="radio" aria-checked={imagePath === p.key} aria-label={p.alt} className={styles.photo} onClick={() => setImagePath(p.key)}>
                <img src={p.srcSm} alt="" loading="lazy" />
              </button>
            ))}
            {current && imagePath && !PHOTOS.some((p) => p.key === imagePath) && (
              <button type="button" role="radio" aria-checked className={styles.photo} aria-label="Foto enviada">
                <img src={current.src} alt="" />
              </button>
            )}
          </div>
          <div className={a.actions} style={{ marginTop: 10 }}>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void onFile(e)} />
            <Button type="button" size="sm" variant="secondary" loading={uploading} onClick={() => fileRef.current?.click()}>
              Enviar outra foto
            </Button>
            <span className={a.help}>JPG, PNG ou WebP, até 5 MB.</span>
          </div>
        </fieldset>

        <label className={a.inlineCheck}>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span>Exibir no site e permitir agendamento</span>
        </label>

        {error && (
          <p className={a.fieldError} role="alert">
            {error}
          </p>
        )}
        <div className={a.actions}>
          <Button type="submit" loading={busy} disabled={uploading}>
            {service ? 'Salvar alterações' : 'Criar procedimento'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
