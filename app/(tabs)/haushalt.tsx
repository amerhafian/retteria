import { useState } from 'react';
import { Platform } from 'react-native';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Choice, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { useHouseholdScreen } from '@/src/roles/useHouseholdScreen';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

export default function HaushaltScreen() {
  const store = useStore();
  const screen = useHouseholdScreen(store.directory, store.actor);
  const [householdName, setHouseholdName] = useState('Zuhause');
  const [inviteRole, setInviteRole] = useState<'mitglied' | 'leser'>('mitglied');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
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
        <Body>Die Einwilligung gilt für Bestand, Foto, Diktat und Rezeptidee. Gespeichert werden Konto, Zeitpunkt und dieser Umfang.</Body>
        <Button
          label={store.consent ? 'Einwilligung zurückziehen' : 'Einwilligung erteilen'}
          onPress={() => store.setConsent(!store.consent)}
          testID="haushalt-einwilligung"
          tone={store.consent ? 'quiet' : 'primary'}
        />
        <Muted>{store.consent ? 'Einwilligung liegt vor.' : 'Ohne Einwilligung wird nichts gespeichert.'}</Muted>
      </Card>
      {screen.model.kind === 'home' ? (
        <Card accent={colors.brown}>
          <CardTitle>{screen.model.householdName}</CardTitle>
          <Muted>{store.actor.displayName}</Muted>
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
          <Field label="Code" onChangeText={setJoinCode} placeholder="Einladungscode" testID="haushalt-code" value={joinCode} />
          <Button
            label="Code eingeben"
            onPress={() => {
              void store.joinHousehold(joinCode).then((problem) => {
                setJoinError(problem);
                if (!problem) setJoinCode('');
              });
            }}
            testID="haushalt-beitreten"
            tone="quiet"
          />
        </Card>
      ) : null}
      {screen.model.kind === 'home' ? (
        <>
          <CardTitle>Mitglieder</CardTitle>
          {screen.model.members.map((member) => (
            <Card key={member.userId}>
              <CardTitle>{member.displayName}</CardTitle>
              <Muted>{member.roleLabel}</Muted>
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
              <Muted>Der Code gilt für ein anderes Konto. Es wird keine E-Mail verschickt.</Muted>
              <Choice
                onChange={setInviteRole}
                options={[
                  { id: 'mitglied', label: 'Mitglied', testID: 'einladung-mitglied' },
                  { id: 'leser', label: 'Leser', testID: 'einladung-leser' },
                ]}
                value={inviteRole}
              />
              <Button
                label="Code erzeugen"
                onPress={() => screen.onInvite('einladung@members.invalid', inviteRole)}
                testID="haushalt-einladen"
              />
              {store.codes.map((invite) => (
                <Body key={invite.code}>{`${invite.role} · ${invite.code}`}</Body>
              ))}
            </Card>
          ) : null}
          <Card>
            <CardTitle>Auskunft</CardTitle>
            <Muted>Export nur für dieses Konto, aus den gespeicherten Daten.</Muted>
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
