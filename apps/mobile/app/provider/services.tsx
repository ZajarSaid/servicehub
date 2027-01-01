import { Subpage } from "../../src/subpage";
import { Skeleton } from "../../src/skeleton";
import { Body, EmptyState, StatusBadge } from "../../src/ui";
import {
  providerCatalog,
  serviceInput,
  serviceSchema,
  type Category,
  type Service,
} from "@servicehub/shared/catalog";
import { profileStatusLabel } from "@servicehub/shared/profile";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Text } from "react-native";
import { Action, Field, Message } from "../../src/auth-ui";
import {
  CatalogCard,
  CatalogScreen,
  CategoryPicker,
  Pager,
  ServiceSummary,
  styles,
} from "../../src/catalog-ui";
import { serviceRequest, useSession } from "../../src/session";

export default function Services() {
  const router = useRouter();
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Service | "new">();
  const [notice, setNotice] = useState("");
  const listings = useQuery({
    queryKey: ["provider-catalog", user?.id, page],
    queryFn: async () =>
      providerCatalog.parse(await serviceRequest({ mine: "1", page: String(page) })),
    retry: false,
  });
  const { refetch } = listings;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const closeEditor = () => setEditing(undefined);
  const editor = editing && (
    <ServiceEditor
      original={editing === "new" ? undefined : editing}
      onCancel={closeEditor}
      onSave={async (values) => {
        const service = serviceSchema.parse(
          await serviceRequest(editing === "new" ? {} : { id: editing.id }, {
            method: editing === "new" ? "POST" : "PATCH",
            values,
          }),
        );
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["provider-catalog", user?.id] }),
          queryClient.invalidateQueries({ queryKey: ["catalog"] }),
          queryClient.invalidateQueries({ queryKey: ["catalog-service", service.id] }),
        ]);
        if (editing === "new") setPage(1);
        setNotice(service.published ? "Service published." : "Service saved privately.");
        setEditing(undefined);
      }}
    />
  );

  const data = listings.data;
  return (
    <CatalogScreen title="Your services">
      {editor}
      {notice && <Message>{notice}</Message>}
      {listings.isPending && <Skeleton label="Loading your services" shape="catalog" />}
      {listings.isError && (
        <>
          <Message error>{listings.error.message}</Message>
          <Action secondary onPress={() => void listings.refetch()}>
            Try again
          </Action>
        </>
      )}
      {data && data.approval !== "APPROVED" && (
        <CatalogCard>
          <StatusBadge tone="attention">{profileStatusLabel[data.approval]}</StatusBadge>
          <Text style={styles.meta}>
            Your business needs approval before you can manage services.
          </Text>
          <Action onPress={() => router.push("/details/information")}>Open business profile</Action>
          <Action secondary onPress={() => void listings.refetch()}>
            Refresh status
          </Action>
        </CatalogCard>
      )}
      {data?.approval === "APPROVED" && (
        <>
          <Action
            onPress={() => {
              setNotice("");
              setEditing("new");
            }}
          >
            Add service
          </Action>
          {!data.services.length && (
            <EmptyState icon="briefcase-outline" title="No services here yet">
              <Body>Use Add service to create a listing.</Body>
            </EmptyState>
          )}
          {data.services.map((service) => (
            <CatalogCard key={service.id}>
              <StatusBadge tone={service.published ? "positive" : "neutral"}>
                {service.published ? "Published" : "Private"}
              </StatusBadge>
              <ServiceSummary service={service} />
              <Action
                secondary
                onPress={() => {
                  setNotice("");
                  setEditing(service);
                }}
              >
                Edit service
              </Action>
            </CatalogCard>
          ))}
          <Pager page={page} hasNext={data.hasNext} onPage={setPage} />
        </>
      )}
    </CatalogScreen>
  );
}

function ServiceEditor({
  original,
  onSave,
  onCancel,
}: {
  original?: Service;
  onSave: (values: object) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(original?.title ?? "");
  const [description, setDescription] = useState(original?.description ?? "");
  const [category, setCategory] = useState<Category | undefined>(original?.category);
  const [price, setPrice] = useState(original ? String(original.priceTzs) : "");
  const [duration, setDuration] = useState(original ? String(original.durationMinutes) : "");
  const [photo, setPhoto] = useState<{ uri: string; image: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick() {
    setError("");
    setBusy(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        base64: true,
        quality: 0.65,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.base64 || asset.base64.length > 2_796_204)
        throw new Error("Choose a smaller photo. The limit is 2 MB.");
      setPhoto({ uri: asset.uri, image: asset.base64 });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not pick a photo.");
    } finally {
      setBusy(false);
    }
  }

  async function save(published: boolean) {
    setError("");
    if (!category) {
      setError("Choose a category.");
      return;
    }
    const parsed = serviceInput.safeParse({
      title,
      description,
      category,
      published,
      image: photo?.image,
      priceTzs: /^\d+$/.test(price.trim()) ? Number(price) : 0,
      durationMinutes: /^\d+$/.test(duration.trim()) ? Number(duration) : 0,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      await onSave(parsed.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the service.");
    } finally {
      setBusy(false);
    }
  }

  const imageUri = photo?.uri ?? original?.imageUrl;
  return (
    <Subpage modal disabled={busy} onBack={onCancel}>
      <CatalogScreen title={original ? "Edit service" : "New service"}>
        <CatalogCard>
          <Field
            label="Service name"
            placeholder="e.g. Home cleaning"
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            editable={!busy}
          />
          <Text style={styles.name}>Category</Text>
          <CategoryPicker value={category} onChange={setCategory} disabled={busy} />
          <Field
            label="Description"
            placeholder="Describe what the service includes"
            value={description}
            onChangeText={setDescription}
            maxLength={1200}
            editable={!busy}
            multiline
          />
          <Field
            label="Price in TZS"
            placeholder="e.g. 25000"
            value={price}
            onChangeText={setPrice}
            keyboardType="number-pad"
            maxLength={9}
            editable={!busy}
          />
          <Field
            label="Duration in minutes"
            placeholder="e.g. 60"
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
            maxLength={4}
            editable={!busy}
          />
          {imageUri && (
            <Image
              accessibilityLabel="Service photo preview"
              source={{ uri: imageUri }}
              style={styles.image}
            />
          )}
          <Action secondary pending={busy} onPress={() => void pick()}>
            {imageUri ? "Replace photo" : "Add photo (optional)"}
          </Action>
          {photo && (
            <Action secondary pending={busy} onPress={() => setPhoto(undefined)}>
              Discard selected photo
            </Action>
          )}
          {error && <Message error>{error}</Message>}
          <Action pending={busy} onPress={() => void save(true)}>
            {original?.published ? "Save changes" : "Publish service"}
          </Action>
          <Action secondary pending={busy} onPress={() => void save(false)}>
            {original?.published ? "Unpublish and save" : "Save privately"}
          </Action>
        </CatalogCard>
        <Action secondary pending={busy} onPress={onCancel}>
          Cancel
        </Action>
      </CatalogScreen>
    </Subpage>
  );
}
