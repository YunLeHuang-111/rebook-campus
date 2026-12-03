import { useEffect, useState } from 'react';
import type { Id } from '../../contracts';
import { Icon } from '../../ui';
import { t } from '../../i18n';
import { FAVORITES_EVENT, isFavorite, toggleFavorite } from './favorites';

interface Props {
  listingId: Id;
  /** 目前使用者；沒登入時按下去改走 onNeedSignIn */
  userId: Id | null | undefined;
  onNeedSignIn: () => void;
}

/** 收藏鈕（愛心）。aria-pressed 表示是否已收藏；狀態變動用 role=status 告知螢幕閱讀器。 */
export function FavoriteButton({ listingId, userId, onNeedSignIn }: Props) {
  const [on, setOn] = useState(() => isFavorite(userId, listingId));
  const [message, setMessage] = useState('');
  useEffect(() => {
    const run = () => setOn(isFavorite(userId, listingId));
    run();
    window.addEventListener(FAVORITES_EVENT, run);
    return () => window.removeEventListener(FAVORITES_EVENT, run);
  }, [userId, listingId]);

  function toggle() {
    if (!userId) { onNeedSignIn(); return; }
    const next = toggleFavorite(userId, listingId);
    if (next === null) { setMessage(t('Could not save favorites in this browser.')); return; }
    setOn(next);
    setMessage(t(next ? 'Added to favorites' : 'Removed from favorites'));
  }

  return (
    <>
      <button
        type="button" className={`buyer-fav${on ? ' buyer-fav--on' : ''}`} aria-pressed={on}
        aria-label={t(on ? 'Remove from favorites' : 'Add to favorites')} title={t(on ? 'Remove from favorites' : 'Add to favorites')} onClick={toggle}
      >
        <Icon name="heart" size={24} color="var(--color-brand)" fill={on ? 'var(--color-brand)' : 'none'} />
      </button>
      <span className="sr-only" role="status">{message}</span>
    </>
  );
}
