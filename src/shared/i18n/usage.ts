import type { Translations } from "./types";

const de = {
  "usage.title": "Verbrauch",
  "usage.tokens": "{tokens} Tokens",
  "usage.detail": "{input} Eingabe, davon {cached} aus dem Cache · {output} Ausgabe",
  "usage.target": "Zielmodell",
  "usage.optimizer": "Optimierer",
  "usage.total": "Gesamt",
  "usage.live": "Verbrauch bisher: {usage}",
  "usage.analysis": "Verbrauch der Analyse: {usage}",
  "usage.none": "Der Anbieter hat keinen Verbrauch gemeldet.",
  "usage.costNote": "Beträge stammen vom Anbieter. Meldet er keine, stehen hier nur Tokens.",
};

const en: Record<keyof typeof de, string> = {
  "usage.title": "Usage",
  "usage.tokens": "{tokens} tokens",
  "usage.detail": "{input} input, {cached} of them from cache · {output} output",
  "usage.target": "Target model",
  "usage.optimizer": "Optimizer",
  "usage.total": "Total",
  "usage.live": "Usage so far: {usage}",
  "usage.analysis": "Analysis usage: {usage}",
  "usage.none": "The provider reported no usage.",
  "usage.costNote": "Amounts come from the provider. When it reports none, only tokens are shown.",
};

const fr: Record<keyof typeof de, string> = {
  "usage.title": "Consommation",
  "usage.tokens": "{tokens} jetons",
  "usage.detail": "{input} en entrée, dont {cached} depuis le cache · {output} en sortie",
  "usage.target": "Modèle cible",
  "usage.optimizer": "Optimiseur",
  "usage.total": "Total",
  "usage.live": "Consommation jusqu’ici : {usage}",
  "usage.analysis": "Consommation de l’analyse : {usage}",
  "usage.none": "Le fournisseur n’a signalé aucune consommation.",
  "usage.costNote": "Les montants viennent du fournisseur. S’il n’en indique pas, seuls les jetons s’affichent.",
};

const it: Record<keyof typeof de, string> = {
  "usage.title": "Consumo",
  "usage.tokens": "{tokens} token",
  "usage.detail": "{input} in ingresso, di cui {cached} dalla cache · {output} in uscita",
  "usage.target": "Modello target",
  "usage.optimizer": "Ottimizzatore",
  "usage.total": "Totale",
  "usage.live": "Consumo finora: {usage}",
  "usage.analysis": "Consumo dell’analisi: {usage}",
  "usage.none": "Il provider non ha segnalato alcun consumo.",
  "usage.costNote": "Gli importi provengono dal provider. Se non ne indica, vengono mostrati solo i token.",
};

const es: Record<keyof typeof de, string> = {
  "usage.title": "Consumo",
  "usage.tokens": "{tokens} tokens",
  "usage.detail": "{input} de entrada, {cached} de ellos desde la caché · {output} de salida",
  "usage.target": "Modelo objetivo",
  "usage.optimizer": "Optimizador",
  "usage.total": "Total",
  "usage.live": "Consumo hasta ahora: {usage}",
  "usage.analysis": "Consumo del análisis: {usage}",
  "usage.none": "El proveedor no informó de ningún consumo.",
  "usage.costNote": "Los importes proceden del proveedor. Si no indica ninguno, solo se muestran tokens.",
};

const nl: Record<keyof typeof de, string> = {
  "usage.title": "Verbruik",
  "usage.tokens": "{tokens} tokens",
  "usage.detail": "{input} invoer, waarvan {cached} uit de cache · {output} uitvoer",
  "usage.target": "Doelmodel",
  "usage.optimizer": "Optimalisatie",
  "usage.total": "Totaal",
  "usage.live": "Verbruik tot nu toe: {usage}",
  "usage.analysis": "Verbruik van de analyse: {usage}",
  "usage.none": "De provider heeft geen verbruik gemeld.",
  "usage.costNote": "Bedragen komen van de provider. Meldt die er geen, dan staan hier alleen tokens.",
};

export const usageMessages: Translations<typeof de> = { de, en, fr, it, es, nl };
