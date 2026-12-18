import { useState } from 'react';
import { type Role } from '@/src/domain';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Choice, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

const roleCopy: Record<Role, string> = {
  inhaber: 'Lädt ein, entfernt Mitglieder, löscht den Haushalt und darf alles, was ein Mitglied darf.',
  mitglied: 'Erfasst, korrigiert, markiert verbraucht oder entsorgt und bekommt Erinnerungen.',
  leser: 'Sieht Bestand und Rezeptideen, ändert nichts und bekommt keine Erinnerungen.',
};

const roleLabel: Record<Role, string> = {
  inhaber: 'Inhaber',
  mitglied: 'Mitglied',
  leser: 'Leser',
};

export default function HaushaltScreen() {
  const store = useStore();
  const owner = store.sessionRole === 'inhaber';
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'mitglied' | 'leser'>('mitglied');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  return (
    <Screen>
      <Title>Haushalt</Title>
      <Body>Ein Bestand für den Haushalt. Rollen: Inhaber, Mitglied, Leser.</Body>
      <Card accent={colors.brown}>
        <CardTitle>Rolle in dieser Ansicht</CardTitle>
        <Muted>Sie gilt für das, was du hier tun darfst.</Muted>
        <Choice
          onChange={store.setRole}
          options={[
            { id: 'inhaber', label: 'Inhaber', testID: 'rolle-inhaber' },
            { id: 'mitglied', label: 'Mitglied', testID: 'rolle-mitglied' },
            { id: 'leser', label: 'Leser', testID: 'rolle-leser' },
          ]}
          value={store.sessionRole}
        />
        <Body>{roleCopy[store.sessionRole]}</Body>
      </Card>
      <CardTitle>Mitglieder</CardTitle>
      {store.members.map((member) => (
        <Card key={member.id}>
          <CardTitle>{member.name}</CardTitle>
          <Muted>{roleLabel[member.role]}</Muted>
          {owner && member.id !== 'du' ? (
            <>
              <Choice
                onChange={(role) => store.setMemberRole(member.id, role)}
                options={[
                  { id: 'mitglied', label: 'Mitglied', testID: `rolle-mitglied-${member.id}` },
                  { id: 'leser', label: 'Leser', testID: `rolle-leser-${member.id}` },
                ]}
                value={member.role === 'inhaber' ? 'mitglied' : member.role}
              />
              <Button
                label="Entfernen"
                onPress={() => store.removeMember(member.id)}
                testID={`entfernen-${member.id}`}
                tone="danger"
              />
            </>
          ) : null}
        </Card>
      ))}
      {owner ? (
        <Card>
          <CardTitle>Einladen</CardTitle>
          <Muted>Die Einladung bleibt in dieser Ansicht.</Muted>
          <Field label="Name" onChangeText={setInviteName} placeholder="Name" testID="einladung-name" value={inviteName} />
          <Choice
            onChange={setInviteRole}
            options={[
              { id: 'mitglied', label: 'Mitglied', testID: 'einladung-mitglied' },
              { id: 'leser', label: 'Leser', testID: 'einladung-leser' },
            ]}
            value={inviteRole}
          />
          {error ? <Feedback tone="bad">{error}</Feedback> : null}
          <Button
            label="Einladen"
            onPress={() => {
              const name = inviteName.trim();
              if (!name) {
                setError('Name fehlt.');
                return;
              }
              if (name.length > 40) {
                setError('Der Name ist zu lang.');
                return;
              }
              store.invite(name, inviteRole);
              setInviteName('');
              setError(null);
            }}
            testID="haushalt-einladen"
          />
        </Card>
      ) : null}
      {owner ? (
        <Card accent={colors.fruit}>
          <CardTitle>Haushalt löschen</CardTitle>
          <Muted>Bestand und weitere Mitglieder werden gelöscht.</Muted>
          {confirming ? (
            <Actions>
              <Button
                label="Wirklich löschen"
                onPress={() => {
                  store.deleteHousehold();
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
    </Screen>
  );
}
