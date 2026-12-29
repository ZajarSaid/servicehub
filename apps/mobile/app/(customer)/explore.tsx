import { Skeleton } from "../../src/skeleton";
import { Body, EmptyState } from "../../src/ui";
import {
  catalogPage,
  categorySchema,
  serviceSchema,
  type Category,
} from "@servicehub/shared/catalog";
import { useQuery } from "@tanstack/react-query";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Action, Field, Message } from "../../src/auth-ui";
import {
  CatalogCard,
  CatalogScreen,
  CategoryPicker,
  Pager,
  ServiceSummary,
} from "../../src/catalog-ui";
import { BookService } from "../../src/booking-ui";
import { Reviews } from "../../src/reviews";
import { serviceRequest } from "../../src/session";

export default function Explore() {
  const router = useRouter();
  const { serviceId, category: initialCategory } = useLocalSearchParams<{
    serviceId?: string;
    category?: string;
  }>();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category>();
  useFocusEffect(
    useCallback(() => {
      if (initialCategory !== undefined) {
        const parsed = categorySchema.safeParse(initialCategory);
        setCategory(parsed.success ? parsed.data : undefined);
        setSearch("");
        setInput("");
        setPage(1);
        router.setParams({ category: undefined });
      }
    }, [initialCategory, router]),
  );
  const [page, setPage] = useState(1);
  const selected = typeof serviceId === "string" ? serviceId : undefined;
  const setSelected = (id: string) => router.setParams({ serviceId: id });
  const catalog = useQuery({
    queryKey: ["catalog", page, search, category],
    queryFn: async () =>
      catalogPage.parse(
        await serviceRequest({ page: String(page), search, ...(category && { category }) }),
      ),
    retry: false,
  });
  const detail = useQuery({
    queryKey: ["catalog-service", selected],
    queryFn: async () => serviceSchema.parse(await serviceRequest({ id: selected! })),
    enabled: Boolean(selected),
    retry: false,
  });
  const { refetch } = catalog;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  if (selected)
    return (
      <CatalogScreen title="Service details">
        <Action secondary onPress={() => setSelected("")}>
          Back to results
        </Action>
        {detail.isPending && <Skeleton label="Loading service" shape="detail" />}
        {detail.isError && (
          <>
            <Message error>{detail.error.message}</Message>
            <Action secondary onPress={() => void detail.refetch()}>
              Try again
            </Action>
          </>
        )}
        {detail.data && !detail.isError && (
          <CatalogCard>
            <ServiceSummary service={detail.data} details />
            <BookService key={detail.data.id} serviceId={detail.data.id} />
            {detail.data.providerId && (
              <Reviews key={detail.data.providerId} providerId={detail.data.providerId} />
            )}
          </CatalogCard>
        )}
      </CatalogScreen>
    );

  function submitSearch() {
    const next = input.trim();
    if (next === search && page === 1) void catalog.refetch();
    setSearch(next);
    setPage(1);
  }

  return (
    <CatalogScreen title="Explore services">
      <CatalogCard>
        <Field
          label="Search services"
          value={input}
          placeholder="e.g. Laundry"
          onChangeText={setInput}
          onSubmitEditing={submitSearch}
          maxLength={100}
          returnKeyType="search"
        />
        <Action onPress={submitSearch}>Search</Action>
        <CategoryPicker
          includeAll
          value={category}
          onChange={(value) => {
            setCategory(value);
            setPage(1);
          }}
        />
      </CatalogCard>
      {catalog.isPending && <Skeleton label="Loading services" shape="catalog" />}
      {catalog.isError && (
        <>
          <Message error>{catalog.error.message}</Message>
          <Action secondary onPress={() => void catalog.refetch()}>
            Try again
          </Action>
        </>
      )}
      {catalog.data?.services.length === 0 && (
        <EmptyState
          icon="search-outline"
          title={search || category ? "No matching services" : "No services yet"}
        >
          {Boolean(search || category) && (
            <>
              <Body>Try another search or choose a different category.</Body>
              <Action
                secondary
                onPress={() => {
                  setInput("");
                  setSearch("");
                  setCategory(undefined);
                  setPage(1);
                }}
              >
                Clear filters
              </Action>
            </>
          )}
        </EmptyState>
      )}
      {catalog.data?.services.map((service) => (
        <CatalogCard key={service.id}>
          <ServiceSummary service={service} />
          <Action secondary onPress={() => setSelected(service.id)}>
            View details
          </Action>
        </CatalogCard>
      ))}
      <Pager page={page} hasNext={catalog.data?.hasNext} onPage={setPage} />
    </CatalogScreen>
  );
}
