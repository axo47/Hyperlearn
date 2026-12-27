import { listLanguages, setLanguage, useLanguage, useText } from "../text/useText";
import "./LanguageSwitch.css";

export function LanguageSwitch() {
  const text = useText();
  const chosen = useLanguage();
  return (
    <div className="LanguageSwitch" role="group" aria-label={text.language}>
      {listLanguages().map(({ language, name }) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-pressed={language === chosen}
          onClick={() => setLanguage(language)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
