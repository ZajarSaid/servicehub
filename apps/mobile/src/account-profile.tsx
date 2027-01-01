import { Page, StatusBadge } from "./ui";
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
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Confirmation } from "./confirmation";
import { Image, StyleSheet, Text, View } from "react-native";
import { Action, Field, Message } from "./auth-ui";
import { getLocalProfilePhoto } from "./local-profile-photo";
import { useSession } from "./session";
import { Skeleton } from "./skeleton";
import { MenuRow, WarmHero } from "./dashboard-ui";

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export function AccountProfile({ editing = false }: { editing?: boolean }) {
  const { user, profileRequest, logout } = useSession();
  const router = useRouter();
  const openInfo = () => router.push("/details/information");
  const queryClient = useQueryClient();
  const userId = user?.id;
  const provider = user?.role === "PROVIDER";
  const infoTitle = provider ? "Business information" : "Personal information";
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

  const [asking, setAsking] = useState(false);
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
    <Page title={editing ? infoTitle : provider ? "Business profile" : "Your profile"}>
      {query.isPending && <Skeleton label="Loading profile" shape="profile" />}
      {query.data && !editing && (
        <WarmHero>
          <View style={styles.hero}>
            <ProfileAvatar userId={userId!} imageUrl={query.data.imageUrl} provider={provider} />
            <Text accessibilityRole="header" style={styles.identityText}>
              {"name" in query.data ? query.data.name : query.data.businessName || user?.name}
            </Text>
            <Text style={styles.body}>{user?.email}</Text>
            <StatusBadge>{provider ? "Service provider" : "Customer"}</StatusBadge>
            {"status" in query.data && (
              <StatusBadge tone={query.data.status === "APPROVED" ? "positive" : "attention"}>
                {profileStatusLabel[query.data.status]}
              </StatusBadge>
            )}
          </View>
        </WarmHero>
      )}
      {query.isError && (
        <View style={styles.card}>
          <Message error>{errorText(query.error)}</Message>
          <Action secondary pending={query.isFetching} onPress={() => void query.refetch()}>
            Try again
          </Action>
        </View>
      )}
      {query.data && !editing && (
        <>
          <Action onPress={openInfo}>
            {"status" in query.data && ["PENDING", "APPROVED"].includes(query.data.status)
              ? "View business details"
              : "Edit profile"}
          </Action>
          {"status" in query.data && query.data.reviewReason && (
            <View style={styles.reviewNote}>
              <Text style={styles.noteTitle}>Admin feedback</Text>
              <Text style={styles.body}>{query.data.reviewReason}</Text>
            </View>
          )}
          <View style={{ gap: spacing.sm }}>
            <MenuRow
              icon={provider ? "briefcase-outline" : "person-outline"}
              title={infoTitle}
              subtitle="View and manage your details"
              onPress={openInfo}
            />
            {provider && (
              <MenuRow
                icon="layers-outline"
                title="Manage services"
                subtitle="View your service listings"
                onPress={() => router.push("/details/services")}
              />
            )}
            <MenuRow
              icon="calendar-outline"
              title="My bookings"
              subtitle="View and manage appointments"
              onPress={() => router.push(provider ? "/details/appointments" : "/details/bookings")}
            />
            <MenuRow
              icon="notifications-outline"
              title="Notifications"
              subtitle="View notifications"
              onPress={() => router.push("/details/notifications")}
            />
            {provider && (
              <MenuRow
                icon="wallet-outline"
                title="Earnings"
                subtitle="View earnings information"
                onPress={() => router.push("/details/earnings")}
              />
            )}
          </View>
        </>
      )}
      {query.data && userId && editing && (
        <ProfileEditor
          key={userId}
          userId={userId}
          profile={query.data}
          onSave={async (values) => {
            const raw = await profileRequest(values);
            const next = provider
              ? providerProfileSchema.parse(raw)
              : customerProfileSchema.parse(raw);
            await queryClient.cancelQueries({ queryKey: key });
            queryClient.setQueryData(key, next);
            return next;
          }}
        />
      )}
      {!editing && (
        <>
          {asking && (
            <Confirmation
              title="Sign out of ServiceHub?"
              message="You’ll need to sign in again to access your account."
              confirm="Yes, sign out"
              cancel="Stay signed in"
              danger
              onCancel={() => setAsking(false)}
              onConfirm={() => {
                setAsking(false);
                void signOut();
              }}
            />
          )}
          {logoutError && <Message error>{logoutError}</Message>}
          <Action secondary pending={signingOut} onPress={() => setAsking(true)}>
            {signingOut ? "Signing out…" : "Sign out"}
          </Action>
        </>
      )}
    </Page>
  );
}

function ProfileAvatar({
  userId,
  imageUrl,
  provider,
}: {
  userId: string;
  imageUrl: string | null;
  provider: boolean;
}) {
  const localPhoto = useQuery({
    queryKey: ["local-profile-photo", userId],
    queryFn: () => getLocalProfilePhoto(userId),
    staleTime: Infinity,
    enabled: !imageUrl,
  });
  const uri = imageUrl ?? localPhoto.data;
  return uri ? (
    <Image source={{ uri }} style={styles.avatar} accessibilityLabel="Profile photo" />
  ) : (
    <View style={styles.heroIcon}>
      <Ionicons
        name={provider ? "storefront-outline" : "person-outline"}
        size={48}
        color={palette.primary}
      />
    </View>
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
  const photoKey = ["local-profile-photo", userId] as const;
  const localPhoto = useQuery({
    queryKey: photoKey,
    queryFn: () => getLocalProfilePhoto(userId),
    staleTime: Infinity,
  });
  const photoUri = photo?.uri ?? profile.imageUrl ?? localPhoto.data;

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
      // Save the image with the currently persisted fields, without submitting a draft
      // or implicitly applying unsaved form edits.
      const values = provider
        ? {
            businessName: provider.businessName,
            location: provider.location,
            description: provider.description,
            phone: provider.phone,
            submit: false,
            image: photo.data,
          }
        : { name: customer!.name, phone: customer!.phone, image: photo.data };
      await onSave(values);
      setPhoto(undefined);
      setMessage("Photo saved to your account.");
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
                  placeholder="e.g. Amani Cleaning"
                  value={businessName}
                  onChangeText={setBusinessName}
                  maxLength={100}
                  editable={!busy}
                />
                <Field
                  style={styles.input}
                  label="Service area"
                  placeholder="e.g. Kinondoni, Dar es Salaam"
                  value={location}
                  onChangeText={setLocation}
                  maxLength={120}
                  editable={!busy}
                />
                <Field
                  style={styles.input}
                  label="About your business"
                  placeholder="Describe the services you offer"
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
                placeholder="Enter your full name"
                value={name}
                onChangeText={setName}
                maxLength={80}
                editable={!busy}
              />
            )}
            <Field
              style={styles.input}
              label={provider ? "Business phone" : "Phone number (optional)"}
              placeholder="e.g. 0712345678"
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
  hero: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  avatar: { width: 116, height: 116, borderRadius: 58, borderWidth: 3, borderColor: palette.white },
  heroIcon: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: palette.accentWash,
    justifyContent: "center",
    alignItems: "center",
  },
  identityText: { ...typography.title, textAlign: "center", color: palette.text },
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
