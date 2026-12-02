import { Button, EmptyState, MockNotice, PageHeader } from '../ui';
import type { RouteOwner } from './routes';

interface Props {
  title: string;
  owner: RouteOwner;
  exportName: string;
  params: Record<string, string>;
  returnTo?: string;
  navigate: (path: string) => void;
}

const OWNER_FEATURE: Record<RouteOwner, string> = {
  4: 'features/buyer',
  5: 'features/seller · features/chat',
  6: 'features/auth · features/billing',
};

/** 暫代頁：未合併的路由顯示「待完成」，不做假成功（UX-01 驗收）。 */
export function PendingRoutePage({ title, owner, exportName, params, returnTo, navigate }: Props) {
  const paramText = Object.entries(params).map(([k, v]) => `${k} = ${v}`).join(' · ');
  return (
    <>
      <PageHeader title={title} onBack={() => navigate('/')} backLabel="Back to home" />
      <MockNotice title="Not built yet · 待完成">
        <p>
          This route belongs to role {owner} (<code>{exportName}</code> in <code>{OWNER_FEATURE[owner]}</code>).
          The shell routes here correctly, but nothing on this page is processed yet.
        </p>
      </MockNotice>
      <EmptyState
        icon="info"
        title={`${exportName} is pending`}
        description={
          <>
            {paramText && <p>Route params: {paramText}</p>}
            {returnTo && <p>returnTo (validated): {returnTo}</p>}
          </>
        }
      />
      {returnTo && (
        <Button variant="secondary" fullWidth onClick={() => navigate(returnTo)}>
          Go back without verifying
        </Button>
      )}
    </>
  );
}
