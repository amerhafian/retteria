import { useState } from 'react';
import { Platform } from 'react-native';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Choice, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { useHouseholdScreen } from '@/src/roles/useHouseholdScreen';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

function viewTestId(userId: string): string {
  if (userId === 'du') return 'rolle-inhaber';
  if (userId === 'mitglied-1') return 'rolle-mitglied';
  if (userId === 'leser-1') return 'rolle-leser';
  return `ansicht-${userId}`;
}

export default function HaushaltScreen() {
  const store = useStore();
  const screen = useHouseholdScreen(store.directory, store.actor);
  const [householdName, setHouseholdName] = useState('Zuhause');
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'mitglied' | 'leser'>('mitglied');
  const [confirming, setConfirming] = useState(false);
  void store.revision;

  function downloadExport() {
    const json = store.exportData();
    if (Platform.OS !== 'web') return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'retteria-auskunft.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Screen>
      <Title>Haushalt</Title>
      <Body>Ein Bestand für den Haushalt. Rollen: Inhaber, Mitglied, Leser.</Body>
      {screen.notice ? (
        <Feedback
          tone={/angelegt|gespeichert|gelöscht|entfernt|zurückgezogen|angenommen/.test(screen.notice) ? 'good' : 'bad'}>
          {screen.notice}
        </Feedback>
      ) : null}
      <Card>
        <CardTitle>Einwilligung</CardTitle>
        <Body>Foto, Diktat und die Rezeptidee laufen über Mistral in der EU. Ein Training mit diesen Daten ist nicht Teil des Aufrufs.</Body>
        <Button
          label={store.consent ? 'Einwilligung zurückziehen' : 'Einwilligung erteilen'}
          onPress={() => store.setConsent(!store.consent)}
          testID="haushalt-einwilligung"
          tone={store.consent ? 'quiet' : 'primary'}
        />
        <Muted>{store.consent ? 'Einwilligung liegt vor.' : 'Ohne Einwilligung bleibt die Erfassung manuell.'}</Muted>
      </Card>
      {screen.model.kind === 'home' ? (
        <Card accent={colors.brown}>
          <CardTitle>{screen.model.householdName}</CardTitle>
          <Muted>Ansicht als Person in diesem Haushalt. Ein Konto über Geräte gibt es in diesem Stand nicht.</Muted>
          <Choice
            onChange={store.setActorId}
            options={screen.model.members.map((member) => ({
              id: member.userId,
              label: member.displayName,
              testID: viewTestId(member.userId),
            }))}
            value={store.actor.id}
          />
          <Body>{`${screen.model.roleLabel}. ${screen.model.description}`}</Body>
          <Muted>{screen.model.sharedInventoryNote}</Muted>
        </Card>
      ) : null}
      {screen.model.kind === 'none' ? (
        <Card>
          <CardTitle>Haushalt anlegen</CardTitle>
          {screen.model.invites.map((invite) => (
            <Card key={invite.id}>
              <CardTitle>{invite.householdName}</CardTitle>
              <Muted>{`Einladung als ${invite.roleLabel}`}</Muted>
              <Button label="Annehmen" onPress={() => screen.onAcceptInvite(invite.id)} testID={`einladung-annehmen-${invite.id}`} />
            </Card>
          ))}
          <Field label="Name" onChangeText={setHouseholdName} testID="haushalt-name" value={householdName} />
          <Button label="Haushalt anlegen" onPress={() => screen.onCreate(householdName)} testID="haushalt-anlegen" />
        </Card>
      ) : null}
      {screen.model.kind === 'home' ? (
        <>
          <CardTitle>Mitglieder</CardTitle>
          {screen.model.members.map((member) => (
            <Card key={member.userId}>
              <CardTitle>{member.displayName}</CardTitle>
              <Muted>{`${member.roleLabel} · ${member.email}`}</Muted>
              {member.canSetRole ? (
                <Choice
                  onChange={(role) => screen.onSetRole(member.userId, role)}
                  options={[
                    { id: 'mitglied', label: 'Mitglied', testID: `rolle-mitglied-${member.userId}` },
                    { id: 'leser', label: 'Leser', testID: `rolle-leser-${member.userId}` },
                  ]}
                  value={member.role === 'inhaber' ? 'mitglied' : member.role}
                />
              ) : null}
              {member.canRemove ? (
                <Button
                  label="Entfernen"
                  onPress={() => screen.onRemoveMember(member.userId)}
                  testID={`entfernen-${member.userId}`}
                  tone="danger"
                />
              ) : null}
            </Card>
          ))}
          {screen.model.canInvite ? (
            <Card>
              <CardTitle>Einladen</CardTitle>
              <Muted>Die Einladung bleibt im Haushalt. Es wird keine E-Mail verschickt.</Muted>
              <Field
                label="E-Mail"
                onChangeText={setEmail}
                placeholder="name@example.com"
                testID="einladung-name"
                value={email}
              />
              <Choice
                onChange={setInviteRole}
                options={[
                  { id: 'mitglied', label: 'Mitglied', testID: 'einladung-mitglied' },
                  { id: 'leser', label: 'Leser', testID: 'einladung-leser' },
                ]}
                value={inviteRole}
              />
              <Button
                label="Einladen"
                onPress={() => {
                  const result = screen.onInvite(email, inviteRole);
                  if (result.ok) setEmail('');
                }}
                testID="haushalt-einladen"
              />
              {screen.model.outgoingInvites.map((invite) => (
                <Card key={invite.id}>
                  <Body>{`${invite.email} · ${invite.roleLabel}`}</Body>
                  <Button label="Zurückziehen" onPress={() => screen.onRevokeInvite(invite.id)} tone="quiet" />
                </Card>
              ))}
            </Card>
          ) : null}
          <Card>
            <CardTitle>Auskunft</CardTitle>
            <Muted>Export der Haushaltsdaten, die in dieser Sitzung liegen.</Muted>
            <Button label="Daten exportieren" onPress={downloadExport} testID="haushalt-export" tone="quiet" />
          </Card>
          {screen.model.canDelete ? (
            <Card accent={colors.fruit}>
              <CardTitle>Haushalt löschen</CardTitle>
              <Muted>Mitglieder, Einladungen und der Bestand werden gelöscht.</Muted>
              {confirming ? (
                <Actions>
                  <Button
                    label="Wirklich löschen"
                    onPress={() => {
                      screen.onDeleteHousehold();
                      setConfirming(false);
                    }}
                    testID="haushalt-loeschen-bestaetigen"
                    tone="danger"
                  />
                  <Button label="Abbrechen" onPress={() => setConfirming(false)} tone="quiet" />
                </Actions>
              ) : (
                <Button label="Haushalt löschen" onPress={() => setConfirming(true)} testID="haushalt-loeschen" tone="danger" />
              )}
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
