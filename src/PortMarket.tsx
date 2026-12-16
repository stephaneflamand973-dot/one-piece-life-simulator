import { memo, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  MapPin,
  Route,
  Scale,
  Ship,
} from "lucide-react";
import {
  getCargoLoad,
  getMarketBlockReason,
  getMarketQuotes,
  getTravelCost,
  marketCapacity,
  tradeMarket,
  travelBlockReason,
  type GameState,
  type MarketGoodId,
  type MarketQuote,
} from "./sim";
import { getCaravanForecast } from "./sim/alabasta";
import {
  getRegionalPorts,
  getRegionPassageBlockReason,
} from "./sim/grand-line";
import "./port-market.css";

type MarketAction = "buy" | "sell";
type MarketNotice = {
  action: MarketAction;
  state: GameState;
  title: string;
  text: string;
  hadFocus: boolean;
};

const formatNumber = new Intl.NumberFormat("fr");
const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });
const formatPieces = (coins: number) => `${formatNumber.format(coins)} pièces`;

function MarketRouteComparison({
  state,
  quote,
  quantity,
  buyReason,
}: {
  state: GameState;
  quote: MarketQuote;
  quantity: number | null;
  buyReason: string | null;
}) {
  const seaPassage = getTravelCost(state);
  const carried = quantity !== null && quantity <= quote.quantity;
  const baseline = carried ? quote.sell : quote.buy;
  const caravanDeparture =
    !carried && quantity !== null && !buyReason
      ? tradeMarket(state, "buy", quote.id, quantity)
      : state;
  const routes = getRegionalPorts(state)
    .flatMap((island) => {
      if (
        island.id === state.location ||
        getRegionPassageBlockReason(state, island.id) !== null
      )
        return [];
      const remote = getMarketQuotes(state, island.id).find(
        ({ id }) => id === quote.id,
      );
      if (!remote) return [];
      const caravan = getCaravanForecast(caravanDeparture, island.id);
      const passage = caravan?.cost ?? seaPassage;
      return [
        {
          island,
          caravan,
          passage,
          sell: remote.sell,
          margin:
            quantity === null
              ? null
              : (remote.sell - baseline) * quantity - passage.coins,
        },
      ];
    })
    .sort(
      (left, right) =>
        (right.margin ?? right.sell) - (left.margin ?? left.sell),
    );
  if (routes.length === 0) return null;

  const best = routes[0];
  const mixedRoutes = routes.some(
    (route) => Boolean(route.caravan) !== Boolean(best.caravan),
  );
  const PassageIcon = best.caravan ? Route : Ship;
  const positiveMargin =
    best.margin !== null && best.margin > 0 ? best.margin : null;
  const passageReason = best.caravan
    ? best.caravan.blockReason
    : travelBlockReason(state, best.island.id);
  let departureReason = carried ? passageReason : buyReason || passageReason;
  if (!best.caravan && !departureReason && !carried && quantity !== null) {
    const shortage =
      quote.buy * quantity + best.passage.coins - state.stats.coins;
    if (shortage > 0) {
      departureReason = `Prévoyez ${formatPieces(shortage)} de plus pour acheter et partir.`;
    }
  }

  return (
    <section
      className="port-market-comparison"
      aria-labelledby="market-comparison-title"
    >
      <h3 id="market-comparison-title">Revendre dans un autre port</h3>
      <p className="port-market-note">
        {carried
          ? "Gain par rapport à une vente ici, après le prix d’un aller simple."
          : "La marge compte l’achat ici et un aller simple avant événements."}
      </p>
      {!mixedRoutes && (
        <p className="port-market-crossing">
          <PassageIcon size={15} aria-hidden="true" />
          <span>
            {best.caravan ? "Caravane" : "Traversée"} · {best.passage.hours} h ·{" "}
            {best.passage.energy} énergie · {formatPieces(best.passage.coins)}
          </span>
        </p>
      )}
      {positiveMargin !== null && (
        <div className="port-market-recommendation">
          <strong>
            {departureReason
              ? "Meilleur écart théorique"
              : "Destination la plus rentable"}
          </strong>
          <p>
            {best.island.name} · {formatDelta.format(positiveMargin)} pièces
          </p>
          {departureReason ? (
            <p className="port-market-reason">{departureReason}</p>
          ) : (
            <a href={`#voyage-island-${best.island.id}`}>
              <MapPin size={15} aria-hidden="true" />
              Voir {best.island.name} sur la carte
            </a>
          )}
        </div>
      )}
      <table className="port-market-table">
        <caption>Cours des autres ports</caption>
        <thead>
          <tr>
            <th scope="col">Port</th>
            <th scope="col">Vente à l’unité</th>
            <th scope="col">Marge après trajet</th>
            {mixedRoutes && <th scope="col">Trajet</th>}
          </tr>
        </thead>
        <tbody>
          {routes.map(({ island, caravan, passage, sell, margin }) => (
            <tr key={island.id}>
              <th scope="row">{island.name}</th>
              <td>{formatPieces(sell)}</td>
              <td
                className={
                  margin === null || margin === 0
                    ? undefined
                    : margin > 0
                      ? "port-market-gain"
                      : "port-market-loss"
                }
              >
                {margin === null ? "—" : `${formatDelta.format(margin)} pièces`}
              </td>
              {mixedRoutes && (
                <td>
                  {caravan ? "Caravane" : "Traversée"} · {passage.hours} h<br />
                  {formatPieces(passage.coins)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export const PortMarket = memo(function PortMarket({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const [good, setGood] = useState<MarketGoodId>("salt");
  const [amount, setAmount] = useState("1");
  const [notice, setNotice] = useState<MarketNotice | null>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  const sellRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const quotes = getMarketQuotes(state);
  const selected = quotes.find(({ id }) => id === good) ?? quotes[0];
  const load = getCargoLoad(state);
  const parsedAmount = Number(amount);
  const quantity =
    Number.isInteger(parsedAmount) &&
    parsedAmount >= 1 &&
    parsedAmount <= marketCapacity
      ? parsedAmount
      : null;
  const buyReason = selected
    ? getMarketBlockReason(state, "buy", selected.id, parsedAmount)
    : null;
  const sellReason = selected
    ? getMarketBlockReason(state, "sell", selected.id, parsedAmount)
    : null;
  const sharedReason = Boolean(buyReason) && buyReason === sellReason;
  const visibleNotice = notice?.state === state ? notice : null;

  useEffect(() => {
    if (!visibleNotice) return;
    const button =
      visibleNotice.action === "buy" ? buyRef.current : sellRef.current;
    if (visibleNotice.hadFocus && button?.disabled) {
      statusRef.current?.focus({ preventScroll: true });
    }
    statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [visibleNotice]);

  function handleTrade(action: MarketAction) {
    if (!selected || quantity === null) return;
    const next = tradeMarket(state, action, selected.id, quantity);
    if (next === state) return;
    const latest = next.journal[0];
    const button = action === "buy" ? buyRef.current : sellRef.current;
    setNotice({
      action,
      state: next,
      title: latest.title,
      text: latest.text,
      hadFocus: document.activeElement === button,
    });
    onChange(next);
  }

  return (
    <section className="port-market" aria-labelledby="voyage-market-title">
      <header className="port-market-heading">
        <h2 id="voyage-market-title" tabIndex={-1}>
          <Scale size={23} aria-hidden="true" />
          Marché du port
        </h2>
        <p>
          Cale{" "}
          <strong>
            {load} / {marketCapacity}
          </strong>
        </p>
      </header>

      {selected ? (
        <>
          <div className="port-market-columns">
            <div className="port-market-form">
              <div className="port-market-fields">
                <div>
                  <label htmlFor="market-good">Marchandise</label>
                  <select
                    id="market-good"
                    value={selected.id}
                    aria-describedby="market-selected-stock"
                    onChange={(event) =>
                      setGood(event.currentTarget.value as MarketGoodId)
                    }
                  >
                    {quotes.map(({ id, name }) => (
                      <option value={id} key={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="market-quantity">Quantité</label>
                  <input
                    id="market-quantity"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={marketCapacity}
                    step={1}
                    value={amount}
                    aria-invalid={quantity === null}
                    aria-describedby={
                      quantity === null && sharedReason
                        ? "market-shared-reason"
                        : undefined
                    }
                    onChange={(event) => setAmount(event.currentTarget.value)}
                  />
                </div>
              </div>

              <p className="port-market-note" id="market-selected-stock">
                {formatNumber.format(selected.quantity)} en cale · 1 h par
                transaction
              </p>
              <div className="port-market-actions">
                <div>
                  <dl id="market-buy-total">
                    <dt>Achat total</dt>
                    <dd>
                      {quantity === null
                        ? "—"
                        : formatPieces(selected.buy * quantity)}
                    </dd>
                  </dl>
                  <button
                    type="button"
                    className="port-market-buy"
                    ref={buyRef}
                    aria-describedby={
                      buyReason
                        ? `market-buy-total ${sharedReason ? "market-shared-reason" : "market-buy-reason"}`
                        : "market-buy-total"
                    }
                    disabled={buyReason !== null}
                    onClick={() => handleTrade("buy")}
                  >
                    <ArrowDownToLine size={15} aria-hidden="true" /> Acheter
                  </button>
                  {buyReason && !sharedReason && (
                    <p className="port-market-reason" id="market-buy-reason">
                      {buyReason}
                    </p>
                  )}
                </div>
                <div>
                  <dl id="market-sell-total">
                    <dt>Vente totale</dt>
                    <dd>
                      {quantity === null
                        ? "—"
                        : formatPieces(selected.sell * quantity)}
                    </dd>
                  </dl>
                  <button
                    type="button"
                    className="port-market-sell"
                    ref={sellRef}
                    aria-describedby={
                      sellReason
                        ? `market-sell-total ${sharedReason ? "market-shared-reason" : "market-sell-reason"}`
                        : "market-sell-total"
                    }
                    disabled={sellReason !== null}
                    onClick={() => handleTrade("sell")}
                  >
                    <ArrowUpFromLine size={15} aria-hidden="true" /> Vendre
                  </button>
                  {sellReason && !sharedReason && (
                    <p className="port-market-reason" id="market-sell-reason">
                      {sellReason}
                    </p>
                  )}
                </div>
              </div>

              {sharedReason && (
                <p className="port-market-reason" id="market-shared-reason">
                  {buyReason}
                </p>
              )}
              <div
                className="port-market-output"
                role="status"
                aria-label="Suivi du marché"
                aria-atomic="true"
                tabIndex={-1}
                ref={statusRef}
              >
                {visibleNotice && (
                  <>
                    <strong>{visibleNotice.title}</strong>
                    <p>{visibleNotice.text}</p>
                  </>
                )}
              </div>
            </div>

            <table className="port-market-table port-market-local-prices">
              <caption>Cours du port</caption>
              <thead>
                <tr>
                  <th scope="col">Marchandise</th>
                  <th scope="col" aria-label="Achat par unité en pièces">
                    Achat
                  </th>
                  <th scope="col" aria-label="Vente par unité en pièces">
                    Vente
                  </th>
                  <th scope="col">En cale</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr
                    key={quote.id}
                    className={
                      quote.id === selected.id
                        ? "port-market-selected"
                        : undefined
                    }
                  >
                    <th scope="row">{quote.name}</th>
                    <td>{formatNumber.format(quote.buy)}</td>
                    <td>{formatNumber.format(quote.sell)}</td>
                    <td>{formatNumber.format(quote.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <MarketRouteComparison
            state={state}
            quote={selected}
            quantity={quantity}
            buyReason={buyReason}
          />
        </>
      ) : (
        <p className="port-market-note">
          Aucune marchandise disponible dans ce port.
        </p>
      )}
    </section>
  );
});
