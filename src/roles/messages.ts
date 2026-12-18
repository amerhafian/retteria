import type { HouseholdError } from "./data/types";

const text: Record<HouseholdError, string> = {
  "name-fehlt": "Gib dem Haushalt einen Namen.",
  "name-zu-lang": "Der Name ist zu lang.",
  "bereits-im-haushalt": "Du bist schon in einem Haushalt.",
  "person-schon-im-haushalt": "Diese Person ist schon in einem Haushalt.",
  "keine-berechtigung": "Dafür fehlt die Berechtigung.",
  "kein-haushalt": "Du bist in keinem Haushalt.",
  "person-fehlt": "Das Konto ist unvollständig.",
  "nicht-gefunden": "Die Person ist nicht in diesem Haushalt.",
  "inhaber-bleibt": "Der Inhaber bleibt, bis der Haushalt gelöscht wird.",
  "email-ungueltig": "Die E-Mail-Adresse ist ungültig.",
  "rolle-ungueltig": "Diese Rolle kann nicht vergeben werden.",
  "bereits-eingeladen": "Diese E-Mail ist schon eingeladen.",
  "bereits-mitglied": "Diese Person ist schon in diesem Haushalt.",
  "einladung-ungueltig": "Die Einladung ist nicht gültig.",
  "artikel-name-fehlt": "Gib dem Eintrag einen Namen.",
  "artikel-menge-fehlt": "Gib eine Menge an.",
  "artikel-zu-lang": "Name oder Menge ist zu lang.",
  "artikel-nicht-gefunden": "Der Eintrag ist nicht in diesem Haushalt.",
  "datum-ungueltig": "Das Datum muss als JJJJ-MM-TT gesetzt sein.",
  "status-ungueltig": "Der Status ist ungültig.",
};

export function householdErrorText(error: HouseholdError): string {
  return text[error];
}
