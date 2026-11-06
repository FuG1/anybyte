import { useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/ui/Button";
import type { WalletDeal } from "./types";

export const walletMoney = (amount: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 2,
  }).format(amount);
export const dealLabels = {
  reserved: "Деньги в резерве",
  delivered: "Ожидает подтверждения",
  completed: "Завершена",
  cancelled: "Возврат покупателю",
};
export const withdrawalLabels = {
  pending: "На рассмотрении",
  completed: "Тестовый вывод выполнен",
  rejected: "Отклонена, деньги возвращены",
  cancelled: "Отменена, деньги возвращены",
};
// Retry a failed/ambiguous response with the same key. A changed amount is a new operation.
export function useOperationKey() {
  const pending = useRef<{ signature: string; key: string } | undefined>(
    undefined,
  );
  return {
    key(signature: string) {
      if (pending.current?.signature !== signature)
        pending.current = { signature, key: crypto.randomUUID() };
      return pending.current.key;
    },
    clear() {
      pending.current = undefined;
    },
  };
}
export function WalletPager({
  page,
  more,
  onChange,
}: {
  page: number;
  more: boolean;
  onChange: (page: number) => void;
}) {
  if (page === 1 && !more) return null;
  return (
    <div className="wallet-actions">
      <Button
        variant="secondary"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        Назад
      </Button>
      <span>Страница {page}</span>
      <Button
        variant="secondary"
        disabled={!more}
        onClick={() => onChange(page + 1)}
      >
        Далее
      </Button>
    </div>
  );
}
export function DealRow({
  deal,
  userId,
}: {
  deal: WalletDeal;
  userId?: string;
}) {
  return (
    <Link
      className="wallet-row wallet-deal-link"
      to={"/wallet/deals/" + deal.id}
    >
      <div>
        <strong>{deal.projectTitle}</strong>
        <small>
          {userId
            ? deal.buyerId === userId
              ? "Покупка · "
              : "Продажа · "
            : ""}
          {dealLabels[deal.status]}
        </small>
      </div>
      <b>{walletMoney(deal.amount)} →</b>
    </Link>
  );
}
