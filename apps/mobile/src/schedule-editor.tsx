import { Skeleton } from "./skeleton";

import { availabilitySchema, type Availability } from "@servicehub/shared/booking";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";
import { z } from "zod";
import { Action, Field, Message } from "./auth-ui";
import { CatalogCard, CatalogScreen, Choice, styles } from "./catalog-ui";
import { bookingRequest, useSession } from "./session";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const responseSchema = z.object({ approved: z.boolean(), schedule: availabilitySchema });
const errorText = (value: unknown) =>
  value instanceof Error ? value.message : "Please try again.";

export function ScheduleEditor() {
  const { user } = useSession();
  const cache = useQueryClient();
  const key = ["availability", user?.id];
  const data = useQuery({
    queryKey: key,
    retry: false,
    queryFn: async () => responseSchema.parse(await bookingRequest("/availability")),
  });
  return (
    <CatalogScreen title="Availability">
      <Text style={styles.meta}>
        Set when customers can book you. Times follow Dar es Salaam time.
      </Text>
      {data.isPending && <Skeleton label="Loading availability" shape="schedule" />}
      {data.isError && (
        <>
          <Message error>{errorText(data.error)}</Message>
          <Action secondary onPress={() => void data.refetch()}>
            Try again
          </Action>
        </>
      )}
      {data.data && !data.data.approved && (
        <Text style={styles.meta}>
          Your business needs approval before you can set availability.
        </Text>
      )}
      {data.data?.approved && (
        <HoursForm
          schedule={data.data.schedule}
          onSave={async (schedule) => {
            const saved = responseSchema.parse(
              await bookingRequest("/availability", { method: "PUT", body: schedule }),
            );
            cache.setQueryData(key, saved);
            void cache.invalidateQueries({ queryKey: ["slots"] });
          }}
        />
      )}
    </CatalogScreen>
  );
}

function HoursForm({
  schedule,
  onSave,
}: {
  schedule: Availability;
  onSave: (schedule: Availability) => Promise<void>;
}) {
  const [day, setDay] = useState(1);
  const [date, setDate] = useState("");
  const [start, setStart] = useState(
    schedule.weekly.find((entry) => entry.day === 1)?.hours.start ?? "09:00",
  );
  const [end, setEnd] = useState(
    schedule.weekly.find((entry) => entry.day === 1)?.hours.end ?? "17:00",
  );
  const [exceptionStart, setExceptionStart] = useState("09:00");
  const [exceptionEnd, setExceptionEnd] = useState("17:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function choose(next: number) {
    const hours = schedule.weekly.find((entry) => entry.day === next)?.hours;
    setDay(next);
    setStart(hours?.start ?? "09:00");
    setEnd(hours?.end ?? "17:00");
  }

  async function save(next: Availability) {
    setError("");
    setNotice("");
    const parsed = availabilitySchema.safeParse(next);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      await onSave(parsed.data);
      setNotice("Availability saved.");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  function weekly(closed: boolean) {
    const weekly = schedule.weekly.filter((entry) => entry.day !== day);
    if (!closed) weekly.push({ day, hours: { start, end } });
    return save({ ...schedule, weekly });
  }
  function exception(closed: boolean) {
    return save({
      ...schedule,
      exceptions: [
        ...schedule.exceptions.filter((entry) => entry.date !== date),
        { date: date.trim(), hours: closed ? null : { start: exceptionStart, end: exceptionEnd } },
      ],
    });
  }

  return (
    <>
      {error && <Message error>{error}</Message>}
      {notice && <Message>{notice}</Message>}
      <CatalogCard>
        <Text accessibilityRole="header" style={styles.name}>
          Weekly hours
        </Text>
        <View style={styles.chips}>
          {weekdays.map((label, value) => (
            <Choice
              key={label}
              label={label}
              selected={day === value}
              disabled={busy}
              onPress={() => choose(value)}
            >
              {label.slice(0, 3)}
            </Choice>
          ))}
        </View>
        <Text style={styles.meta}>
          {weekdays[day]} ·{" "}
          {schedule.weekly.find((entry) => entry.day === day)?.hours ? "Open" : "Closed"}
        </Text>
        <Field
          label="Opens (HH:MM)"
          placeholder="09:00"
          value={start}
          onChangeText={setStart}
          maxLength={5}
          editable={!busy}
        />
        <Field
          label="Closes (HH:MM)"
          placeholder="17:00"
          value={end}
          onChangeText={setEnd}
          maxLength={5}
          editable={!busy}
        />
        <Action pending={busy} onPress={() => void weekly(false)}>
          Save hours for this day
        </Action>
        <Action secondary pending={busy} onPress={() => void weekly(true)}>
          Set this day as closed
        </Action>
      </CatalogCard>
      <CatalogCard>
        <Text accessibilityRole="header" style={styles.name}>
          Date exceptions
        </Text>
        <Text style={styles.meta}>
          Override your usual hours for a holiday or a one-off opening.
        </Text>
        <Field
          label="Date (YYYY-MM-DD)"
          placeholder="YYYY-MM-DD"
          value={date}
          onChangeText={setDate}
          maxLength={10}
          editable={!busy}
        />
        <Field
          label="Opens on this date (HH:MM)"
          placeholder="09:00"
          value={exceptionStart}
          onChangeText={setExceptionStart}
          maxLength={5}
          editable={!busy}
        />
        <Field
          label="Closes on this date (HH:MM)"
          placeholder="17:00"
          value={exceptionEnd}
          onChangeText={setExceptionEnd}
          maxLength={5}
          editable={!busy}
        />
        <Action pending={busy} onPress={() => void exception(false)}>
          Save exception hours
        </Action>
        <Action secondary pending={busy} onPress={() => void exception(true)}>
          Close on this date
        </Action>
        {[...schedule.exceptions]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((entry) => (
            <View key={entry.date} style={{ gap: 8 }}>
              <Text style={styles.meta}>
                {entry.date} · {entry.hours ? entry.hours.start + "–" + entry.hours.end : "Closed"}
              </Text>
              <Action
                secondary
                pending={busy}
                onPress={() =>
                  void save({
                    ...schedule,
                    exceptions: schedule.exceptions.filter((other) => other.date !== entry.date),
                  })
                }
              >
                {"Remove exception for " + entry.date}
              </Action>
            </View>
          ))}
      </CatalogCard>
    </>
  );
}
