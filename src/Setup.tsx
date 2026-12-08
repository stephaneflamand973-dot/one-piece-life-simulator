import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  Compass,
  Feather,
  Flag,
  LockKeyhole,
  LockKeyholeOpen,
  Map,
  MapPin,
  PencilLine,
  Sailboat,
  Shuffle,
  Sparkles,
  Sun,
  Timer,
  Waves,
  Wind,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import {
  applyArchetype,
  archetypes,
  characterOptions,
  defaultCharacter,
  defaultWorld,
  fields,
  randomizeCharacter,
  validCharacter,
} from "./creation";
import {
  describeCareer,
  describeCareerPractice,
  type Character,
  type WorldConfig,
} from "./sim";

import {
  clearSetupDraft,
  persistSetupDraft,
  readSetupDraft,
  type Locks,
  type Mode,
  type Stage,
} from "./setupDraft";

const steps = [
  { title: "Le monde", detail: "Définir l’univers", icon: Compass },
  { title: "Personnage", detail: "Créer votre alter ego", icon: Feather },
  { title: "Récapitulatif", detail: "Vérifier votre départ", icon: Flag },
] as const;
const climates = [
  {
    value: "temperate",
    label: "Tempéré",
    description: "Mers équilibrées",
    icon: Wind,
  },
  {
    value: "tropical",
    label: "Tropical",
    description: "Courants imprévisibles",
    icon: Sun,
  },
  {
    value: "harsh",
    label: "Rude",
    description: "Tempêtes fréquentes",
    icon: Waves,
  },
] as const;
const difficulties = [
  { value: "story", label: "Histoire", description: "Un départ confortable" },
  {
    value: "balanced",
    label: "Équilibré",
    description: "Risques et opportunités",
  },
  {
    value: "survival",
    label: "Survie",
    description: "Des ressources comptées",
  },
] as const;
const paces = [
  { value: "slow", label: "Lent", description: "Des journées plus longues" },
  { value: "normal", label: "Normal", description: "Le rythme de la marée" },
  { value: "fast", label: "Rapide", description: "Le temps file" },
] as const;
const modes = [
  {
    value: "custom",
    label: "Sur mesure",
    description: "Écrire chaque détail",
    icon: PencilLine,
  },
  {
    value: "archetype",
    label: "Archétype",
    description: "Partir d’un profil",
    icon: Flag,
  },
  {
    value: "random",
    label: "Aléatoire",
    description: "S’en remettre aux dés",
    icon: Shuffle,
  },
] as const;

function OptionGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly {
    value: T;
    label: string;
    description: string;
    icon?: typeof Compass;
  }[];
  onChange: (choice: T) => void;
}) {
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      <div className="choice-grid">
        {options.map(({ value: id, label, description, icon: Icon }) => (
          <label className="choice" key={id}>
            <input
              type="radio"
              name={legend}
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
            />
            <span className="choice-text">
              <strong>
                {Icon && <Icon size={16} aria-hidden="true" />} {label}
              </strong>
              <small>{description}</small>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SectionTitle({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="section-title">
      <span className="section-icon">{icon}</span>
      <div>
        <h2 id="setup-stage-title" tabIndex={-1}>
          {title}
        </h2>
        <p>{children}</p>
      </div>
    </div>
  );
}

export function Setup({
  onStart,
}: {
  onStart: (world: WorldConfig, character: Character) => void;
}) {
  const [initialDraft] = useState(readSetupDraft);
  const [stage, setStage] = useState<Stage>(initialDraft?.stage ?? 0);
  const [world, setWorld] = useState(initialDraft?.world ?? defaultWorld);
  const [character, setCharacter] = useState(
    initialDraft?.character ?? defaultCharacter,
  );
  const [mode, setMode] = useState<Mode>(initialDraft?.mode ?? "custom");
  const [preset, setPreset] = useState(initialDraft?.preset ?? 0);
  const [locks, setLocks] = useState<Locks>(initialDraft?.locks ?? {});
  const [draw, setDraw] = useState(initialDraft?.draw ?? 0);
  const [notice, setNotice] = useState("");
  const [draftActive, setDraftActive] = useState(Boolean(initialDraft));

  useEffect(() => {
    if (draftActive) {
      persistSetupDraft({ stage, world, character, mode, preset, locks, draw });
    }
  }, [draftActive, stage, world, character, mode, preset, locks, draw]);
  const worldReady = world.seed.trim().length > 0;
  const characterReady = validCharacter(character);
  const careerDescription = describeCareer(character.career);
  const careerPractice = describeCareerPractice(character.career);
  const climate = climates.find(
    (option) => option.value === world.climate,
  )!.label;
  const difficulty = difficulties.find(
    (option) => option.value === world.difficulty,
  )!.label;
  const pace = paces.find((option) => option.value === world.pace)!.label;

  function editWorld<Key extends keyof WorldConfig>(
    key: Key,
    value: WorldConfig[Key],
  ) {
    setDraftActive(true);
    setWorld({ ...world, [key]: value });
    if (key === "seed") {
      setDraw(0);
      setNotice("");
    }
  }

  function editCharacter<Key extends keyof Character>(
    key: Key,
    value: Character[Key],
  ) {
    setCharacter({ ...character, [key]: value });
  }

  function reroll(only?: keyof Character) {
    setCharacter(
      randomizeCharacter(character, world.seed.trim(), draw, locks, only),
    );
    setDraw(draw + 1);
    setNotice(
      only
        ? `${fields.find((field) => field.key === only)!.label} a été tiré à nouveau.`
        : "Les champs déverrouillés ont été tirés à nouveau.",
    );
  }

  function applyPreset(index: number) {
    setPreset(index);
    setCharacter(applyArchetype(character, archetypes[index].character, locks));
    setNotice(`Archétype appliqué · ${archetypes[index].label}.`);
  }

  function selectMode(next: Mode) {
    setMode(next);
    if (next === "archetype") applyPreset(preset);
    if (next === "random") reroll();
  }

  function focusStage() {
    requestAnimationFrame(() => {
      document
        .getElementById("setup-stage-title")
        ?.focus({ preventScroll: true });
      document
        .getElementById("creation-steps")
        ?.scrollIntoView({ block: "nearest" });
    });
  }

  function goTo(next: Stage) {
    if (next === stage) return;
    setDraftActive(true);
    setStage(next);
    setNotice("");
    focusStage();
  }

  function discardDraft() {
    if (!window.confirm("Effacer ce brouillon de création ?")) return;
    clearSetupDraft();
    setDraftActive(false);
    setWorld(defaultWorld);
    setCharacter(defaultCharacter);
    setMode("custom");
    setPreset(0);
    setLocks({});
    setDraw(0);
    setNotice("");
    focusStage();
  }

  function start() {
    const cleanedCharacter = {
      ...character,
      name: character.name.trim(),
      pronouns: character.pronouns.trim(),
      origin: character.origin.trim(),
      career: character.career.trim(),
      temperament: character.temperament.trim(),
      ambition: character.ambition.trim(),
      appearance: character.appearance.trim(),
    };
    onStart({ ...world, seed: world.seed.trim() }, cleanedCharacter);
  }

  return (
    <main className="site-content" id="main-content">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-content">
          <div className="hero-kicker">
            <Compass size={15} aria-hidden="true" /> SIMULATEUR DE VIE MARITIME
          </div>
          <h1 id="hero-title" tabIndex={-1}>
            L’appel du large<span>.</span>
          </h1>
          <p>
            Un monde à façonner. Une vie à inventer.
            <br />
            Quelle route tracerez-vous à l’horizon&nbsp;?
          </p>
        </div>
        <div className="hero-coordinate" aria-hidden="true">
          <span /> MER DE L’AUBE <span />
        </div>
      </section>

      <nav
        className="steps"
        id="creation-steps"
        aria-label="Étapes de création"
      >
        {steps.map(({ title, detail, icon: Icon }, index) => (
          <button
            className={index === stage ? "step active" : "step"}
            type="button"
            key={title}
            aria-label={title}
            aria-current={index === stage ? "step" : undefined}
            disabled={
              (index === 1 && !worldReady) ||
              (index === 2 && (!worldReady || !characterReady))
            }
            onClick={() => goTo(index as Stage)}
          >
            <span className="step-emblem">
              <Icon size={19} aria-hidden="true" />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{detail}</small>
            </span>
            {index === stage && (
              <span className="step-dot" aria-hidden="true" />
            )}
          </button>
        ))}
      </nav>

      <div className="setup-layout">
        <section className="main-card">
          {stage === 0 && (
            <>
              <SectionTitle
                icon={<Map size={23} />}
                title="Configuration du monde"
              >
                Définissez les conditions de votre aventure.
              </SectionTitle>
              <div className="card-body">
                <label className="field" htmlFor="seed">
                  <span>Graine du monde</span>
                  <span className="seed-input">
                    <Compass size={17} aria-hidden="true" />
                    <input
                      id="seed"
                      value={world.seed}
                      maxLength={60}
                      onChange={(event) =>
                        editWorld("seed", event.target.value)
                      }
                    />
                  </span>
                  <small>
                    Une même graine et les mêmes choix recréent la même
                    aventure.
                  </small>
                </label>
                <OptionGroup
                  legend="Climat"
                  value={world.climate}
                  options={climates}
                  onChange={(id) => editWorld("climate", id)}
                />
                <OptionGroup
                  legend="Difficulté"
                  value={world.difficulty}
                  options={difficulties}
                  onChange={(id) => editWorld("difficulty", id)}
                />
                <OptionGroup
                  legend="Rythme du temps"
                  value={world.pace}
                  options={paces}
                  onChange={(id) => editWorld("pace", id)}
                />
              </div>
            </>
          )}

          {stage === 1 && (
            <>
              <SectionTitle
                icon={<Feather size={23} />}
                title="Création du personnage"
              >
                Choisissez un point de départ. Chaque détail reste modifiable.
              </SectionTitle>
              <div className="card-body">
                <OptionGroup
                  legend="Mode de création"
                  value={mode}
                  options={modes}
                  onChange={selectMode}
                />
                {mode === "archetype" && (
                  <label className="field">
                    <span>Profil de départ</span>
                    <select
                      value={preset}
                      onChange={(event) =>
                        applyPreset(Number(event.target.value))
                      }
                    >
                      {archetypes.map(({ label }, index) => (
                        <option key={label} value={index}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="draw-toolbar">
                  <p>Verrouillez les détails que vous voulez garder.</p>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={fields.every(({ key }) => locks[key])}
                    onClick={() => reroll()}
                  >
                    <Shuffle size={16} aria-hidden="true" /> Tout tirer
                  </button>
                </div>
                <div className="character-fields">
                  {fields.map(({ key, label }) => (
                    <div
                      className={
                        key === "appearance" || key === "ambition"
                          ? "field field-wide"
                          : "field"
                      }
                      key={key}
                    >
                      <label htmlFor={key}>{label}</label>
                      <div className="field-control">
                        {key === "age" ? (
                          <input
                            type="number"
                            id={key}
                            min={18}
                            max={70}
                            value={
                              Number.isNaN(character.age) ? "" : character.age
                            }
                            onChange={(event) =>
                              editCharacter(key, event.target.valueAsNumber)
                            }
                          />
                        ) : (
                          <input
                            id={key}
                            value={character[key]}
                            aria-describedby={
                              key === "career"
                                ? "career-description"
                                : undefined
                            }
                            maxLength={key === "appearance" ? 140 : 64}
                            list={key === "name" ? undefined : `options-${key}`}
                            onChange={(event) =>
                              editCharacter(key, event.target.value)
                            }
                          />
                        )}
                        {key !== "name" && key !== "age" && (
                          <datalist id={`options-${key}`}>
                            {characterOptions[key].map((option) => (
                              <option key={option} value={option} />
                            ))}
                          </datalist>
                        )}
                        <button
                          className="icon-button"
                          type="button"
                          aria-label={`Tirer ${label}`}
                          title={`Tirer ${label}`}
                          onClick={() => reroll(key)}
                          disabled={locks[key]}
                        >
                          <Shuffle size={16} />
                        </button>
                        <button
                          className={
                            locks[key] ? "icon-button locked" : "icon-button"
                          }
                          type="button"
                          aria-label={`${locks[key] ? "Déverrouiller" : "Verrouiller"} ${label}`}
                          title={`${locks[key] ? "Déverrouiller" : "Verrouiller"} ${label}`}
                          onClick={() =>
                            setLocks({ ...locks, [key]: !locks[key] })
                          }
                        >
                          {locks[key] ? (
                            <LockKeyhole size={16} />
                          ) : (
                            <LockKeyholeOpen size={16} />
                          )}
                        </button>
                      </div>
                      {key === "career" && (
                        <small
                          className="career-setup-hint"
                          id="career-description"
                        >
                          {careerDescription && (
                            <span>{careerDescription}</span>
                          )}
                          <span>{careerPractice}</span>
                        </small>
                      )}
                    </div>
                  ))}
                </div>
                <div className="field-note" role="status">
                  {notice || (draw > 0 ? `Tirages effectués · ${draw}` : "")}
                </div>
                {!characterReady && (
                  <p className="validation-message">
                    Renseignez chaque champ et choisissez un âge compris entre
                    18 et 70 ans.
                  </p>
                )}
              </div>
            </>
          )}

          {stage === 2 && (
            <>
              <SectionTitle
                icon={<Flag size={23} />}
                title="Prêt à lever l’ancre ?"
              >
                Vérifiez le monde et le personnage avec lesquels vous
                commencerez.
              </SectionTitle>
              <div className="card-body recap">
                <div>
                  <h3>Le monde</h3>
                  <dl>
                    <dt>Graine</dt>
                    <dd>{world.seed}</dd>
                    <dt>Climat</dt>
                    <dd>{climate}</dd>
                    <dt>Difficulté</dt>
                    <dd>{difficulty}</dd>
                    <dt>Rythme</dt>
                    <dd>{pace}</dd>
                  </dl>
                </div>
                <div>
                  <h3>Personnage</h3>
                  <dl>
                    {fields.map(({ key, label }) => (
                      <div className="recap-row" key={key}>
                        <dt>{label}</dt>
                        <dd>
                          {character[key]}
                          {key === "career" && (
                            <small className="recap-career-description career-setup-hint">
                              {careerDescription && (
                                <span>{careerDescription}</span>
                              )}
                              <span>{careerPractice}</span>
                            </small>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </>
          )}

          <div className="card-footer">
            {stage > 0 ? (
              <button
                className="button secondary"
                type="button"
                onClick={() => goTo(stage === 1 ? 0 : 1)}
              >
                <ArrowLeft size={17} /> Retour
              </button>
            ) : draftActive ? (
              <button
                className="button secondary"
                type="button"
                onClick={discardDraft}
              >
                Effacer le brouillon
              </button>
            ) : (
              <span />
            )}
            {stage < 2 ? (
              <button
                className="button primary"
                type="button"
                disabled={stage === 0 ? !worldReady : !characterReady}
                onClick={() => goTo(stage === 0 ? 1 : 2)}
              >
                Suivant <ArrowRight size={17} />
              </button>
            ) : (
              <button className="button primary" type="button" onClick={start}>
                Prendre le large <Sailboat size={18} />
              </button>
            )}
          </div>
        </section>

        <aside className="setup-aside">
          <div className="world-card">
            <div className="world-art" aria-hidden="true">
              <span className="chart-orbit outer" />
              <span className="chart-orbit inner" />
              <span className="chart-axis x" />
              <span className="chart-axis y" />
              <span className="chart-north">N</span>
              <Compass size={67} strokeWidth={0.75} />
              <span className="chart-star star-one">✦</span>
              <span className="chart-star star-two">✦</span>
            </div>
            <div className="world-summary">
              <h2>{stage === 0 ? "Votre monde" : "Votre départ"}</h2>
              <dl>
                {stage > 0 && (
                  <div>
                    <dt>
                      <Feather size={16} /> Personnage
                    </dt>
                    <dd>{character.name || "—"}</dd>
                  </div>
                )}
                <div>
                  <dt>
                    <MapPin size={16} /> Graine
                  </dt>
                  <dd className="seed-value">{world.seed || "—"}</dd>
                </div>
                <div>
                  <dt>
                    <Wind size={16} /> Climat
                  </dt>
                  <dd>{climate}</dd>
                </div>
                <div>
                  <dt>
                    <Anchor size={16} /> Difficulté
                  </dt>
                  <dd>{difficulty}</dd>
                </div>
                <div>
                  <dt>
                    <Timer size={16} /> Rythme
                  </dt>
                  <dd>{pace}</dd>
                </div>
              </dl>
            </div>
          </div>
          <div className="tip-card">
            <Sparkles size={18} />
            <p>
              <strong>Le conseil du navigateur</strong>Votre carrière façonne
              vos premiers pas. Vos choix en mer feront le reste.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
