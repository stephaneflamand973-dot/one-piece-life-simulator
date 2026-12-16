import { memo } from "react";
import { Fragment, useEffect, useRef, useState, type Ref } from "react";
import {
  Clock3,
  Coins,
  HandHeart,
  Handshake,
  UsersRound,
  Zap,
} from "lucide-react";
import {
  applyContactAction,
  contactServiceThreshold,
  getPortContact,
  maxContactTrust,
  type ContactAction,
  type ContactActionKind,
  type GameState,
} from "./sim";
import { statNames } from "./sim/model";
import "./port-contacts.css";

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });

function ContactActionCard({
  kind,
  action,
  gainsTrust,
  buttonRef,
  onAction,
}: {
  kind: ContactActionKind;
  action: ContactAction;
  gainsTrust: boolean;
  buttonRef: Ref<HTMLButtonElement>;
  onAction: () => void;
}) {
  const { cost, effects, blockReason, label, description } = action;
  const Icon = kind === "help" ? HandHeart : Handshake;
  const id = `port-contact-${kind}`;
  const statEffects = effects.filter(
    ({ stat, min, max }) =>
      !(
        (stat === "energy" || stat === "coins") &&
        min === max &&
        min === -cost[stat]
      ),
  );
  const hasEffects = gainsTrust || statEffects.length > 0;

  return (
    <div className={`port-contact-action port-contact-${kind}`}>
      <dl className="port-contact-forecast">
        <div id={`${id}-cost`}>
          <dt>Coût</dt>
          <dd>
            <span>
              <Clock3 size={14} aria-hidden="true" />
              {cost.hours} h
            </span>
            {cost.energy > 0 && (
              <span>
                <Zap size={14} aria-hidden="true" />
                {cost.energy} énergie
              </span>
            )}
            {cost.coins > 0 && (
              <span>
                <Coins size={14} aria-hidden="true" />
                {cost.coins} pièces
              </span>
            )}
          </dd>
        </div>
        {hasEffects && (
          <div id={`${id}-effects`}>
            <dt>Effets prévus</dt>
            <dd>
              {gainsTrust && (
                <span className="port-contact-gain">+1 confiance</span>
              )}
              {statEffects.map(({ stat, min, max }) => (
                <span
                  key={stat}
                  className={
                    min >= 0 ? "port-contact-gain" : "port-contact-loss"
                  }
                >
                  {min === max
                    ? formatDelta.format(max)
                    : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
                  {statNames[stat]}
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      <button
        type="button"
        className="port-contact-button"
        disabled={blockReason !== null}
        aria-describedby={`${id}-description ${id}-cost${hasEffects ? ` ${id}-effects` : ""}${blockReason ? ` ${id}-reason` : ""}`}
        onClick={onAction}
        ref={buttonRef}
      >
        <Icon size={16} aria-hidden="true" />
        {label}
      </button>
      {blockReason && (
        <p className="port-contact-loss" id={`${id}-reason`}>
          {blockReason}
        </p>
      )}
      <p className="port-contact-description" id={`${id}-description`}>
        {description}
      </p>
    </div>
  );
}

export const PortContacts = memo(function PortContacts({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { name, role, description, rank, trust, actions } =
    getPortContact(state);
  const [notice, setNotice] = useState<{
    state: GameState;
    kind: ContactActionKind;
    hadFocus: boolean;
  } | null>(null);
  const helpRef = useRef<HTMLButtonElement>(null);
  const serviceRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const result = notice?.state === state ? notice : null;
  const actionOrder: ContactActionKind[] =
    trust >= contactServiceThreshold
      ? ["service", "help"]
      : ["help", "service"];

  useEffect(() => {
    if (!result) return;
    const button =
      result.kind === "help" ? helpRef.current : serviceRef.current;
    if (result.hadFocus && button?.disabled) {
      statusRef.current?.focus({ preventScroll: true });
    }
    statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  function handleAction(kind: ContactActionKind) {
    const next = applyContactAction(state, kind);
    if (next === state) return;
    const button = kind === "help" ? helpRef.current : serviceRef.current;
    setNotice({
      state: next,
      kind,
      hadFocus: document.activeElement === button,
    });
    onChange(next);
  }

  return (
    <section className="port-contacts" aria-labelledby="port-contacts-title">
      <h2 id="port-contacts-title" tabIndex={-1}>
        <UsersRound size={23} aria-hidden="true" />
        Contacts du port
      </h2>

      <div className="port-contact-profile">
        <div>
          <h3>{name}</h3>
          <p className="port-contact-role">{role}</p>
        </div>
        <div className="port-contact-relationship">
          <dl>
            <div>
              <dt>Relation</dt>
              <dd>{rank}</dd>
            </div>
            <div>
              <dt>Confiance</dt>
              <dd>
                {trust} / {maxContactTrust}
              </dd>
            </div>
          </dl>
          <progress value={trust} max={maxContactTrust} aria-hidden="true" />
        </div>
      </div>

      <div className="port-contact-actions">
        {actionOrder.map((kind) => (
          <Fragment key={kind}>
            <ContactActionCard
              kind={kind}
              action={actions[kind]}
              gainsTrust={kind === "help" && trust < maxContactTrust}
              buttonRef={kind === "help" ? helpRef : serviceRef}
              onAction={() => handleAction(kind)}
            />
            {(result?.kind ?? actionOrder[0]) === kind && (
              <div
                className="port-contact-output"
                role="status"
                aria-label="Suivi du contact"
                aria-live="off"
                tabIndex={-1}
                ref={statusRef}
              >
                {result && (
                  <>
                    <strong>{result.state.journal[0].title}</strong>
                    <p>{result.state.journal[0].text}</p>
                  </>
                )}
              </div>
            )}
          </Fragment>
        ))}
      </div>
      <div className="port-contact-notes">
        <p>{description}</p>
        <p>Un coup de main et un service par jour de jeu dans ce port.</p>
        {trust < contactServiceThreshold && (
          <p>
            Le service se débloque à {contactServiceThreshold} points de
            confiance.
          </p>
        )}
      </div>
    </section>
  );
});
