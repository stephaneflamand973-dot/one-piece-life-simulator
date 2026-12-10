import { useEffect, useRef, useState } from "react";
import { ArrowRight, ClipboardList, MapPin, Package } from "lucide-react";
import {
  abandonContract,
  deliverContract,
  getActiveContract,
  getCaravanForecast,
  getCompletedContracts,
  getContractBlockReason,
  getPortContracts,
  getTravelCost,
  takeContract,
  type GameState,
  type PortContract,
} from "./sim";
import { skypiea } from "./sim/content";
import "./port-contracts.css";

const formatNumber = new Intl.NumberFormat("fr");
const formatPieces = (coins: number) => `${formatNumber.format(coins)} pièces`;

function formatDuration(hours: number): string {
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  if (days === 0) return `${hours} h`;
  return rest === 0 ? `${days} j` : `${days} j ${rest} h`;
}

function formatDeadline(clock: number): string {
  return `Jour ${Math.floor(clock / 24) + 1} · ${String(clock % 24).padStart(2, "0")} h`;
}

function ContractRoute({
  origin,
  destination,
}: {
  origin: string;
  destination: string;
}) {
  return (
    <p className="port-contract-route">
      <span>{origin}</span>
      <ArrowRight size={14} aria-hidden="true" />
      <span className="voyage-sr-only">vers</span>
      <strong>{destination}</strong>
    </p>
  );
}

function ContractTerms({
  contract,
  dueAt,
  remainder,
}: {
  contract: PortContract;
  dueAt?: number;
  remainder?: number;
}) {
  return (
    <dl className="port-contract-terms">
      <div>
        <dt>Caution</dt>
        <dd>{formatPieces(contract.deposit)}</dd>
      </div>
      <div>
        <dt>Récompense</dt>
        <dd>{formatPieces(contract.coins)}</dd>
      </div>
      <div>
        <dt>Réputation</dt>
        <dd>+{formatNumber.format(contract.reputation)}</dd>
      </div>
      {dueAt === undefined || remainder === undefined ? (
        <div>
          <dt>Délai</dt>
          <dd>{formatDuration(contract.hours)}</dd>
        </div>
      ) : (
        <>
          <div>
            <dt>Échéance</dt>
            <dd>{formatDeadline(dueAt)}</dd>
          </div>
          <div>
            <dt>Temps restant</dt>
            <dd>{formatDuration(remainder)}</dd>
          </div>
        </>
      )}
    </dl>
  );
}

type ContractAction = "accept" | "deliver" | "abandon";
type ContractNotice = {
  action: ContractAction;
  state: GameState;
  title: string;
  text: string;
};

export function PortContracts({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const active = getActiveContract(state);
  const completed = getCompletedContracts(state);
  const offers = active ? [] : getPortContracts(state);
  const [notice, setNotice] = useState<ContractNotice | null>(null);
  const [confirming, setConfirming] = useState<GameState | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const activeHeadingRef = useRef<HTMLHeadingElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const abandonRef = useRef<HTMLButtonElement>(null);
  const confirmedNotice = notice?.state === state ? notice : null;
  const confirmationOpen = confirming === state;
  const deliverReason = active
    ? getContractBlockReason(state, "deliver")
    : null;
  const abandonReason = active
    ? getContractBlockReason(state, "abandon")
    : null;
  const remainder = active
    ? Math.max(0, active.dueAt - ((state.day - 1) * 24 + state.hour))
    : 0;
  const expired = active && remainder === 0;
  const islandName = (id: string) =>
    state.islands.find((island) => island.id === id)?.name ?? "Île inconnue";

  useEffect(() => {
    if (confirmedNotice?.action === "accept") activeHeadingRef.current?.focus();
    else if (confirmedNotice) headingRef.current?.focus();
  }, [confirmedNotice]);

  useEffect(() => {
    if (confirmationOpen) cancelRef.current?.focus();
  }, [confirmationOpen]);

  function perform(next: GameState, action: ContractAction) {
    if (next === state) return;
    const entry = next.journal[0];
    setConfirming(null);
    setNotice({ action, state: next, title: entry.title, text: entry.text });
    onChange(next);
  }

  return (
    <section
      className="port-contracts"
      aria-labelledby="voyage-contracts-title"
    >
      <header className="port-contract-heading">
        <h2 id="voyage-contracts-title" tabIndex={-1} ref={headingRef}>
          <ClipboardList size={23} aria-hidden="true" />
          Contrats du port
        </h2>
        <p>
          Livraisons terminées <strong>{formatNumber.format(completed)}</strong>
        </p>
      </header>

      <p className="port-contract-note">
        La caution est rendue à la livraison. Accepter ou livrer prend 1 h.
      </p>
      <div
        className="port-contract-output"
        role="status"
        aria-label="Suivi des contrats"
        aria-atomic="true"
      >
        {confirmedNotice && (
          <>
            <strong>{confirmedNotice.title}</strong>
            <p>{confirmedNotice.text}</p>
          </>
        )}
      </div>

      {active ? (
        <article
          className="port-contract-active"
          aria-labelledby="port-active-cargo"
        >
          <div className="port-cargo-heading">
            <Package size={18} aria-hidden="true" />
            <h3 id="port-active-cargo" ref={activeHeadingRef} tabIndex={-1}>
              {active.contract.cargo}
            </h3>
            <span
              className={
                expired ? "port-contract-expired" : "port-contract-open"
              }
            >
              {expired ? "Délai expiré" : "En cours"}
            </span>
          </div>
          <ContractRoute
            origin={islandName(active.contract.originId)}
            destination={islandName(active.contract.destinationId)}
          />
          <ContractTerms
            contract={active.contract}
            dueAt={active.dueAt}
            remainder={remainder}
          />

          {deliverReason && (
            <p className="port-contract-block" id="port-delivery-reason">
              {deliverReason}
            </p>
          )}
          {abandonReason && abandonReason !== deliverReason && (
            <p className="port-contract-block" id="port-abandon-reason">
              {abandonReason}
            </p>
          )}
          {!expired && state.location !== active.contract.destinationId && (
            <a
              className="port-contract-map-link"
              href={`#voyage-island-${active.contract.destinationId}`}
            >
              <MapPin size={16} aria-hidden="true" /> Voir la destination sur la
              carte
            </a>
          )}

          <div className="port-contract-actions">
            <button
              type="button"
              className="port-contract-main"
              disabled={deliverReason !== null}
              aria-describedby={
                deliverReason ? "port-delivery-reason" : undefined
              }
              onClick={() => perform(deliverContract(state), "deliver")}
            >
              Livrer la cargaison
            </button>
            <button
              type="button"
              className="port-contract-secondary"
              ref={abandonRef}
              disabled={abandonReason !== null}
              aria-expanded={confirmationOpen}
              aria-describedby={
                abandonReason
                  ? abandonReason === deliverReason
                    ? "port-delivery-reason"
                    : "port-abandon-reason"
                  : undefined
              }
              onClick={() => setConfirming(state)}
            >
              Abandonner le contrat
            </button>
          </div>

          {confirmationOpen && (
            <div
              className="port-contract-confirmation"
              role="group"
              aria-labelledby="port-abandon-question"
            >
              <p id="port-abandon-question">
                L’abandon prend 1 h. La caution de{" "}
                {formatPieces(active.contract.deposit)} sera perdue.
              </p>
              <div className="port-contract-actions">
                <button
                  type="button"
                  className="port-contract-secondary"
                  ref={cancelRef}
                  onClick={() => {
                    setConfirming(null);
                    abandonRef.current?.focus();
                  }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="port-contract-danger"
                  onClick={() => perform(abandonContract(state), "abandon")}
                >
                  Confirmer l’abandon
                </button>
              </div>
            </div>
          )}
        </article>
      ) : offers.length > 0 ? (
        <div className="port-contract-offers">
          {offers.map((contract, index) => {
            const cargoId = `port-cargo-${index}`;
            const reasonId = `port-block-${index}`;
            const origin = islandName(contract.originId);
            const destination = islandName(contract.destinationId);
            const reason = getContractBlockReason(state, "accept", contract.id);
            const fare =
              getCaravanForecast(state, contract.destinationId)?.cost.coins ??
              getTravelCost(state).coins;
            const shortage = contract.deposit + fare - state.stats.coins;
            const warning =
              shortage > 0
                ? `Après la caution, il vous manquera ${shortage === 1 ? "1 pièce" : formatPieces(shortage)} pour partir.`
                : null;
            const departureNotice = reason ?? warning;
            return (
              <article
                className="port-contract-offer"
                aria-labelledby={cargoId}
                key={contract.id}
              >
                <div className="port-cargo-heading">
                  <Package size={18} aria-hidden="true" />
                  <h3 id={cargoId}>{contract.cargo}</h3>
                </div>
                <ContractRoute origin={origin} destination={destination} />
                <ContractTerms contract={contract} />
                {departureNotice && (
                  <p className="port-contract-block" id={reasonId}>
                    {departureNotice}
                  </p>
                )}
                <button
                  type="button"
                  className="port-contract-main"
                  aria-label={`Accepter le contrat pour ${destination}`}
                  aria-describedby={departureNotice ? reasonId : undefined}
                  disabled={reason !== null}
                  onClick={() =>
                    perform(takeContract(state, contract.id), "accept")
                  }
                >
                  Accepter le contrat{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="port-contract-note">
          {state.location === skypiea.id
            ? "Les contrats maritimes sont proposés à Jaya."
            : "Aucun contrat disponible dans ce port."}
        </p>
      )}
    </section>
  );
}
