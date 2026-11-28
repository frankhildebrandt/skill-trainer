import type { Translations } from "./types";

const de = {
  "anthropic.notApiKey": "Anthropic Claude läuft nur mit einem API-Schlüssel. Die Sitzung meldete die Anmeldequelle „{source}“, deshalb wurde der Lauf abgebrochen.",
  "anthropic.keyRejected": "Die Anthropic API hat den API-Schlüssel abgelehnt (ungültig, gesperrt oder ohne Guthaben).",
  "anthropic.unknownModel": "Die Anthropic API kennt das Modell {model} nicht.",
  "anthropic.failed": "Der Claude-Agent ist fehlgeschlagen: {reason}",
};

export const anthropicMessages = {
  de,
  en: {
    "anthropic.notApiKey": "Anthropic Claude runs only with an API key. The session reported the credential source “{source}”, so the run was stopped.",
    "anthropic.keyRejected": "The Anthropic API rejected the API key (invalid, disabled or out of credit).",
    "anthropic.unknownModel": "The Anthropic API does not know the model {model}.",
    "anthropic.failed": "The Claude agent failed: {reason}",
  },
  fr: {
    "anthropic.notApiKey": "Anthropic Claude fonctionne uniquement avec une clé API. La session a signalé la source d’identification « {source} », l’exécution a donc été arrêtée.",
    "anthropic.keyRejected": "L’API Anthropic a refusé la clé API (invalide, désactivée ou sans crédit).",
    "anthropic.unknownModel": "L’API Anthropic ne connaît pas le modèle {model}.",
    "anthropic.failed": "L’agent Claude a échoué : {reason}",
  },
  it: {
    "anthropic.notApiKey": "Anthropic Claude funziona solo con una chiave API. La sessione ha indicato la fonte di autenticazione «{source}», quindi l’esecuzione è stata interrotta.",
    "anthropic.keyRejected": "L’API Anthropic ha rifiutato la chiave API (non valida, disattivata o senza credito).",
    "anthropic.unknownModel": "L’API Anthropic non conosce il modello {model}.",
    "anthropic.failed": "L’agente Claude non è riuscito: {reason}",
  },
  es: {
    "anthropic.notApiKey": "Anthropic Claude solo funciona con una clave API. La sesión indicó la fuente de credenciales «{source}», por lo que se detuvo la ejecución.",
    "anthropic.keyRejected": "La API de Anthropic rechazó la clave API (no válida, desactivada o sin saldo).",
    "anthropic.unknownModel": "La API de Anthropic no conoce el modelo {model}.",
    "anthropic.failed": "El agente Claude ha fallado: {reason}",
  },
  nl: {
    "anthropic.notApiKey": "Anthropic Claude werkt alleen met een API-sleutel. De sessie meldde de inlogbron ‘{source}’, daarom is de run gestopt.",
    "anthropic.keyRejected": "De Anthropic API heeft de API-sleutel geweigerd (ongeldig, uitgeschakeld of zonder tegoed).",
    "anthropic.unknownModel": "De Anthropic API kent het model {model} niet.",
    "anthropic.failed": "De Claude-agent is mislukt: {reason}",
  },
} satisfies Translations<typeof de>;
