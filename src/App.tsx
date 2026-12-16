import {
  Anchor,
  Compass,
  Download,
  FolderOpen,
  Plus,
  Save,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import { Setup } from "./Setup";
import { clearSetupDraft, readSetupDraft } from "./setupDraft";
import { Voyage } from "./Voyage";
import {
  startGame,
  type Character,
  type GameState,
  type WorldConfig,
} from "./sim";
import { decodeSave, encodeSave, storageKey } from "./storage";

type LoadedSave = { game: GameState | null; message: string };

function loadSave(): LoadedSave {
  try {
    const data = localStorage.getItem(storageKey);
    return { game: data ? decodeSave(data) : null, message: "" };
  } catch {
    return {
      game: null,
      message: "La sauvegarde locale est inaccessible ou invalide.",
    };
  }
}

export function App() {
  const [loaded] = useState(loadSave);
  const [game, setGame] = useState(loaded.game);
  const [showSetup, setShowSetup] = useState(!loaded.game);
  const [hasDraft, setHasDraft] = useState(() => Boolean(readSetupDraft()));
  const [storageNotice, setStorageNotice] = useState(loaded.message);
  const [dialogNotice, setDialogNotice] = useState("");
  const [importing, setImporting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  function save(next: GameState) {
    setGame(next);
    try {
      localStorage.setItem(storageKey, encodeSave(next));
      setStorageNotice("");
      return true;
    } catch {
      setStorageNotice(
        "Le navigateur n’a pas pu enregistrer votre partie. Exportez-la pour la conserver.",
      );
      return false;
    }
  }

  function focusView(headingId: string) {
    requestAnimationFrame(() => {
      document.getElementById(headingId)?.focus({ preventScroll: true });
    });
  }

  function showVoyage(next: GameState) {
    setHasDraft(Boolean(readSetupDraft()));
    setShowSetup(false);
    window.scrollTo({ top: 0 });
    if (!next.pendingEvent) focusView("voyage-title");
  }

  function start(world: WorldConfig, character: Character) {
    if (
      game &&
      !window.confirm(
        "Remplacer la partie locale par cette nouvelle aventure ?",
      )
    )
      return;
    const next = startGame(world, character);
    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
    if (save(next)) clearSetupDraft();
    showVoyage(next);
  }

  function openSaves(event: MouseEvent<HTMLButtonElement>) {
    event.currentTarget.focus({ preventScroll: true });
    setDialogNotice("");
    dialog.current?.showModal();
  }

  function exportSave() {
    if (!game) return;
    const url = URL.createObjectURL(
      new Blob([encodeSave(game)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "life-simulator-sauvegarde.json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importSave(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || importing) return;
    setImporting(true);
    setDialogNotice("");
    try {
      if (file.size > 2_000_000)
        throw new Error("Ce fichier de sauvegarde dépasse 2 Mo.");
      const next = decodeSave(await file.text());
      if (
        game &&
        !window.confirm("Remplacer la partie locale par cette sauvegarde ?")
      )
        return;
      save(next);
      showVoyage(next);
      dialog.current?.close();
    } catch (error) {
      setDialogNotice(
        error instanceof SyntaxError
          ? "Le fichier ne contient pas de JSON valide."
          : error instanceof Error
            ? error.message
            : "Import impossible.",
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      <header className="site-header">
        <div className="header-inner">
          <div className="wordmark">
            <span className="wordmark-icon" aria-hidden="true">
              <Compass size={25} strokeWidth={1.6} />
            </span>
            <div>
              <strong>ONE PIECE</strong>
              <small>LIFE SIMULATOR</small>
            </div>
          </div>
          <div className="header-actions">
            {game && (
              <button
                className="header-button"
                type="button"
                onClick={() => {
                  if (showSetup) showVoyage(game);
                  else {
                    setShowSetup(true);
                    window.scrollTo({ top: 0 });
                    focusView("hero-title");
                  }
                }}
              >
                {showSetup ? <Compass size={17} /> : <Plus size={17} />}
                <span>
                  {showSetup
                    ? "Reprendre"
                    : hasDraft
                      ? "Reprendre la création"
                      : "Nouvelle partie"}
                </span>
              </button>
            )}
            <button
              type="button"
              className="header-button"
              aria-haspopup="dialog"
              onClick={openSaves}
            >
              <FolderOpen size={17} /> <span>Sauvegardes</span>
            </button>
          </div>
        </div>
      </header>

      {storageNotice && (
        <div className="storage-warning" role="alert">
          {storageNotice}
        </div>
      )}
      {showSetup || !game ? (
        <Setup onStart={start} />
      ) : (
        <main id="main-content">
          <Voyage state={game} onChange={save} onOpenSaves={openSaves} />
        </main>
      )}

      <footer className="site-footer">
        <div>
          <Anchor size={15} aria-hidden="true" /> ONE PIECE — LIFE SIMULATOR
        </div>
        <span>
          <Save size={14} aria-hidden="true" /> Progression enregistrée sur cet
          appareil
        </span>
      </footer>

      <dialog className="save-dialog" ref={dialog} aria-labelledby="save-title">
        <div className="dialog-heading">
          <span className="section-icon">
            <FolderOpen size={21} />
          </span>
          <h2 id="save-title">Sauvegardes</h2>
          <form method="dialog">
            <button className="icon-button" aria-label="Fermer">
              <X size={20} />
            </button>
          </form>
        </div>
        <p>
          {game
            ? `${game.character.name} · Jour ${game.day}, ${game.hour} h`
            : "Aucune partie en cours sur cet appareil."}
        </p>
        <button
          className="button secondary"
          type="button"
          disabled={!game}
          onClick={exportSave}
        >
          <Download size={17} /> Exporter la sauvegarde
        </button>
        <label className="import-label" htmlFor="import-save">
          <Upload size={17} /> Importer une sauvegarde
        </label>
        <input
          id="import-save"
          type="file"
          accept=".json,application/json"
          disabled={importing}
          onChange={importSave}
        />
        {dialogNotice && (
          <p className="validation-message" role="alert">
            {dialogNotice}
          </p>
        )}
      </dialog>
    </>
  );
}
