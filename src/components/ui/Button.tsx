import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'light' | 'outlineLight' | 'text';
type Size = 'md' | 'sm';

interface CommonProps {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
}

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined; to?: undefined };
type AnchorProps = CommonProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; to?: undefined };
type RouterProps = CommonProps & { to: string; href?: undefined; onClick?: () => void };

function ArrowIcon() {
  return (
    <svg className={styles.arrow} width="18" height="10" viewBox="0 0 18 10" fill="none" aria-hidden="true">
      <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Button(props: ButtonProps | AnchorProps | RouterProps) {
  const { variant = 'primary', size = 'md', arrow, loading, fullWidth, children, className } = props;
  const cls = [
    styles.btn,
    styles[variant],
    size === 'sm' ? styles.sm : '',
    fullWidth ? styles.full : '',
    loading ? styles.loading : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className={styles.label}>{children}</span>
      {arrow ? <ArrowIcon /> : null}
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
    </>
  );

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} className={cls} onClick={props.onClick}>
        {content}
      </Link>
    );
  }

  if ('href' in props && props.href !== undefined) {
    const {
      href,
      variant: _v,
      size: _s,
      arrow: _a,
      loading: _l,
      fullWidth: _f,
      children: _c,
      className: _cn,
      ...rest
    } = props as AnchorProps;
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    );
  }

  const {
    variant: _v,
    size: _s,
    arrow: _a,
    loading: _l,
    fullWidth: _f,
    children: _c,
    className: _cn,
    type,
    disabled,
    ...rest
  } = props as ButtonProps;
  return (
    <button type={type ?? 'button'} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}
