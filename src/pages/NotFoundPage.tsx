import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Página não encontrada | Danielle Oliveira';
  }, []);
  return (
    <Container>
      <div style={{ padding: 'clamp(80px, 14vw, 180px) 0' }}>
        <EmptyState
          title="Página não encontrada"
          action={
            <Button to="/" variant="secondary" size="sm">
              Voltar ao início
            </Button>
          }
        >
          O endereço que você abriu não existe ou foi alterado.
        </EmptyState>
      </div>
    </Container>
  );
}
