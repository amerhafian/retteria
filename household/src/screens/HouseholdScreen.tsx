import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { HouseholdScreenModel, HouseholdScreenProps, MemberRowModel } from "../screen-model";

const ASSIGNABLE = [
  { role: "mitglied", label: "Mitglied" },
  { role: "leser", label: "Leser" },
] as const;

export function HouseholdScreen({
  model,
  notice,
  onCreate,
  onInvite,
  onRevokeInvite,
  onAcceptInvite,
  onRemoveMember,
  onSetRole,
  onDeleteHousehold,
}: HouseholdScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Haushalt
      </Text>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {model.kind === "signed-out" ? <SignedOut /> : null}
      {model.kind === "none" ? <NoHousehold invites={model.invites} onAcceptInvite={onAcceptInvite} onCreate={onCreate} /> : null}
      {model.kind === "home" ? (
        <Home
          model={model}
          onDeleteHousehold={onDeleteHousehold}
          onInvite={onInvite}
          onRemoveMember={onRemoveMember}
          onRevokeInvite={onRevokeInvite}
          onSetRole={onSetRole}
        />
      ) : null}
    </ScrollView>
  );
}

function SignedOut() {
  return <Text style={styles.body}>Anmeldung fehlt. Der Haushalt ist an ein Konto gebunden.</Text>;
}

function NoHousehold({
  invites,
  onCreate,
  onAcceptInvite,
}: {
  invites: Extract<HouseholdScreenModel, { kind: "none" }>["invites"];
  onCreate: HouseholdScreenProps["onCreate"];
  onAcceptInvite: HouseholdScreenProps["onAcceptInvite"];
}) {
  const [name, setName] = useState("");
  return (
    <View>
      <Text style={styles.body}>
        {invites.length > 0
          ? "Du kannst einen Haushalt anlegen oder eine Einladung annehmen."
          : "Du bist in keinem Haushalt."}
      </Text>
      <Text style={styles.label}>Name des Haushalts</Text>
      <TextInput
        accessibilityLabel="Name des Haushalts"
        autoCorrect={false}
        onChangeText={setName}
        placeholder="Zum Beispiel Küche"
        style={styles.input}
        value={name}
      />
      <Pressable
        accessibilityRole="button"
        disabled={name.trim() === ""}
        onPress={() => {
          const result = onCreate(name);
          if (result.ok) setName("");
        }}
        style={name.trim() === "" ? styles.primaryDisabled : styles.primaryButton}
        testID="household-create"
      >
        <Text style={styles.primaryLabel}>Haushalt anlegen</Text>
      </Pressable>
      {invites.length > 0 ? <Text style={styles.section}>Einladungen an dich</Text> : null}
      {invites.map((invite) => (
        <View key={invite.id} style={styles.card}>
          <Text style={styles.cardTitle}>{invite.householdName}</Text>
          <Text style={styles.muted}>Rolle: {invite.roleLabel}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onAcceptInvite(invite.id)}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryLabel}>Annehmen</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function Home({
  model,
  onInvite,
  onRevokeInvite,
  onRemoveMember,
  onSetRole,
  onDeleteHousehold,
}: {
  model: Extract<HouseholdScreenModel, { kind: "home" }>;
  onInvite: HouseholdScreenProps["onInvite"];
  onRevokeInvite: HouseholdScreenProps["onRevokeInvite"];
  onRemoveMember: HouseholdScreenProps["onRemoveMember"];
  onSetRole: HouseholdScreenProps["onSetRole"];
  onDeleteHousehold: HouseholdScreenProps["onDeleteHousehold"];
}) {
  return (
    <View>
      <Text style={styles.householdName}>{model.householdName}</Text>
      <Text style={styles.body}>Deine Rolle: {model.roleLabel}</Text>
      <Text style={styles.body}>{model.description}</Text>
      <Text style={styles.body}>{model.sharedInventoryNote}</Text>
      <Text style={styles.section}>Mitglieder</Text>
      {model.members.map((member) => (
        <MemberCard key={member.userId} member={member} onRemoveMember={onRemoveMember} onSetRole={onSetRole} />
      ))}
      {model.canInvite ? <InviteForm onInvite={onInvite} /> : null}
      {model.outgoingInvites.length > 0 ? <Text style={styles.section}>Offene Einladungen</Text> : null}
      {model.outgoingInvites.map((invite) => (
        <View key={invite.id} style={styles.card}>
          <Text style={styles.cardTitle}>{invite.email}</Text>
          <Text style={styles.muted}>Rolle: {invite.roleLabel}</Text>
          <Pressable accessibilityRole="button" onPress={() => onRevokeInvite(invite.id)} style={styles.secondaryButton}>
            <Text style={styles.secondaryLabel}>Zurückziehen</Text>
          </Pressable>
        </View>
      ))}
      {model.blockedInvites.length > 0 ? (
        <View>
          <Text style={styles.section}>Weitere Einladung</Text>
          <Text style={styles.body}>Annehmen ist nicht möglich, solange du in einem Haushalt bist.</Text>
          {model.blockedInvites.map((invite) => (
            <View key={invite.id} style={styles.card}>
              <Text style={styles.cardTitle}>{invite.householdName}</Text>
              <Text style={styles.muted}>Rolle: {invite.roleLabel}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {model.canDelete ? <DeleteHousehold onDeleteHousehold={onDeleteHousehold} /> : null}
    </View>
  );
}

function MemberCard({
  member,
  onRemoveMember,
  onSetRole,
}: {
  member: MemberRowModel;
  onRemoveMember: HouseholdScreenProps["onRemoveMember"];
  onSetRole: HouseholdScreenProps["onSetRole"];
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {member.displayName}
        {member.isSelf ? " (du)" : ""}
      </Text>
      <Text style={styles.muted}>{member.email}</Text>
      <Text style={styles.muted}>Rolle: {member.roleLabel}</Text>
      {member.canSetRole ? (
        <View style={styles.roleRow}>
          {ASSIGNABLE.map((choice) => {
            const selected = member.role === choice.role;
            return (
              <Pressable
                accessibilityLabel={`Rolle ${choice.label} für ${member.displayName}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={choice.role}
                onPress={() => onSetRole(member.userId, choice.role)}
                style={selected ? styles.roleSelected : styles.roleButton}
              >
                <Text style={selected ? styles.primaryLabel : styles.secondaryLabel}>{choice.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {member.canRemove ? (
        <Pressable
          accessibilityLabel={`Entfernen ${member.displayName}`}
          accessibilityRole="button"
          onPress={() => onRemoveMember(member.userId)}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryLabel}>Entfernen</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function InviteForm({ onInvite }: { onInvite: HouseholdScreenProps["onInvite"] }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof ASSIGNABLE)[number]["role"]>("mitglied");
  return (
    <View>
      <Text style={styles.section}>Einladen</Text>
      <Text style={styles.label}>E-Mail</Text>
      <TextInput
        accessibilityLabel="E-Mail"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder="person@example.com"
        style={styles.input}
        value={email}
      />
      <View style={styles.roleRow}>
        {ASSIGNABLE.map((choice) => {
          const selected = role === choice.role;
          return (
            <Pressable
              accessibilityLabel={`Einladung als ${choice.label}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={choice.role}
              onPress={() => setRole(choice.role)}
              style={selected ? styles.roleSelected : styles.roleButton}
            >
              <Text style={selected ? styles.primaryLabel : styles.secondaryLabel}>{choice.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={email.trim() === ""}
        onPress={() => {
          const result = onInvite(email, role);
          if (result.ok) setEmail("");
        }}
        style={email.trim() === "" ? styles.primaryDisabled : styles.primaryButton}
        testID="household-invite"
      >
        <Text style={styles.primaryLabel}>Einladung speichern</Text>
      </Pressable>
    </View>
  );
}

function DeleteHousehold({ onDeleteHousehold }: { onDeleteHousehold: HouseholdScreenProps["onDeleteHousehold"] }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setConfirming(true)}
        style={styles.dangerButton}
        testID="household-delete"
      >
        <Text style={styles.primaryLabel}>Haushalt löschen</Text>
      </Pressable>
    );
  }
  return (
    <View style={styles.card}>
      <Text style={styles.body}>Haushalt, Mitglieder und der gemeinsame Bestand werden gelöscht.</Text>
      <Pressable accessibilityRole="button" onPress={() => onDeleteHousehold()} style={styles.dangerButton}>
        <Text style={styles.primaryLabel}>Endgültig löschen</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setConfirming(false)} style={styles.secondaryButton}>
        <Text style={styles.secondaryLabel}>Abbrechen</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#ffffff",
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    color: "#1a1a1a",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
  },
  householdName: {
    color: "#1a1a1a",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
  },
  section: {
    color: "#1a1a1a",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 20,
  },
  body: {
    color: "#1a1a1a",
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 8,
  },
  label: {
    color: "#1a1a1a",
    fontSize: 14,
    marginBottom: 6,
    marginTop: 8,
  },
  muted: {
    color: "#5c5c5c",
    fontSize: 14,
    marginBottom: 4,
  },
  notice: {
    backgroundColor: "#f6f6f6",
    borderRadius: 8,
    color: "#1a1a1a",
    fontSize: 15,
    marginBottom: 12,
    padding: 12,
  },
  input: {
    borderColor: "#e6e6e6",
    borderRadius: 8,
    borderWidth: 1,
    color: "#1a1a1a",
    fontSize: 16,
    marginBottom: 12,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  card: {
    borderColor: "#e6e6e6",
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    padding: 12,
  },
  cardTitle: {
    color: "#1a1a1a",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  roleRow: {
    flexDirection: "row",
    marginBottom: 8,
    marginTop: 8,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 8,
    justifyContent: "center",
    marginBottom: 8,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  primaryDisabled: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 8,
    justifyContent: "center",
    marginBottom: 8,
    minHeight: 44,
    opacity: 0.4,
    paddingHorizontal: 14,
  },
  primaryLabel: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryButton: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  secondaryLabel: {
    color: "#111111",
    fontSize: 16,
    fontWeight: "600",
  },
  roleButton: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    marginRight: 8,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  roleSelected: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 8,
    justifyContent: "center",
    marginRight: 8,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  dangerButton: {
    alignItems: "center",
    backgroundColor: "#9b1c1c",
    borderRadius: 8,
    justifyContent: "center",
    marginTop: 20,
    minHeight: 44,
    paddingHorizontal: 14,
  },
});
