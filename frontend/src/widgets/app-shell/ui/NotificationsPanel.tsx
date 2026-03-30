import { useAppSelector } from '@/app/providers/store/hooks';
import { selectPurchases } from '@/entities/order/model/order.selectors';
import { Drawer } from '@/shared/ui/drawer/Drawer';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsPanel = ({ isOpen, onClose }: NotificationsPanelProps) => {
  const purchases = useAppSelector(selectPurchases);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title='Уведомления' position='right'>
      <div className='grid'>
        {purchases.length === 0 ? (
          <p className='page__subtitle'>Пока нет новых уведомлений.</p>
        ) : (
          purchases.slice(0, 6).map((purchase) => (
            <article key={purchase.id} className='panel'>
              <strong>Покупка на {purchase.total} ток.</strong>
              <div className='page__subtitle'>{new Date(purchase.createdAt).toLocaleString('ru-RU')}</div>
            </article>
          ))
        )}
      </div>
    </Drawer>
  );
};
