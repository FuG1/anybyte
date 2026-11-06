import { Package } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { post } from "../../shared/api/client";
import { Button } from "../../shared/ui/Button";
import { Modal } from "../../shared/ui/Modal";
import { ErrorBox } from "../../shared/ui/Feedback";
import { useOperationKey, walletMoney } from "../wallet/WalletShared";
import { useApp } from "../../app/AppContext";
import type { Chat, Message } from "./types";

const closedLabels: Record<string, string> = {
  withdrawn: "Предложение отозвано",
  superseded: "Есть более новое предложение",
  declined: "Предложение отклонено",
};

export function OfferCard({
  message,
  chat,
  reload,
}: {
  message: Message;
  chat: Chat;
  reload: () => Promise<void>;
}) {
  const { session, toast } = useApp();
  const nav = useNavigate();
  const operation = useOperationKey();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const own = message.senderId === session.user?.id;
  const checkout =
    session.walletEnabled &&
    chat.project?.testCheckoutEnabled &&
    chat.buyerId === session.user?.id;
  const amount = walletMoney(message.offer!);
  const label = checkout
    ? "Подтвердить и зарезервировать " + amount
    : "Согласовать цену " + amount;
  async function act(action: "accept" | "withdraw" | "decline") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (checkout && action === "accept") {
        const deal = await post<{ id: string }>(
          "/wallet/checkout/" + chat.projectId,
          {
            requestId: operation.key(message.id),
            expectedAmount: message.offer,
            sellerOfferId: message.id,
          },
        );
        operation.clear();
        nav("/wallet/deals/" + deal.id);
      } else {
        await post("/messages/" + message.id + "/" + action);
        setConfirm(false);
        await reload();
      }
    } catch (e) {
      const detail = (e as Error).message;
      if (confirm) setError(detail);
      else toast(detail);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="offer-card">
      <span>
        <Package size={16} />
        Предложение цены
      </span>
      <strong>{amount}</strong>
      {message.offerClosed ? (
        <span>{closedLabels[message.offerClosed]}</span>
      ) : message.accepted ? (
        <>
          <span>Цена согласована</span>
          {checkout && !chat.dealId && (
            <Link to={"/wallet/checkout/" + chat.projectId}>
              Перейти к тестовой оплате
            </Link>
          )}
        </>
      ) : (
        !chat.blocked &&
        chat.status !== "closed" && (
          <>
            {!own && (
              <button
                disabled={busy}
                onClick={() => {
                  setError("");
                  setConfirm(true);
                }}
              >
                Принять предложение
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => void act(own ? "withdraw" : "decline")}
            >
              {own ? "Отозвать" : "Отклонить"}
            </button>
          </>
        )
      )}
      {confirm && !message.offerClosed && !message.accepted && (
        <Modal
          title="Подтвердить предложение?"
          onClose={() => {
            if (!busy) setConfirm(false);
          }}
        >
          <p>
            {chat.project?.title} · {amount}
          </p>
          <p>
            {checkout
              ? "Эта сумма будет зарезервирована в тестовом кошельке до подтверждения получения проекта."
              : "Собеседник увидит согласованную цену. Деньги на этом шаге не списываются."}
          </p>
          {error && (
            <ErrorBox>
              {error} {checkout && <Link to="/wallet">Открыть кошелёк</Link>}
            </ErrorBox>
          )}
          <Button disabled={busy} onClick={() => void act("accept")}>
            {label}
          </Button>
        </Modal>
      )}
    </div>
  );
}
