import { useRouter } from "expo-router";
import { BookingList } from "../../src/booking-ui";
export default function Appointments() {
  const router = useRouter();
  return <BookingList provider onSchedule={() => router.push("/details/availability")} />;
}
