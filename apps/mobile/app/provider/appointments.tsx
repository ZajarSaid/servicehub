import { useState } from "react";
import { BookingList } from "../../src/booking-ui";
import { ScheduleEditor } from "../../src/schedule-editor";

export default function Appointments() {
  const [schedule, setSchedule] = useState(false);
  return schedule ? (
    <ScheduleEditor onBack={() => setSchedule(false)} />
  ) : (
    <BookingList provider onSchedule={() => setSchedule(true)} />
  );
}
