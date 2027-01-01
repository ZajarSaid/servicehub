import { Confirmation } from "./confirmation";
import { Skeleton } from "./skeleton";
import { WriteReview } from "./reviews";
import { Body, EmptyState, StatusBadge } from "./ui";
import {
  bookingListSchema,
  bookingSchema,
  bookingZone,
  slotsSchema,
  type Booking,
} from "@servicehub/shared/booking";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { Action, Message } from "./auth-ui";
import { CatalogCard, CatalogScreen, Choice, Pager, styles } from "./catalog-ui";
import { bookingRequest, useSession } from "./session";

const dateTime = new Intl.DateTimeFormat("en-TZ", {
  timeZone: bookingZone,
  dateStyle: "medium",
  timeStyle: "short",
});
const time = new Intl.DateTimeFormat("en-TZ", {
  timeZone: bookingZone,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateLabel = new Intl.DateTimeFormat("en-TZ", {
  timeZone: bookingZone,
  weekday: "short",
  month: "short",
  day: "numeric",
});
const money = new Intl.NumberFormat("en-TZ");
const statusLabel = {
  HELD: "Held for confirmation",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
  EXPIRED: "Expired",
};
const message = (error: unknown) => (error instanceof Error ? error.message : "Please try again.");

function bookingDate(offset: number) {
  const now = Date.now() + (3 * 60 * 60 + offset * 86400) * 1000;
  return new Date(now).toISOString().slice(0, 10);
}

type Success = (booking: Booking, moved: boolean) => void;
export function BookService({
  serviceId,
  moving,
}: {
  serviceId: string;
  moving?: { row: Booking; success: Success };
}) {
  const [review, setReview] = useState(false);
  const original = moving?.row;
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState("");
  const requests = useRef(new Map<string, string>());
  const router = useRouter();
  const cache = useQueryClient();
  const date = bookingDate(offset);
  const slots = useQuery({
    queryKey: ["slots", serviceId, date, original?.id],
    enabled: open,
    retry: false,
    queryFn: async () =>
      slotsSchema.parse(
        await bookingRequest("/bookings", {
          query: { serviceId, date, ...(original && { rescheduleId: original.id }) },
        }),
      ),
  });
  async function reserve() {
    if (!selected || pending) return;
    setPending(true);
    setError("");
    const requestId =
      requests.current.get(selected) ??
      Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    requests.current.set(selected, requestId);
    try {
      const saved = bookingSchema.parse(
        await bookingRequest("/bookings", {
          method: original ? "PATCH" : "POST",
          body: {
            ...(original && { action: "reschedule", id: original.id }),
            serviceId,
            startsAt: selected,
            requestId,
          },
        }),
      );
      requests.current.delete(selected);
      if (moving) {
        setReview(false);
        if (saved.status === "CONFIRMED") moving.success(saved, true);
        else {
          setError("This appointment is no longer confirmed. Check your bookings.");
          void cache.invalidateQueries({ queryKey: ["bookings"] });
          return;
        }
        void cache.invalidateQueries({ queryKey: ["notifications"] });
      }
      await cache.invalidateQueries({ queryKey: ["bookings"] });
      void cache.invalidateQueries({ queryKey: ["slots"] });
      setOpen(false);
      setSelected(undefined);
      if (!moving) router.push("/details/bookings");
    } catch (error) {
      setError(message(error));
      void slots.refetch();
    } finally {
      setReview(false);
      setPending(false);
    }
  }
  if (!open)
    return (
      <Action onPress={() => setOpen(true)}>
        {original ? "Reschedule appointment" : "Choose an appointment"}
      </Action>
    );
  return (
    <CatalogCard>
      <Text accessibilityRole="header" style={styles.name}>
        Choose a date and time
      </Text>
      <Text style={styles.meta}>Dar es Salaam time</Text>
      <View style={styles.chips}>
        {offset > 0 && (
          <Action
            secondary
            pending={pending}
            onPress={() => {
              setOffset(offset - 1);
              setSelected(undefined);
              setError("");
            }}
          >
            Previous day
          </Action>
        )}
        {offset < 30 && (
          <Action
            secondary
            pending={pending}
            onPress={() => {
              setOffset(offset + 1);
              setSelected(undefined);
              setError("");
            }}
          >
            Next day
          </Action>
        )}
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.name}>
        {dateLabel.format(new Date(date + "T00:00:00+03:00"))}
      </Text>
      {slots.isPending && <Skeleton label="Loading available times" shape="slots" />}
      {slots.isError && (
        <>
          <Message error>{message(slots.error)}</Message>
          <Action secondary onPress={() => void slots.refetch()}>
            Try again
          </Action>
        </>
      )}
      {slots.data?.starts.length === 0 && (
        <Text style={styles.meta}>No times available on this date.</Text>
      )}
      <View style={styles.chips}>
        {slots.data?.starts.map((start) => (
          <Choice
            key={start}
            selected={selected === start}
            disabled={pending}
            onPress={() => {
              setSelected(start);
              setError("");
            }}
          >
            {time.format(new Date(start))}
          </Choice>
        ))}
      </View>
      {error && <Message error>{error}</Message>}
      {selected && slots.data?.starts.includes(selected) && (
        <>
          <Action pending={pending} onPress={() => (original ? setReview(true) : void reserve())}>
            {pending ? "Saving…" : original ? "Review new time" : "Hold this time"}
          </Action>
          {review && original && (
            <Confirmation
              title="Reschedule appointment?"
              message={
                original.serviceName +
                "\nFrom " +
                dateTime.format(new Date(original.startsAt)) +
                "\nTo " +
                dateTime.format(new Date(selected)) +
                " (Dar es Salaam)\nYour price stays the same."
              }
              confirm="Confirm new time"
              cancel="Keep current time"
              pending={pending}
              onCancel={() => setReview(false)}
              onConfirm={() => void reserve()}
            />
          )}
        </>
      )}
      <Action
        secondary
        pending={pending}
        onPress={() => {
          setOpen(false);
          setSelected(undefined);
          setError("");
        }}
      >
        Close availability
      </Action>
    </CatalogCard>
  );
}

export function BookingList({
  provider,
  onSchedule,
}: {
  provider?: boolean;
  onSchedule?: () => void;
}) {
  const { user } = useSession();
  const [success, setSuccess] = useState<{ booking: Booking; moved: boolean }>();
  const showSuccess: Success = (booking, moved) => setSuccess({ booking, moved });
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["bookings", user?.id, page],
    queryFn: async () =>
      bookingListSchema.parse(await bookingRequest("/bookings", { query: { page: String(page) } })),
    retry: false,
    refetchInterval: 15000,
  });

  return (
    <CatalogScreen title={provider ? "Appointments" : "Bookings"}>
      {success && <BookingSuccess {...success} close={() => setSuccess(undefined)} />}
      {onSchedule && <Action onPress={onSchedule}>Manage availability</Action>}
      {query.isPending && <Skeleton label="Loading bookings" shape="booking" />}
      {query.isError && (
        <>
          <Message error>{message(query.error)}</Message>
          <Action secondary onPress={() => void query.refetch()}>
            Try again
          </Action>
        </>
      )}
      {query.data?.bookings.length === 0 && (
        <EmptyState icon="calendar-outline" title={provider ? "No appointments" : "No bookings"}>
          {!provider && <Body>Find a service in Explore to book an appointment.</Body>}
        </EmptyState>
      )}
      {query.data?.bookings.map((row) => (
        <BookingCard key={row.id} row={row} provider={provider} success={showSuccess} />
      ))}
      <Pager page={page} hasNext={query.data?.hasNext} onPage={setPage} />
    </CatalogScreen>
  );
}

function BookingSuccess({
  booking,
  moved,
  close,
}: {
  booking: Booking;
  moved: boolean;
  close: () => void;
}) {
  const router = useRouter();
  return (
    <Confirmation
      title={moved ? "Appointment rescheduled" : "Booking confirmed"}
      message={
        booking.serviceName +
        "\n" +
        dateTime.format(new Date(booking.startsAt)) +
        " (Dar es Salaam)"
      }
      confirm="Back to Home"
      onConfirm={() => {
        close();
        if (router.canDismiss()) router.dismissAll();
        router.navigate("/");
      }}
    />
  );
}
type Decision = "confirm" | "cancel" | "complete";
function BookingCard({
  row,
  provider,
  success,
}: {
  row: Booking;
  provider?: boolean;
  success: Success;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [decision, setDecision] = useState<Decision>();
  const cache = useQueryClient();
  const current = Date.now();
  const future = new Date(row.startsAt).getTime() > current;
  const hold =
    row.status === "HELD" && row.expiresAt && new Date(row.expiresAt).getTime() > current;
  async function change(action: Decision) {
    setPending(true);
    setError("");
    try {
      const updated = bookingSchema.parse(
        await bookingRequest("/bookings", { method: "PATCH", body: { id: row.id, action } }),
      );
      if (action === "confirm") success(updated, false);
    } catch (error) {
      setError(message(error));
    } finally {
      setDecision(undefined);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["bookings"] }),
        cache.invalidateQueries({ queryKey: ["slots"] }),
        cache.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
      setPending(false);
    }
  }
  return (
    <CatalogCard>
      <Text accessibilityRole="header" style={styles.name}>
        {row.serviceName}
      </Text>
      <Text style={styles.meta}>{row.counterpart}</Text>
      <Text style={styles.meta}>
        {dateTime.format(new Date(row.startsAt))} to {time.format(new Date(row.endsAt))}
      </Text>
      <StatusBadge
        tone={
          row.status === "EXPIRED"
            ? "expired"
            : row.status === "HELD"
              ? "attention"
              : row.status === "CONFIRMED" || row.status === "COMPLETED"
                ? "positive"
                : "neutral"
        }
      >
        {statusLabel[row.status]}
      </StatusBadge>
      <Text style={styles.price}>TZS {money.format(row.priceTzs)}</Text>
      {!provider &&
        row.status === "COMPLETED" &&
        (row.reviewed ? <Body>Review submitted</Body> : <WriteReview bookingId={row.id} />)}
      {Boolean(hold) && row.expiresAt && (
        <Text style={styles.meta}>
          {provider ? "Customer must confirm by" : "Confirm by"}{" "}
          {time.format(new Date(row.expiresAt))}.
        </Text>
      )}
      {error && <Message error>{error}</Message>}
      {!provider && hold && (
        <Action pending={pending} onPress={() => setDecision("confirm")}>
          Confirm booking
        </Action>
      )}
      {provider && row.status === "CONFIRMED" && new Date(row.endsAt).getTime() <= current && (
        <Action pending={pending} onPress={() => setDecision("complete")}>
          Mark completed
        </Action>
      )}
      {provider && !future && row.status === "CONFIRMED" && (
        <Text style={styles.meta}>Cancellation closed at the appointment start time.</Text>
      )}
      {!provider && future && row.status === "CONFIRMED" && row.serviceId && (
        <BookService serviceId={row.serviceId} moving={{ row, success }} />
      )}
      {future && (hold || row.status === "CONFIRMED") && (
        <Action secondary pending={pending} onPress={() => setDecision("cancel")}>
          {provider ? "Cancel appointment" : "Cancel booking"}
        </Action>
      )}
      {decision && (
        <Confirmation
          title={
            decision === "cancel"
              ? "Cancel this booking?"
              : decision === "confirm"
                ? "Confirm this booking?"
                : "Mark appointment completed?"
          }
          message={
            row.serviceName +
            "\n" +
            dateTime.format(new Date(row.startsAt)) +
            " (Dar es Salaam)" +
            (decision === "cancel" ? "\nThis will release the time." : "")
          }
          confirm={
            decision === "cancel"
              ? "Yes, cancel booking"
              : decision === "confirm"
                ? "Confirm appointment"
                : "Yes, mark completed"
          }
          danger={decision === "cancel"}
          pending={pending}
          cancel={decision === "cancel" ? "Keep booking" : "Not now"}
          onCancel={() => setDecision(undefined)}
          onConfirm={() => void change(decision)}
        />
      )}
    </CatalogCard>
  );
}
