import { pageLayout, palette } from "./theme";
import { categoryLabels, type Category, type Service } from "@servicehub/shared/catalog";
import type { PropsWithChildren } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Action } from "./auth-ui";
import { PageHeading } from "./ui";

const currency = new Intl.NumberFormat("en-TZ");

export function CatalogScreen({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <PageHeading title={title} />
      {children}
    </ScrollView>
  );
}

export function CatalogCard({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export function ServiceSummary({ service, details }: { service: Service; details?: boolean }) {
  return (
    <>
      {service.imageUrl && (
        <Image
          source={{ uri: service.imageUrl }}
          style={styles.image}
          accessibilityLabel={service.title + " photo"}
        />
      )}
      <Text accessibilityRole="header" style={styles.name}>
        {service.title}
      </Text>
      <Text style={styles.meta}>
        {service.provider.businessName} · {service.provider.location}
      </Text>
      <Text style={styles.meta}>{categoryLabels[service.category]}</Text>
      <Text style={styles.price}>
        TZS {currency.format(service.priceTzs)} · {service.durationMinutes} min
      </Text>
      {details && <Text style={styles.meta}>{service.description}</Text>}
    </>
  );
}

export function CategoryPicker({
  value,
  onChange,
  includeAll,
  disabled,
}: {
  value?: Category;
  onChange: (category?: Category) => void;
  includeAll?: boolean;
  disabled?: boolean;
}) {
  const categories = Object.keys(categoryLabels) as Category[];
  const options: (Category | undefined)[] = includeAll ? [undefined, ...categories] : categories;
  return (
    <View style={styles.chips}>
      {options.map((category) => {
        const selected = category === value;
        return (
          <Choice
            key={category ?? "all"}
            selected={selected}
            disabled={disabled}
            onPress={() => onChange(category)}
          >
            {category ? categoryLabels[category] : "All"}
          </Choice>
        );
      })}
    </View>
  );
}

export function Choice({
  children,
  label,
  selected,
  disabled,
  onPress,
}: {
  children: string;
  label?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.active,
        (pressed || disabled) && styles.subdued,
      ]}
    >
      <Text style={[styles.chipLabel, selected && styles.activeLabel]}>{children}</Text>
    </Pressable>
  );
}

export function Pager({
  page,
  hasNext,
  onPage,
}: {
  page: number;
  hasNext?: boolean;
  onPage: (page: number) => void;
}) {
  if (page === 1 && !hasNext) return null;
  return (
    <View style={styles.chips}>
      {page > 1 && (
        <Action secondary onPress={() => onPage(page - 1)}>
          Previous
        </Action>
      )}
      {hasNext && page < 1000 && (
        <Action secondary onPress={() => onPage(page + 1)}>
          Next
        </Action>
      )}
    </View>
  );
}

export const styles = StyleSheet.create({
  ...pageLayout,
  title: { color: palette.text, fontFamily: "Inter_700Bold", fontSize: 22 },
  image: { width: "100%", height: 160, borderRadius: 14, backgroundColor: palette.greenWash },
  name: { color: palette.text, fontFamily: "Inter_700Bold", fontSize: 18 },
  meta: { color: palette.muted, fontSize: 15, lineHeight: 22 },
  price: { color: palette.primary, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 24,
    borderColor: palette.inputBorder,
    borderWidth: 1,
    backgroundColor: palette.surface,
  },
  active: {
    backgroundColor: palette.greenWash,
    borderColor: palette.primary,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  subdued: { opacity: 0.72 },
  chipLabel: { color: palette.primary, fontFamily: "Inter_600SemiBold" },
  activeLabel: { fontFamily: "Inter_700Bold" },
});
