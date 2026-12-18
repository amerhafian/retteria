import { useEffect, useState } from "react";
import type { HouseholdDirectory } from "../data/directory";
import {
  err,
  type Household,
  type HouseholdError,
  type Invite,
  type Member,
  type Person,
  type Result,
} from "../data/types";
import { householdErrorText } from "../messages";
import { readHouseholdScreen, type HouseholdScreenProps } from "../screen-model";

export function useHouseholdScreen(directory: HouseholdDirectory, actor: Person | null): HouseholdScreenProps {
  const [notice, setNotice] = useState<string | null>(null);
  const [, setVersion] = useState(0);

  useEffect(() => directory.subscribe(() => setVersion((version) => version + 1)), [directory]);

  useEffect(() => {
    setNotice(null);
  }, [actor?.id]);

  function fail<T>(error: HouseholdError): Result<T> {
    setNotice(householdErrorText(error));
    return err(error);
  }

  function report<T>(result: Result<T>, success: string): Result<T> {
    setNotice(result.ok ? success : householdErrorText(result.error));
    return result;
  }

  return {
    model: readHouseholdScreen(directory, actor),
    notice,
    onCreate(name: string): Result<Household> {
      if (!actor) return fail("person-fehlt");
      return report(directory.createHousehold(actor, name), "Haushalt angelegt.");
    },
    onInvite(email: string, role: string): Result<Invite> {
      if (!actor) return fail("person-fehlt");
      return report(directory.invite(actor, email, role), "Einladung gespeichert.");
    },
    onRevokeInvite(inviteId: string): Result<void> {
      if (!actor) return fail("person-fehlt");
      return report(directory.revokeInvite(actor, inviteId), "Einladung zurückgezogen.");
    },
    onAcceptInvite(inviteId: string): Result<Member> {
      if (!actor) return fail("person-fehlt");
      return report(directory.acceptInvite(actor, inviteId), "Einladung angenommen.");
    },
    onRemoveMember(userId: string): Result<void> {
      if (!actor) return fail("person-fehlt");
      return report(directory.removeMember(actor, userId), "Mitglied entfernt.");
    },
    onSetRole(userId: string, role: string): Result<Member> {
      if (!actor) return fail("person-fehlt");
      return report(directory.setRole(actor, userId, role), "Rolle gespeichert.");
    },
    onDeleteHousehold(): Result<void> {
      if (!actor) return fail("person-fehlt");
      return report(directory.deleteHousehold(actor), "Haushalt gelöscht.");
    },
  };
}
