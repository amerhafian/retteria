import { useState, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { AccountBar } from '@/src/accounts/AccountBar';
import {
  ConsentSwitch,
  PressScale,
  RoleRail,
  enterDown,
  enterFade,
  exitFade,
  layoutSpring,
} from '@/src/components/household-motion';
import { Screen } from '@/src/components/Screen';
import { displayFont } from '@/src/components/type';
import { useHouseholdScreen } from '@/src/roles/useHouseholdScreen';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

function Kicker({ children }: { children: string }) {
  return (
    <Text style={{ marginBottom: 6, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, color: colors.brownSoft }}>
      {children}
    </Text>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <Animated.View
      entering={enterDown}
      layout={layoutSpring}
      style={{
        marginBottom: 12,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.card,
        padding: 18,
        overflow: 'hidden',
      }}>
      {children}
    </Animated.View>
  );
}

function Action({
  label,
  onPress,
  testID,
  tone = 'primary',
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  tone?: 'primary' | 'quiet' | 'danger' | 'cream';
}) {
  const background =
    tone === 'primary' ? colors.brown : tone === 'cream' ? colors.cream : tone === 'danger' ? 'transparent' : colors.card;
  const border = tone === 'danger' ? colors.fruit : tone === 'quiet' ? colors.line : background;
  const color = tone === 'primary' ? colors.cream : tone === 'danger' ? colors.fruit : colors.brown;
  return (
    <PressScale
      accessibilityRole="button"
      onPress={onPress}
      testID={testID}
      style={{
        minHeight: 46,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: border,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        marginTop: 8,
      }}>
      <Text style={{ fontSize: 14, fontWeight: '800', color }}>{label}</Text>
    </PressScale>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  testID,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  testID?: string;
}) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={{ marginBottom: 6, fontSize: 13, fontWeight: '700', color: colors.brownSoft }}>{label}</Text>
      <TextInput
        autoCorrect={false}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.brownSoft}
        testID={testID}
        value={value}
        style={{
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 14,
          paddingVertical: 13,
          fontSize: 16,
          color: colors.brown,
        }}
      />
    </View>
  );
}

function roleTint(role: string) {
  if (role === 'mitglied') return colors.leaf;
  if (role === 'leser') return colors.week;
  return colors.brown;
}

export default function HaushaltScreen() {
  const store = useStore();
  const screen = useHouseholdScreen(store.directory, store.actor);
  const [householdName, setHouseholdName] = useState('Zuhause');
  const [inviteRole, setInviteRole] = useState<'mitglied' | 'leser'>('mitglied');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  void store.revision;

  const noticeGood = screen.notice
    ? /angelegt|gespeichert|gelöscht|entfernt|zurückgezogen|angenommen/.test(screen.notice)
    : false;

  return (
    <Screen>
      <Kicker>HAUSHALT</Kicker>
      <Text
        accessibilityRole="header"
        style={{ fontFamily: displayFont, fontSize: 36, lineHeight: 40, color: colors.brown, marginBottom: 8 }}>
        {screen.model.kind === 'home' ? screen.model.householdName : 'Gemeinsam lagern'}
      </Text>
      <Text style={{ marginBottom: 16, fontSize: 16, lineHeight: 23, color: colors.brown }}>
        Ein Bestand für den Haushalt. Rollen: Inhaber, Mitglied, Leser.
      </Text>
      <AccountBar />
      {screen.notice ? (
        <Animated.View
          entering={enterFade}
          exiting={exitFade}
          style={{
            marginBottom: 12,
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 12,
            backgroundColor: noticeGood ? 'rgba(47,109,58,0.12)' : 'rgba(199,54,47,0.12)',
          }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: noticeGood ? colors.leaf : colors.fruit }}>
            {screen.notice}
          </Text>
        </Animated.View>
      ) : null}

      <Panel>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: displayFont, fontSize: 22, lineHeight: 26, color: colors.brown, marginBottom: 6 }}>
              Einwilligung
            </Text>
            <Text style={{ fontSize: 15, lineHeight: 22, color: colors.brown }}>
              Die Einwilligung gilt für Bestand, Foto, Diktat und Rezeptidee. Gespeichert werden Konto, Zeitpunkt und
              dieser Umfang.
            </Text>
          </View>
          <ConsentSwitch
            on={store.consent}
            onToggle={() => store.setConsent(!store.consent)}
            testID="haushalt-einwilligung"
          />
        </View>
        <Animated.View
          layout={layoutSpring}
          style={{
            marginTop: 14,
            borderRadius: 16,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: store.consent ? 'rgba(47,109,58,0.12)' : 'rgba(60,36,21,0.06)',
          }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: store.consent ? colors.leaf : colors.brownSoft }}>
            {store.consent ? 'Einwilligung liegt vor.' : 'Ohne Einwilligung wird nichts gespeichert.'}
          </Text>
        </Animated.View>
      </Panel>

      {screen.model.kind === 'home' ? (
        <Panel>
          <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: colors.brownSoft }}>
            DEINE ROLLE
          </Text>
          <Text style={{ marginTop: 6, fontFamily: displayFont, fontSize: 28, lineHeight: 32, color: colors.brown }}>
            {screen.model.roleLabel}
          </Text>
          <Text style={{ marginTop: 4, fontSize: 13, color: colors.brownSoft }}>{store.actor.displayName}</Text>
          <Text style={{ marginTop: 10, fontSize: 15, lineHeight: 22, color: colors.brown }}>{screen.model.description}</Text>
          <Text style={{ marginTop: 10, fontSize: 13, lineHeight: 19, color: colors.brownSoft }}>
            {screen.model.sharedInventoryNote}
          </Text>
        </Panel>
      ) : null}

      {screen.model.kind === 'none' ? (
        <Panel>
          <Text style={{ fontFamily: displayFont, fontSize: 22, lineHeight: 26, color: colors.brown, marginBottom: 8 }}>
            Haushalt anlegen
          </Text>
          {screen.model.invites.map((invite) => (
            <Animated.View
              entering={enterDown}
              key={invite.id}
              style={{
                marginBottom: 12,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: '#FFFFFF',
                padding: 14,
              }}>
              <Text style={{ fontFamily: displayFont, fontSize: 20, color: colors.brown }}>{invite.householdName}</Text>
              <Text style={{ marginTop: 4, marginBottom: 4, fontSize: 13, color: colors.brownSoft }}>
                {`Einladung als ${invite.roleLabel}`}
              </Text>
              <Action
                label="Annehmen"
                onPress={() => screen.onAcceptInvite(invite.id)}
                testID={`einladung-annehmen-${invite.id}`}
              />
            </Animated.View>
          ))}
          <Field label="Name" onChangeText={setHouseholdName} testID="haushalt-name" value={householdName} />
          <Action label="Haushalt anlegen" onPress={() => screen.onCreate(householdName)} testID="haushalt-anlegen" />
          <View style={{ height: 16 }} />
          <Field
            label="Code"
            onChangeText={setJoinCode}
            placeholder="Einladungscode"
            testID="haushalt-code"
            value={joinCode}
          />
          <Action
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
          {joinError ? (
            <Animated.View entering={enterFade} style={{ marginTop: 10 }} testID="konto-beitreten-fehler">
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.fruit }}>{joinError}</Text>
            </Animated.View>
          ) : null}
        </Panel>
      ) : null}

      {screen.model.kind === 'home' ? (
        <>
          <Kicker>MITGLIEDER</Kicker>
          {screen.model.members.map((member) => (
            <Panel key={member.userId}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: member.canSetRole ? 12 : 0 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 16,
                    backgroundColor: colors.cream,
                    borderWidth: 1,
                    borderColor: colors.line,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ color: roleTint(member.role), fontWeight: '800', fontSize: 16 }}>
                    {member.displayName.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: colors.brown }}>{member.displayName}</Text>
                  <Text style={{ marginTop: 2, fontSize: 13, fontWeight: '700', color: roleTint(member.role) }}>
                    {member.roleLabel}
                  </Text>
                </View>
              </View>
              {member.canSetRole ? (
                <RoleRail
                  onChange={(role) => screen.onSetRole(member.userId, role)}
                  options={[
                    { id: 'mitglied', label: 'Mitglied', testID: `rolle-mitglied-${member.userId}` },
                    { id: 'leser', label: 'Leser', testID: `rolle-leser-${member.userId}` },
                  ]}
                  value={member.role === 'inhaber' ? 'mitglied' : member.role}
                />
              ) : null}
              {member.canRemove ? (
                <Action
                  label="Entfernen"
                  onPress={() => screen.onRemoveMember(member.userId)}
                  testID={`entfernen-${member.userId}`}
                  tone="danger"
                />
              ) : null}
            </Panel>
          ))}

          {screen.model.canInvite ? (
            <Panel>
              <Text style={{ fontFamily: displayFont, fontSize: 22, lineHeight: 26, color: colors.brown, marginBottom: 6 }}>
                Einladen
              </Text>
              <Text style={{ marginBottom: 12, fontSize: 14, lineHeight: 20, color: colors.brownSoft }}>
                Der Code gilt für ein anderes Konto. Es wird keine E-Mail verschickt.
              </Text>
              <RoleRail
                onChange={setInviteRole}
                options={[
                  { id: 'mitglied', label: 'Mitglied', testID: 'einladung-mitglied' },
                  { id: 'leser', label: 'Leser', testID: 'einladung-leser' },
                ]}
                value={inviteRole}
              />
              <Action
                label="Code erzeugen"
                onPress={() => screen.onInvite('einladung@members.invalid', inviteRole)}
                testID="haushalt-einladen"
              />
              {store.codes.map((invite) => (
                <Animated.View
                  entering={enterDown}
                  key={invite.code}
                  layout={layoutSpring}
                  style={{
                    marginTop: 12,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: colors.line,
                    backgroundColor: '#FFFFFF',
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                  }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: colors.brownSoft }}>
                    {invite.role === 'leser' ? 'LESER' : 'MITGLIED'}
                  </Text>
                  <Text
                    style={{
                      marginTop: 4,
                      fontFamily: displayFont,
                      fontSize: 28,
                      letterSpacing: 3,
                      color: colors.brown,
                    }}>
                    {invite.code}
                  </Text>
                </Animated.View>
              ))}
            </Panel>
          ) : null}

          {screen.model.canDelete ? (
            <Panel>
              <Text style={{ fontFamily: displayFont, fontSize: 22, lineHeight: 26, color: colors.fruit, marginBottom: 6 }}>
                Haushalt löschen
              </Text>
              <Text style={{ fontSize: 14, lineHeight: 20, color: colors.brownSoft }}>
                Mitglieder, Einladungen und der Bestand werden gelöscht.
              </Text>
              {confirming ? (
                <Animated.View entering={enterDown} layout={layoutSpring} style={{ marginTop: 8, gap: 4 }}>
                  <Action
                    label="Wirklich löschen"
                    onPress={() => {
                      screen.onDeleteHousehold();
                      setConfirming(false);
                    }}
                    testID="haushalt-loeschen-bestaetigen"
                    tone="danger"
                  />
                  <Action label="Abbrechen" onPress={() => setConfirming(false)} tone="quiet" />
                </Animated.View>
              ) : (
                <Action label="Haushalt löschen" onPress={() => setConfirming(true)} testID="haushalt-loeschen" tone="danger" />
              )}
            </Panel>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
