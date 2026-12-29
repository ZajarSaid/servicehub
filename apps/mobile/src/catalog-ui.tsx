import { pageLayout, palette, radius, spacing, typography } from "./theme";
import { categoryLabels, type Category, type Service } from "@servicehub/shared/catalog";
import type { PropsWithChildren } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Action } from "./auth-ui";
export { Page as CatalogScreen } from "./ui";

const currency = new Intl.NumberFormat("en-TZ");

export function CatalogCard({ children }: PropsWithChildren) {
  return <View style={pageLayout.card}>{children}</View>;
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
  image: {
    width: "100%",
    height: 160,
    borderRadius: radius.control,
    backgroundColor: palette.accentWash,
  },
  name: { ...typography.section, color: palette.text },
  meta: { ...typography.body, color: palette.textSecondary },
  price: { ...typography.control, color: palette.primary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 13,
    paddingVertical: spacing.sm,
    borderRadius: 24,
    borderColor: palette.inputBorder,
    borderWidth: 1,
    backgroundColor: palette.surface,
  },
  active: {
    backgroundColor: palette.accentWash,
    borderColor: palette.primary,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  subdued: { opacity: 0.72 },
  chipLabel: { ...typography.control, color: palette.primary },
  activeLabel: { fontFamily: typography.title.fontFamily },
});
