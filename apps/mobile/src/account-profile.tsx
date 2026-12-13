import { Loading, Page, StatusBadge } from "./ui";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { pageLayout, palette, radius, spacing, typography } from "./theme";
import {
  customerProfileInput,
  customerProfileSchema,
  profileStatusLabel,
  providerProfileInput,
  providerProfileSchema,
  type CustomerProfile,
  type ProviderProfile,
} from "@servicehub/shared/profile";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Action, Field, Message } from "./auth-ui";
import { getLocalProfilePhoto, saveLocalProfilePhoto } from "./local-profile-photo";
import { useSession } from "./session";

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export function AccountProfile() {
  const { user, profileRequest, logout } = useSession();
  const queryClient = useQueryClient();
  const userId = user?.id;
  const provider = user?.role === "PROVIDER";
  const key = ["profile", userId] as const;
  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const raw = await profileRequest();
      return provider ? providerProfileSchema.parse(raw) : customerProfileSchema.parse(raw);
    },
    enabled: Boolean(userId),
    retry: false,
  });
  useFocusEffect(
    useCallback(() => {
      if (userId) void queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    }, [queryClient, userId]),
  );

  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  async function signOut() {
    setSigningOut(true);
    setLogoutError("");
    try {
      await logout();
      queryClient.removeQueries({ queryKey: key });
    } catch (error) {
      setLogoutError(errorText(error));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Page title={provider ? "Business profile" : "Your profile"}>
      <View style={styles.hero}>
        <View style={styles.heroIcon} accessible={false}>
          <Ionicons
            name={provider ? "storefront-outline" : "person-outline"}
            size={24}
            color={palette.primary}
          />
        </View>
        <Text style={styles.identityText}>{user?.email}</Text>
      </View>
      {query.isPending && <Loading label="Loading profile" />}
      {query.isError && (
        <View style={styles.card}>
          <Message error>{errorText(query.error)}</Message>
          <Action secondary pending={query.isFetching} onPress={() => void query.refetch()}>
            Try again
          </Action>
        </View>
      )}
      {query.data && userId && (
        <ProfileEditor
          key={userId}
          userId={userId}
          profile={query.data}
          onSave={async (values) => {
            const raw = await profileRequest(values);
            const next = provider
              ? providerProfileSchema.parse(raw)
              : customerProfileSchema.parse(raw);
            queryClient.setQueryData(key, next);
            return next;
          }}
        />
      )}
      {logoutError && <Message error>{logoutError}</Message>}
      <Action secondary pending={signingOut} onPress={() => void signOut()}>
        {signingOut ? "Signing out…" : "Sign out"}
      </Action>
    </Page>
  );
}

function ProfileEditor({
  userId,
  profile,
  onSave,
}: {
  userId: string;
  profile: CustomerProfile | ProviderProfile;
  onSave: (values: object) => Promise<CustomerProfile | ProviderProfile>;
}) {
  const provider = "status" in profile ? profile : null;
  const customer = "name" in profile ? profile : null;
  const [name, setName] = useState(customer?.name ?? "");
  const [businessName, setBusinessName] = useState(provider?.businessName ?? "");
  const [location, setLocation] = useState(provider?.location ?? "");
  const [description, setDescription] = useState(provider?.description ?? "");
  const [phone, setPhone] = useState(profile.phone);
  const [photo, setPhoto] = useState<{ data: string; uri: string }>();
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [pending, setPending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const locked = provider?.status === "PENDING" || provider?.status === "APPROVED";
  const busy = pending || picking || savingPhoto;
  const queryClient = useQueryClient();
  const photoKey = ["local-profile-photo", userId] as const;
  const localPhoto = useQuery({
    queryKey: photoKey,
    queryFn: () => getLocalProfilePhoto(userId),
    staleTime: Infinity,
  });
  const photoUri = photo?.uri ?? localPhoto.data ?? profile.imageUrl;

  async function pick() {
    setError("");
    setPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        base64: true,
        quality: 0.65,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64 || asset.base64.length > 2_796_204) {
        setError("Choose a smaller photo. The limit is 2 MB.");
        return;
      }
      setPhoto({ data: asset.base64, uri: asset.uri });
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setPicking(false);
    }
  }

  async function confirmPhoto() {
    if (!photo || busy) return;
    setError("");
    setMessage("");
    setSavingPhoto(true);
    try {
      const uri = await saveLocalProfilePhoto(userId, photo.data);
      await queryClient.cancelQueries({ queryKey: photoKey });
      queryClient.setQueryData(photoKey, uri);
      setPhoto(undefined);
      setMessage("Photo saved on this device.");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setSavingPhoto(false);
    }
  }

  async function save(submit: boolean) {
    setError("");
    setMessage("");
    const result = provider
      ? providerProfileInput.safeParse({
          businessName,
          location,
          description,
          phone,
          submit,
        })
      : customerProfileInput.safeParse({ name, phone });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }

    setPending(true);
    try {
      await onSave(result.data);
      setMessage(submit ? "Your application was submitted for review." : "Profile saved.");
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.sections}>
      {provider && (
        <View style={styles.card}>
          <View style={styles.reviewHeader}>
            <Ionicons name="document-text-outline" size={22} color={palette.primary} />
            <Text accessibilityRole="header" style={styles.heading}>
              Business application
            </Text>
          </View>
          <StatusBadge
            tone={
              provider.status === "APPROVED"
                ? "positive"
                : provider.status === "DRAFT"
                  ? "neutral"
                  : "attention"
            }
          >
            {profileStatusLabel[provider.status]}
          </StatusBadge>
          {provider.status === "PENDING" && (
            <Text style={styles.body}>An administrator is reviewing your business details.</Text>
          )}
          {provider.reviewReason && (
            <View style={styles.reviewNote}>
              <Text style={styles.noteTitle}>Admin feedback</Text>
              <Text accessibilityLiveRegion="polite" style={styles.body}>
                {provider.reviewReason}
              </Text>
            </View>
          )}
        </View>
      )}
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>
          {provider ? "Business details" : "Personal details"}
        </Text>
        {(photoUri || !locked) && (
          <View style={styles.photoPanel}>
            {photoUri && (
              <Image
                source={{ uri: photoUri }}
                style={styles.photo}
                accessibilityLabel={provider ? "Business photo" : "Profile photo"}
              />
            )}
            {!locked && (
              <>
                <Action secondary pending={busy} onPress={() => void pick()}>
                  {picking
                    ? "Opening photos…"
                    : photoUri
                      ? "Replace photo"
                      : "Add photo (optional)"}
                </Action>
                {photo && (
                  <>
                    <Action pending={busy} onPress={() => void confirmPhoto()}>
                      {savingPhoto ? "Saving photo..." : "Use this photo"}
                    </Action>
                    <Action secondary pending={busy} onPress={() => setPhoto(undefined)}>
                      Discard selected photo
                    </Action>
                  </>
                )}
              </>
            )}
          </View>
        )}
        {locked && provider ? (
          <>
            {[
              ["Business name", provider.businessName],
              ["Service area", provider.location],
              ["Business phone", provider.phone],
              ["About your business", provider.description],
            ].map(([label, value]) => (
              <View key={label} style={styles.detail}>
                <Text style={styles.detailLabel}>{label}</Text>
                <Text style={styles.body}>{value}</Text>
              </View>
            ))}
          </>
        ) : (
          <>
            {provider ? (
              <>
                <Field
                  style={styles.input}
                  label="Business name"
                  value={businessName}
                  onChangeText={setBusinessName}
                  maxLength={100}
                  editable={!busy}
                />
                <Field
                  style={styles.input}
                  label="Service area"
                  value={location}
                  onChangeText={setLocation}
                  maxLength={120}
                  editable={!busy}
                />
                <Field
                  style={styles.input}
                  label="About your business"
                  value={description}
                  onChangeText={setDescription}
                  maxLength={800}
                  multiline
                  editable={!busy}
                />
              </>
            ) : (
              <Field
                style={styles.input}
                label="Full name"
                value={name}
                onChangeText={setName}
                maxLength={80}
                editable={!busy}
              />
            )}
            <Field
              style={styles.input}
              label={provider ? "Business phone" : "Phone number (optional)"}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={25}
              editable={!busy}
            />
            <Action pending={busy || Boolean(photo)} onPress={() => void save(Boolean(provider))}>
              {pending ? "Saving…" : provider ? "Submit for review" : "Save profile"}
            </Action>
            {provider && (
              <Action secondary pending={busy || Boolean(photo)} onPress={() => void save(false)}>
                Save draft
              </Action>
            )}
          </>
        )}
        {error && <Message error>{error}</Message>}
        {message && <Message>{message}</Message>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: pageLayout.card,
  sections: { gap: spacing.lg },
  hero: { ...pageLayout.card, flexDirection: "row", alignItems: "center", gap: spacing.md },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: palette.accentWash,
    justifyContent: "center",
    alignItems: "center",
  },
  identityText: { ...typography.control, flexShrink: 1, color: palette.textSecondary },
  reviewHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  heading: { ...typography.section, flexShrink: 1, color: palette.text },
  reviewNote: {
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.control,
    backgroundColor: palette.warningWash,
  },
  noteTitle: { ...typography.control, color: palette.warning },
  body: { ...typography.body, color: palette.textSecondary },
  detail: { gap: spacing.xs },
  detailLabel: { ...typography.caption, color: palette.text },
  input: { backgroundColor: palette.white, borderColor: palette.inputBorder },
  photoPanel: { gap: 10 },
  photo: {
    width: 96,
    height: 96,
    alignSelf: "center",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.border,
  },
});
